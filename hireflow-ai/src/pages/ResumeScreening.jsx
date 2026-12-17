import { useState } from 'react';
import { Upload } from 'lucide-react';
import AIResult from '../components/AIResult.jsx';
import ApplicationForm from '../components/ApplicationForm.jsx';
import { Avatar, Badge, Card, EmptyState, PageHeader, Tabs } from '../components/ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { navigate } from '../hooks/useHashRoute.js';
import { isTestWebhook, isWebhookConfigured } from '../services/webhook.js';

const FILTERS = ['All', 'Needs review', 'Not screened'];

export default function ResumeScreening({ param }) {
  const { candidates, jobs } = useApp();
  const [filter, setFilter] = useState('All');
  const selected = candidates.find((c) => c.id === param);
  const job = jobs.find((j) => j.id === selected?.jobId);

  const list = candidates.filter((c) => {
    if (filter === 'Needs review') return c.ai.state === 'done' && !c.ai.review;
    if (filter === 'Not screened') return c.ai.state !== 'done';
    return true;
  });

  const label = (c) => {
    if (c.ai.state === 'loading') return <Badge tone="blue">Processing</Badge>;
    if (c.ai.state === 'error') return <Badge tone="red">Failed</Badge>;
    if (c.ai.state === 'done') return <Badge tone="violet">{c.ai.result.matchScore === null ? 'Received' : `${c.ai.result.matchScore}%`}</Badge>;
    return <Badge>Not screened</Badge>;
  };

  return (
    <>
      <PageHeader title="AI Resume Screening" subtitle="Upload a resume, compare it with the vacancy, then make the call.">
        <Badge tone={isWebhookConfigured ? (isTestWebhook ? 'amber' : 'green') : 'red'}>
          {isWebhookConfigured ? (isTestWebhook ? 'Test webhook: must be listening' : 'Webhook configured') : 'Webhook not configured'}
        </Badge>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <Card title="New application" action={<Upload size={18} className="text-violet-500" />}>
            <ApplicationForm key={candidates.length} defaultJobId={selected?.jobId} onSubmitted={(c) => navigate(`screening/${c.id}`)} />
            <p className="mt-3 text-xs text-slate-400">Submitting sends the candidate’s details and resume to your configured webhook.</p>
          </Card>
          <Card title="Applications">
            <Tabs tabs={FILTERS} value={filter} onChange={setFilter} />
            {!list.length && <EmptyState text="Nothing in this list." />}
            <ul className="max-h-96 space-y-1 overflow-y-auto">
              {list.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`screening/${c.id}`)}
                    className={`flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition ${c.id === param ? 'bg-violet-50 ring-1 ring-violet-200' : 'hover:bg-slate-50'}`}
                  >
                    <Avatar name={c.name} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{c.name}</span>
                      <span className="block truncate text-xs text-slate-400">{jobs.find((j) => j.id === c.jobId)?.title}</span>
                    </span>
                    {label(c)}
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <Card title={selected ? selected.name : 'Screening result'} action={selected && <Badge>{selected.status}</Badge>} className="self-start lg:sticky lg:top-20">
          {selected ? (
            <>
              <p className="mb-4 text-sm break-words text-slate-500">
                {job?.title} · {selected.experience} yrs · {selected.email} · {selected.phone}
                {selected.resumeName && <span className="block text-xs">Resume: {selected.resumeName}</span>}
                {selected.coverNote && <span className="mt-2 block">{selected.coverNote}</span>}
              </p>
              <AIResult key={selected.id} candidate={selected} job={job} />
            </>
          ) : (
            <EmptyState text="Submit an application or pick one from the list." />
          )}
        </Card>
      </div>
    </>
  );
}
