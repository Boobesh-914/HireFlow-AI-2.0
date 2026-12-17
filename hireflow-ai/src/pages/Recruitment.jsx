import { useState } from 'react';
import { Pencil, Plus, ScanSearch, Trash2 } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Field, Form, Modal, PageHeader, Table, Tabs } from '../components/ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { DEPARTMENTS, STATUSES } from '../data/sampleData.js';
import { navigate } from '../hooks/useHashRoute.js';
import { formatDate, today, uid } from '../utils/format.js';

export default function Recruitment({ param }) {
  const { jobs, candidates, add, patch, remove, notify } = useApp();
  const [editing, setEditing] = useState(null); // job object, or {} for a new one
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [jobId, setJobId] = useState('All');
  const tab = param === 'candidates' ? 'Candidates' : 'Vacancies';

  const saveJob = (v) => {
    const fields = {
      ...v,
      openings: Number(v.openings),
      minExperience: Number(v.minExperience),
      skills: v.skills.split(',').map((s) => s.trim()).filter(Boolean),
    };
    if (!fields.skills.length) return notify('Add at least one required skill', 'error');
    if (editing.id) patch('jobs', editing.id, fields, `Vacancy updated: ${v.title}`);
    else add('jobs', { ...fields, id: uid('JOB'), status: 'Open', posted: today() }, `Vacancy created: ${v.title}`);
    notify('Vacancy saved');
    setEditing(null);
  };

  const deleteJob = (job) => {
    if (candidates.some((c) => c.jobId === job.id)) return notify('This vacancy has applications. Close it instead.', 'error');
    if (window.confirm(`Delete "${job.title}"?`)) remove('jobs', job.id, `Vacancy deleted: ${job.title}`);
  };

  const filtered = candidates.filter(
    (c) =>
      (status === 'All' || c.status === status) &&
      (jobId === 'All' || c.jobId === jobId) &&
      `${c.name} ${c.email}`.toLowerCase().includes(search.toLowerCase()),
  );

  const showApplicants = (id) => {
    setJobId(id);
    navigate('recruitment/candidates');
  };

  return (
    <>
      <PageHeader title="Recruitment" subtitle="Manage vacancies and move candidates through the pipeline.">
        <Button variant="secondary" icon={ScanSearch} onClick={() => navigate('screening')}>Add application</Button>
        <Button icon={Plus} onClick={() => setEditing({})}>New vacancy</Button>
      </PageHeader>

      <Tabs tabs={['Vacancies', 'Candidates']} value={tab} onChange={(t) => navigate(t === 'Candidates' ? 'recruitment/candidates' : 'recruitment')} />

      {tab === 'Vacancies' ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {!jobs.length && <Card><EmptyState text="No vacancies yet." /></Card>}
          {jobs.map((job) => (
            <Card key={job.id} className="flex flex-col transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold">{job.title}</h3>
                <Badge>{job.status}</Badge>
              </div>
              <p className="mt-1 text-xs text-slate-400">{job.department} · {job.location} · {job.type} · {job.minExperience}+ yrs · {job.openings} opening(s)</p>
              <p className="mt-3 text-sm text-slate-600">{job.description}</p>
              <div className="mt-3 mb-4 flex flex-wrap gap-1.5">{job.skills.map((s) => <Badge key={s} tone="violet">{s}</Badge>)}</div>
              <p className="mt-auto mb-3 text-xs text-slate-400">Posted {formatDate(job.posted)}</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => showApplicants(job.id)}>{candidates.filter((c) => c.jobId === job.id).length} applicants</Button>
                <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEditing(job)}>Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => patch('jobs', job.id, { status: job.status === 'Open' ? 'Closed' : 'Open' }, `${job.title} ${job.status === 'Open' ? 'closed' : 'reopened'}`)}>
                  {job.status === 'Open' ? 'Close' : 'Reopen'}
                </Button>
                <Button size="sm" variant="ghost" icon={Trash2} aria-label={`Delete ${job.title}`} onClick={() => deleteJob(job)} />
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <Field placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
            <Field as="select" aria-label="Vacancy" value={jobId} onChange={(e) => setJobId(e.target.value)} options={[['All', 'All vacancies'], ...jobs.map((j) => [j.id, j.title])]} />
            <Field as="select" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} options={[['All', 'All statuses'], ...STATUSES.map((s) => [s, s])]} />
          </div>
          <Table
            columns={['Candidate', 'Vacancy', 'Applied', 'AI score', 'Status', 'Move to', '']}
            empty="No candidates match these filters."
            rows={filtered.map((c) => ({
              key: c.id,
              cells: [
                <div key="n"><span className="font-medium">{c.name}</span><span className="block text-xs text-slate-400">{c.email}</span></div>,
                jobs.find((j) => j.id === c.jobId)?.title ?? '—',
                formatDate(c.applied),
                c.ai.state === 'done' && c.ai.result.matchScore !== null ? <Badge key="s" tone="violet">{c.ai.result.matchScore}%</Badge> : <span key="s" className="text-slate-300">—</span>,
                <Badge key="b">{c.status}</Badge>,
                <Field
                  key="m"
                  as="select"
                  aria-label={`Status of ${c.name}`}
                  value={c.status}
                  options={STATUSES}
                  onChange={(e) => {
                    patch('candidates', c.id, { status: e.target.value }, `${c.name} moved to ${e.target.value}`);
                    if (e.target.value === 'Hired') notify(`Add ${c.name} to Employees using "Onboard hire" there.`);
                  }}
                />,
                <Button key="r" size="sm" variant="ghost" onClick={() => navigate(`screening/${c.id}`)}>Review</Button>,
              ],
            }))}
          />
        </Card>
      )}

      {editing && (
        <Modal title={editing.id ? 'Edit vacancy' : 'New vacancy'} onClose={() => setEditing(null)}>
          <Form onSubmit={saveJob} submitLabel="Save vacancy">
            <Field label="Job title" name="title" required pattern=".*\S.*" defaultValue={editing.title} className="sm:col-span-2" />
            <Field label="Department" name="department" as="select" options={DEPARTMENTS} defaultValue={editing.department} />
            <Field label="Location" name="location" required defaultValue={editing.location} />
            <Field label="Type" name="type" as="select" options={['Full-time', 'Part-time', 'Internship', 'Contract']} defaultValue={editing.type} />
            <Field label="Openings" name="openings" type="number" min="1" required defaultValue={editing.openings ?? 1} />
            <Field label="Minimum experience (years)" name="minExperience" type="number" min="0" required defaultValue={editing.minExperience ?? 0} />
            <Field label="Required skills (comma separated)" name="skills" required defaultValue={editing.skills?.join(', ')} />
            <Field label="Description" name="description" as="textarea" rows="3" required defaultValue={editing.description} className="sm:col-span-2" />
          </Form>
        </Modal>
      )}
    </>
  );
}
