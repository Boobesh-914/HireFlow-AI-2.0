import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createSampleData } from '../data/sampleData.js';
import { submitApplication } from '../services/webhook.js';
import { uid } from '../utils/format.js';

const AppContext = createContext(null);
const STORAGE_KEY = 'hireflow-data-v1';

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved?.employees) {
      // A request cannot survive a page reload, so mark it as interrupted.
      saved.candidates = saved.candidates.map((c) =>
        c.ai.state === 'loading' ? { ...c, ai: { state: 'error', error: 'Interrupted by a page reload.' } } : c,
      );
      return saved;
    }
  } catch {
    /* storage unavailable or corrupt: fall back to sample data */
  }
  return createSampleData();
}

export function AppProvider({ children }) {
  const [data, setData] = useState(load);
  const [toast, setToast] = useState(null);
  const files = useRef(new Map()); // resume files stay in memory only

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* ignore quota or privacy-mode errors */
    }
  }, [data]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = useCallback((message, tone = 'success') => setToast({ message, tone, id: Date.now() }), []);

  const log = (state, text) => ({
    ...state,
    activities: [{ id: uid('A'), text, at: Date.now() }, ...state.activities].slice(0, 20),
  });

  /** Apply `change(state)` and optionally record an activity line. */
  const update = useCallback((change, activity) => {
    setData((state) => {
      const next = { ...state, ...change(state) };
      return activity ? log(next, activity) : next;
    });
  }, []);

  const add = (key, item, activity) => update((s) => ({ [key]: [item, ...s[key]] }), activity);
  const patch = (key, id, changes, activity) =>
    update((s) => ({ [key]: s[key].map((x) => (x.id === id ? { ...x, ...changes } : x)) }), activity);
  const remove = (key, id, activity) => update((s) => ({ [key]: s[key].filter((x) => x.id !== id) }), activity);

  const screenCandidate = async (candidate, job, file) => {
    const resume = file || files.current.get(candidate.id);
    if (!resume) return;
    files.current.set(candidate.id, resume);
    patch('candidates', candidate.id, { ai: { state: 'loading' }, resumeName: resume.name });
    try {
      const result = await submitApplication(candidate, job, resume);
      patch(
        'candidates',
        candidate.id,
        { ai: { state: 'done', result, receivedAt: Date.now(), review: null } },
        `Webhook response received for ${candidate.name}`,
      );
      notify(`Response received for ${candidate.name}`);
    } catch (error) {
      patch('candidates', candidate.id, { ai: { state: 'error', error: error.message } });
      notify(error.message, 'error');
    }
  };

  const hasFile = (id) => files.current.has(id);

  const resetData = () => {
    files.current.clear();
    setData(createSampleData());
    notify('Sample data restored');
  };

  return (
    <AppContext.Provider
      value={{ ...data, add, patch, remove, update, notify, toast, screenCandidate, hasFile, resetData }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
