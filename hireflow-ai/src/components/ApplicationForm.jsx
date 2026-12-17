import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { MAX_RESUME_BYTES, validateResume } from '../services/webhook.js';
import { today, uid } from '../utils/format.js';
import { Field, Form } from './ui.jsx';

export default function ApplicationForm({ defaultJobId, onSubmitted }) {
  const { jobs, candidates, add, screenCandidate, notify } = useApp();
  const openJobs = jobs.filter((j) => j.status === 'Open');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');

  if (!openJobs.length) return <p className="text-sm text-slate-500">Open a vacancy in Recruitment before adding applications.</p>;

  const submit = (values) => {
    const problem = validateResume(file);
    if (problem) return setError(problem);
    const email = values.email.toLowerCase();
    if (candidates.some((c) => c.jobId === values.jobId && c.email.toLowerCase() === email)) {
      return setError('This email has already applied for that vacancy.');
    }
    const candidate = {
      id: uid('APP'),
      name: values.name,
      email: values.email,
      phone: values.phone,
      jobId: values.jobId,
      experience: Number(values.experience),
      coverNote: values.coverNote,
      status: 'Applied',
      applied: today(),
      resumeName: file.name,
      ai: { state: 'loading' },
    };
    const job = openJobs.find((j) => j.id === values.jobId);
    add('candidates', candidate, `${candidate.name} applied for ${job.title}`);
    notify('Application saved. Sending to the AI workflow…');
    screenCandidate(candidate, job, file);
    onSubmitted(candidate);
  };

  return (
    <Form onSubmit={submit} submitLabel="Submit application">
      <Field label="Vacancy" name="jobId" as="select" defaultValue={openJobs.some((j) => j.id === defaultJobId) ? defaultJobId : openJobs[0].id} options={openJobs.map((j) => [j.id, j.title])} className="sm:col-span-2" />
      <Field label="Full name" name="name" required pattern=".*\S.*" />
      <Field label="Email" name="email" type="email" required />
      <Field label="Phone" name="phone" type="tel" required />
      <Field label="Experience (years)" name="experience" type="number" min="0" max="50" step="0.5" defaultValue="0" required />
      <Field label="Cover note (optional)" name="coverNote" as="textarea" rows="2" className="sm:col-span-2" />
      <Field
        label={`Resume (PDF, DOC, DOCX or TXT, up to ${MAX_RESUME_BYTES / 1024 / 1024} MB)`}
        type="file"
        accept=".pdf,.doc,.docx,.txt"
        className="sm:col-span-2"
        onChange={(e) => {
          const picked = e.target.files[0] || null;
          setFile(picked);
          setError(picked ? validateResume(picked) : '');
        }}
      />
      {error && <p role="alert" className="text-sm text-rose-600 sm:col-span-2">{error}</p>}
    </Form>
  );
}
