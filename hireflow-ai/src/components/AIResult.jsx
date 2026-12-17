import { useState } from 'react';
import { Check, LoaderCircle, RotateCcw, Sparkles, ThumbsDown, ThumbsUp, TriangleAlert } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { validateResume } from '../services/webhook.js';
import { Badge, Button, Field } from './ui.jsx';

function Chips({ title, items, tone }) {
  if (!items.length) return null;
  return (
    <div>
      <h4 className="mb-1.5 text-xs font-semibold text-slate-500 uppercase">{title}</h4>
      <div className="flex flex-wrap gap-1.5">{items.map((s, i) => <Badge key={`${s}-${i}`} tone={tone}>{s}</Badge>)}</div>
    </div>
  );
}

export default function AIResult({ candidate, job }) {
  const { patch, screenCandidate, hasFile, notify } = useApp();
  const [note, setNote] = useState('');
  const { ai } = candidate;

  const resend = (file) => screenCandidate(candidate, job, file);

  const filePicker = (label) => (
    <Field
      label={label}
      type="file"
      accept=".pdf,.doc,.docx,.txt"
      onChange={(e) => {
        const file = e.target.files[0];
        if (!file) return;
        const problem = validateResume(file);
        if (problem) notify(problem, 'error');
        else resend(file);
      }}
    />
  );

  if (!job) return <p className="text-sm text-slate-500">The vacancy for this application was deleted.</p>;

  if (ai.state === 'loading') {
    return (
      <div role="status" className="flex flex-col items-center gap-3 py-10 text-center">
        <LoaderCircle size={32} className="animate-spin text-violet-600" />
        <p className="text-sm font-medium">Waiting for the AI workflow…</p>
        <p className="text-xs text-slate-400">This can take a minute. You can keep using the app.</p>
      </div>
    );
  }

  if (ai.state === 'error') {
    return (
      <div role="alert" className="space-y-3 rounded-xl bg-rose-50 p-4 text-sm text-rose-800">
        <p className="flex gap-2"><TriangleAlert size={18} className="shrink-0" />{ai.error}</p>
        {hasFile(candidate.id)
          ? <Button size="sm" variant="secondary" icon={RotateCcw} onClick={() => resend()}>Retry</Button>
          : filePicker('Attach the resume again to retry')}
      </div>
    );
  }

  if (ai.state !== 'done') {
    return (
      <div className="space-y-3 text-sm text-slate-500">
        <p>Not screened yet. Attach a resume to send this application to the AI workflow.</p>
        {filePicker('Resume')}
      </div>
    );
  }

  const { result, review } = ai;
  const lower = (s) => s.toLowerCase();
  const extracted = new Set(result.skills.map(lower));
  const derived = !result.matchedSkills.length && !result.missingSkills.length && result.skills.length > 0;
  const matched = derived ? job.skills.filter((s) => extracted.has(lower(s))) : result.matchedSkills;
  const missing = derived ? job.skills.filter((s) => !extracted.has(lower(s))) : result.missingSkills;

  const decide = (decision) => {
    patch(
      'candidates',
      candidate.id,
      {
        ai: { ...ai, review: { decision, note: note.trim(), at: Date.now() } },
        status: decision === 'Shortlisted' ? 'Shortlisted' : 'Rejected',
      },
      `HR ${decision.toLowerCase()} ${candidate.name} after review`,
    );
    notify(`${candidate.name} marked as ${decision.toLowerCase()}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        {result.matchScore === null ? (
          <span className="rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-500">No score returned</span>
        ) : (
          <div
            className="grid size-24 shrink-0 place-items-center rounded-full"
            style={{ background: `conic-gradient(#7c3aed ${result.matchScore * 3.6}deg, #ede9fe 0deg)` }}
          >
            <div className="grid size-19 place-items-center rounded-full bg-white">
              <span className="text-2xl font-bold">{result.matchScore}%</span>
            </div>
          </div>
        )}
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-violet-600 uppercase"><Sparkles size={14} />AI recommendation</p>
          <p className="mt-1 text-sm font-medium break-words">{result.recommendation || 'None provided'}</p>
        </div>
      </div>

      {result.summary && <p className="text-sm break-words text-slate-600">{result.summary}</p>}
      <Chips title="Extracted skills" items={result.skills} tone="blue" />
      <Chips title="Qualifications" items={result.qualifications} tone="violet" />
      <Chips title="Matches job requirements" items={matched} tone="green" />
      <Chips title="Missing requirements" items={missing} tone="amber" />
      {derived && <p className="text-xs text-slate-400">Match and gap lists were compared in the app (exact names) from the AI-extracted skills.</p>}

      <details className="rounded-lg bg-slate-50 p-3 text-xs" open={!result.structured}>
        <summary className="cursor-pointer font-medium text-slate-600">Raw webhook response</summary>
        {!result.structured && (
          <p className="mt-2 text-amber-700">The reply has no recognised analysis fields. Check that the workflow returns its AI output (see README).</p>
        )}
        <pre className="mt-2 max-h-48 overflow-auto break-words whitespace-pre-wrap">{result.raw}</pre>
      </details>

      <div className="border-t border-slate-100 pt-4">
        {review ? (
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <Check size={16} className="text-emerald-600" />HR decision: <Badge>{review.decision}</Badge>
            {review.note && <span className="text-slate-500">“{review.note}”</span>}
            <Button size="sm" variant="ghost" onClick={() => patch('candidates', candidate.id, { ai: { ...ai, review: null }, status: 'Screening' })}>Undo</Button>
          </p>
        ) : (
          <div className="space-y-2">
            <Field label="Review note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
            <div className="flex flex-wrap gap-2">
              <Button variant="success" icon={ThumbsUp} onClick={() => decide('Shortlisted')}>Shortlist</Button>
              <Button variant="danger" icon={ThumbsDown} onClick={() => decide('Rejected')}>Reject</Button>
            </div>
            <p className="text-xs text-slate-400">AI output is advisory. Nothing changes until you decide.</p>
          </div>
        )}
      </div>
    </div>
  );
}
