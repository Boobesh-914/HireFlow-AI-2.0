import { useState } from 'react';
import { CalendarPlus, MessageSquare, Pencil, Star } from 'lucide-react';
import { Avatar, Badge, Button, Card, EmptyState, Field, Form, Modal, PageHeader, Tabs } from '../components/ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { formatDate, today, uid } from '../utils/format.js';

const TABS = ['Upcoming', 'Completed', 'Cancelled'];

export default function Interviews() {
  const { interviews, candidates, jobs, employees, add, patch, update, notify } = useApp();
  const [tab, setTab] = useState('Upcoming');
  const [editing, setEditing] = useState(null);
  const [feedbackFor, setFeedbackFor] = useState(null);
  const [date, setDate] = useState('');

  const nameOf = (id) => candidates.find((c) => c.id === id)?.name ?? 'Removed candidate';
  const jobOf = (id) => jobs.find((j) => j.id === candidates.find((c) => c.id === id)?.jobId)?.title ?? '';
  const eligible = candidates.filter((c) => !['Rejected', 'Hired'].includes(c.status));

  const list = interviews
    .filter((i) => i.status === (tab === 'Upcoming' ? 'Scheduled' : tab) && (!date || i.date === date))
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));

  const save = (v) => {
    const clash = interviews.some(
      (i) => i.id !== editing.id && i.status === 'Scheduled' && i.interviewer === v.interviewer && i.date === v.date && i.time === v.time,
    );
    if (clash) return notify(`${v.interviewer} already has an interview at that time`, 'error');
    if (new Date(`${v.date}T${v.time}`) < new Date()) return notify('Pick a time in the future', 'error');
    const name = nameOf(editing.candidateId || v.candidateId);
    if (editing.id) {
      patch('interviews', editing.id, v, `Interview with ${name} rescheduled`);
    } else {
      add('interviews', { ...v, id: uid('INT'), status: 'Scheduled', feedback: null }, `Interview scheduled with ${name}`);
      update((s) => ({ candidates: s.candidates.map((c) => (c.id === v.candidateId ? { ...c, status: 'Interview' } : c)) }));
    }
    notify('Interview saved');
    setEditing(null);
  };

  const saveFeedback = (v) => {
    patch('interviews', feedbackFor.id, { status: 'Completed', feedback: { ...v, rating: Number(v.rating) } }, `Feedback added for ${nameOf(feedbackFor.candidateId)}`);
    notify('Feedback saved');
    setFeedbackFor(null);
    setTab('Completed');
  };

  return (
    <>
      <PageHeader title="Interviews" subtitle="Schedule interviews and record feedback.">
        <Button icon={CalendarPlus} onClick={() => setEditing({})} disabled={!eligible.length}>Schedule interview</Button>
      </PageHeader>

      <div className="flex flex-wrap items-start justify-between gap-2">
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
        <div className="mb-4 flex items-center gap-2">
          <Field type="date" aria-label="Filter by date" value={date} onChange={(e) => setDate(e.target.value)} />
          {date && <Button size="sm" variant="ghost" onClick={() => setDate('')}>Clear</Button>}
        </div>
      </div>

      {!list.length && <Card><EmptyState text="No interviews here." /></Card>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((i) => (
          <Card key={i.id} className="transition hover:shadow-md">
            <div className="flex items-center gap-3">
              <Avatar name={nameOf(i.candidateId)} />
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-semibold">{nameOf(i.candidateId)}</h3>
                <p className="truncate text-xs text-slate-400">{jobOf(i.candidateId)}</p>
              </div>
              <Badge tone={i.status === 'Scheduled' && i.date < today() ? 'amber' : undefined}>
                {i.status === 'Scheduled' && i.date < today() ? 'Awaiting feedback' : i.status}
              </Badge>
            </div>
            <p className="mt-3 text-sm font-medium text-violet-700">{formatDate(i.date)} at {i.time}</p>
            <p className="text-sm text-slate-500">{i.mode} · {i.interviewer}</p>
            {/^https?:\/\//i.test(i.link) && <a href={i.link} target="_blank" rel="noreferrer" className="text-sm text-blue-600 underline">Open meeting link</a>}

            {i.feedback && (
              <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm">
                <p className="flex items-center gap-1" aria-label={`${i.feedback.rating} out of 5`}>
                  {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} className={n <= i.feedback.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'} />)}
                  <span className="ml-auto text-xs font-medium">{i.feedback.recommendation}</span>
                </p>
                <p className="mt-1 text-slate-600">{i.feedback.notes}</p>
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {i.status !== 'Cancelled' && (
                <Button size="sm" variant="secondary" icon={MessageSquare} onClick={() => setFeedbackFor(i)}>{i.feedback ? 'Edit feedback' : 'Add feedback'}</Button>
              )}
              {i.status === 'Scheduled' && (
                <>
                  <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEditing(i)}>Reschedule</Button>
                  <Button size="sm" variant="ghost" onClick={() => window.confirm('Cancel this interview?') && patch('interviews', i.id, { status: 'Cancelled' }, `Interview with ${nameOf(i.candidateId)} cancelled`)}>Cancel</Button>
                </>
              )}
            </div>
          </Card>
        ))}
      </div>

      {editing && (
        <Modal title={editing.id ? 'Reschedule interview' : 'Schedule interview'} onClose={() => setEditing(null)}>
          <Form onSubmit={save} submitLabel="Save">
            {!editing.id && <Field label="Candidate" name="candidateId" as="select" className="sm:col-span-2" options={eligible.map((c) => [c.id, `${c.name} — ${jobs.find((j) => j.id === c.jobId)?.title ?? ''}`])} />}
            <Field label="Date" name="date" type="date" min={today()} required defaultValue={editing.date} />
            <Field label="Time" name="time" type="time" required defaultValue={editing.time} />
            <Field label="Interviewer" name="interviewer" as="select" options={employees.map((e) => e.name)} defaultValue={editing.interviewer} />
            <Field label="Mode" name="mode" as="select" options={['Video call', 'In person', 'Phone']} defaultValue={editing.mode} />
            <Field label="Meeting link (optional)" name="link" type="url" defaultValue={editing.link} className="sm:col-span-2" />
          </Form>
        </Modal>
      )}

      {feedbackFor && (
        <Modal title={`Feedback: ${nameOf(feedbackFor.candidateId)}`} onClose={() => setFeedbackFor(null)}>
          <Form onSubmit={saveFeedback} submitLabel="Save feedback">
            <Field label="Rating" name="rating" as="select" options={[['5', '5 – Excellent'], ['4', '4 – Good'], ['3', '3 – Average'], ['2', '2 – Weak'], ['1', '1 – Poor']]} defaultValue={feedbackFor.feedback?.rating ?? '3'} />
            <Field label="Recommendation" name="recommendation" as="select" options={['Hire', 'Next round', 'Hold', 'No hire']} defaultValue={feedbackFor.feedback?.recommendation ?? 'Hold'} />
            <Field label="Notes" name="notes" as="textarea" rows="4" required defaultValue={feedbackFor.feedback?.notes} className="sm:col-span-2" />
          </Form>
        </Modal>
      )}
    </>
  );
}
