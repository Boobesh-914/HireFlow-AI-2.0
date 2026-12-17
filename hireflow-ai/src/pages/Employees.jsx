import { useState } from 'react';
import { Mail, MapPin, Phone, Plus, UserPlus } from 'lucide-react';
import { Avatar, Badge, Button, Card, EmptyState, Field, Form, Modal, PageHeader } from '../components/ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { DEPARTMENTS } from '../data/sampleData.js';
import { formatDate, today } from '../utils/format.js';

export default function Employees() {
  const { employees, candidates, jobs, attendance, leaves, add, patch, notify } = useApp();
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('All');
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);

  const list = employees.filter(
    (e) => (department === 'All' || e.department === department) && `${e.name} ${e.designation} ${e.id}`.toLowerCase().includes(search.toLowerCase()),
  );
  const hires = candidates.filter((c) => c.status === 'Hired' && !employees.some((e) => e.email === c.email));
  const profile = employees.find((e) => e.id === viewing);

  const nextId = () => `EMP-${String(Math.max(0, ...employees.map((e) => Number(e.id.slice(4)))) + 1).padStart(3, '0')}`;

  const onboard = () => {
    const hire = hires[0];
    const job = jobs.find((j) => j.id === hire.jobId);
    setEditing({ name: hire.name, email: hire.email, phone: hire.phone, department: job?.department, designation: job?.title, location: job?.location, joined: today() });
  };

  const save = (v) => {
    if (employees.some((e) => e.id !== editing.id && e.email.toLowerCase() === v.email.toLowerCase())) return notify('That email is already in use', 'error');
    if (editing.id) patch('employees', editing.id, v, `Profile updated: ${v.name}`);
    else add('employees', { ...v, id: nextId() }, `${v.name} added to ${v.department}`);
    notify('Employee saved');
    setEditing(null);
  };

  return (
    <>
      <PageHeader title="Employees" subtitle={`${employees.length} people across ${new Set(employees.map((e) => e.department)).size} departments`}>
        {hires.length > 0 && <Button variant="secondary" icon={UserPlus} onClick={onboard}>Onboard hire ({hires.length})</Button>}
        <Button icon={Plus} onClick={() => setEditing({ joined: today() })}>Add employee</Button>
      </PageHeader>

      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_220px]">
        <Field placeholder="Search by name, designation or ID" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Field as="select" aria-label="Department" value={department} onChange={(e) => setDepartment(e.target.value)} options={[['All', 'All departments'], ...DEPARTMENTS.map((d) => [d, d])]} />
      </div>

      {!list.length && <Card><EmptyState text="No employees match." /></Card>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {list.map((e) => (
          <button key={e.id} type="button" onClick={() => setViewing(e.id)} className="rounded-2xl border border-slate-200/70 bg-white p-5 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <span className="flex justify-center"><Avatar name={e.name} size="lg" /></span>
            <span className="mt-3 block font-semibold">{e.name}</span>
            <span className="block text-sm text-slate-500">{e.designation}</span>
            <span className="mt-2 block"><Badge tone="violet">{e.department}</Badge></span>
          </button>
        ))}
      </div>

      {profile && (
        <Modal title="Employee profile" onClose={() => setViewing(null)}>
          <div className="flex items-center gap-4">
            <Avatar name={profile.name} size="lg" />
            <div>
              <h3 className="text-lg font-semibold">{profile.name}</h3>
              <p className="text-sm text-slate-500">{profile.designation} · {profile.department}</p>
            </div>
          </div>
          <ul className="mt-4 space-y-2 text-sm text-slate-600">
            <li className="flex gap-2"><Mail size={16} />{profile.email}</li>
            <li className="flex gap-2"><Phone size={16} />{profile.phone}</li>
            <li className="flex gap-2"><MapPin size={16} />{profile.location}</li>
          </ul>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            {[
              ['Employee ID', profile.id],
              ['Joined', formatDate(profile.joined)],
              ['Days attended', attendance.filter((a) => a.employeeId === profile.id).length],
              ['Leave requests', leaves.filter((l) => l.employeeId === profile.id).length],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-400">{k}</dt><dd className="font-medium">{v}</dd></div>
            ))}
          </dl>
          <div className="mt-4 flex justify-end">
            <Button onClick={() => { setEditing(profile); setViewing(null); }}>Edit profile</Button>
          </div>
        </Modal>
      )}

      {editing && (
        <Modal title={editing.id ? 'Edit employee' : 'Add employee'} onClose={() => setEditing(null)}>
          <Form onSubmit={save} submitLabel="Save employee">
            <Field label="Full name" name="name" required pattern=".*\S.*" defaultValue={editing.name} />
            <Field label="Email" name="email" type="email" required defaultValue={editing.email} />
            <Field label="Phone" name="phone" type="tel" required defaultValue={editing.phone} />
            <Field label="Location" name="location" required defaultValue={editing.location} />
            <Field label="Department" name="department" as="select" options={DEPARTMENTS} defaultValue={editing.department} />
            <Field label="Designation" name="designation" required defaultValue={editing.designation} />
            <Field label="Joining date" name="joined" type="date" required defaultValue={editing.joined} />
          </Form>
        </Modal>
      )}
    </>
  );
}
