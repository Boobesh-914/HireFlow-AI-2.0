import { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { Badge, Button, Card, Field, Form, Modal, PageHeader, Table, Tabs } from '../components/ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { LEAVE_TYPES } from '../data/sampleData.js';
import { daysBetween, formatDate, today, uid } from '../utils/format.js';

export default function LeaveManagement() {
  const { leaves, employees, add, patch, notify } = useApp();
  const [tab, setTab] = useState('Pending');
  const [who, setWho] = useState('All');
  const [applying, setApplying] = useState(false);
  const nameOf = (id) => employees.find((e) => e.id === id)?.name ?? id;

  const list = leaves.filter((l) => (tab === 'History' ? l.status !== 'Pending' : l.status === 'Pending') && (who === 'All' || l.employeeId === who));

  const apply = (v) => {
    if (v.to < v.from) return notify('The end date is before the start date', 'error');
    const overlap = leaves.some((l) => l.employeeId === v.employeeId && l.status !== 'Rejected' && l.from <= v.to && v.from <= l.to);
    if (overlap) return notify('This overlaps an existing leave request', 'error');
    add('leaves', { ...v, id: uid('LV'), status: 'Pending', applied: today() }, `${nameOf(v.employeeId)} requested ${v.type.toLowerCase()} leave`);
    notify('Leave request submitted');
    setApplying(false);
    setTab('Pending');
  };

  const decide = (leave, status) => {
    patch('leaves', leave.id, { status }, `Leave ${status.toLowerCase()} for ${nameOf(leave.employeeId)}`);
    notify(`Leave ${status.toLowerCase()}`);
  };

  return (
    <>
      <PageHeader title="Leave Management" subtitle="Apply, approve and track time off.">
        <Button icon={Plus} onClick={() => setApplying(true)}>Apply for leave</Button>
      </PageHeader>

      <div className="flex flex-wrap items-start justify-between gap-2">
        <Tabs tabs={['Pending', 'History']} value={tab} onChange={setTab} />
        <div className="mb-4">
          <Field as="select" aria-label="Employee" value={who} onChange={(e) => setWho(e.target.value)} options={[['All', 'All employees'], ...employees.map((e) => [e.id, e.name])]} />
        </div>
      </div>

      <Card>
        <Table
          columns={['Employee', 'Type', 'Dates', 'Days', 'Reason', 'Status', tab === 'Pending' ? 'Decision' : '']}
          empty={tab === 'Pending' ? 'No requests waiting.' : 'No leave history.'}
          rows={list.map((l) => ({
            key: l.id,
            cells: [
              <span key="n" className="font-medium">{nameOf(l.employeeId)}</span>,
              l.type,
              `${formatDate(l.from)} – ${formatDate(l.to)}`,
              daysBetween(l.from, l.to),
              l.reason,
              <Badge key="s">{l.status}</Badge>,
              tab === 'Pending' ? (
                <div key="d" className="flex gap-2">
                  <Button size="sm" variant="success" icon={Check} onClick={() => decide(l, 'Approved')}>Approve</Button>
                  <Button size="sm" variant="danger" icon={X} onClick={() => decide(l, 'Rejected')}>Reject</Button>
                </div>
              ) : (
                <Button key="u" size="sm" variant="ghost" onClick={() => decide(l, 'Pending')}>Reopen</Button>
              ),
            ],
          }))}
        />
      </Card>

      {applying && (
        <Modal title="Apply for leave" onClose={() => setApplying(false)}>
          <Form onSubmit={apply} submitLabel="Submit request">
            <Field label="Employee" name="employeeId" as="select" options={employees.map((e) => [e.id, e.name])} />
            <Field label="Leave type" name="type" as="select" options={LEAVE_TYPES} />
            <Field label="From" name="from" type="date" required defaultValue={today()} />
            <Field label="To (calendar days)" name="to" type="date" required defaultValue={today()} />
            <Field label="Reason" name="reason" as="textarea" rows="3" required className="sm:col-span-2" />
          </Form>
        </Modal>
      )}
    </>
  );
}
