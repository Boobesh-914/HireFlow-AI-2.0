import { useState } from 'react';
import { LogIn, LogOut } from 'lucide-react';
import AttendanceReport from '../components/AttendanceReport.jsx';
import { Badge, Button, Card, Field, PageHeader, StatCard, Table, Tabs } from '../components/ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { attendanceStatus, LATE_AFTER } from '../utils/attendance.js';
import { formatDate, hoursWorked, nowTime, today } from '../utils/format.js';
import { CircleAlert, CircleCheck, Clock, Plane } from 'lucide-react';

export default function Attendance() {
  const { employees, attendance, leaves, update, notify } = useApp();
  const [tab, setTab] = useState('Daily');
  const [date, setDate] = useState(today());
  const rows = employees.map((e) => ({ e, ...attendanceStatus(e.id, date, attendance, leaves) }));
  const count = (s) => rows.filter((r) => r.status === s).length;

  const checkIn = (e) => {
    update((s) => ({ attendance: [...s.attendance, { employeeId: e.id, date: today(), checkIn: nowTime(), checkOut: '' }] }), `${e.name} checked in`);
    notify(`${e.name} checked in`);
  };
  const checkOut = (e) => {
    update((s) => ({ attendance: s.attendance.map((a) => (a.employeeId === e.id && a.date === today() ? { ...a, checkOut: nowTime() } : a)) }), `${e.name} checked out`);
    notify(`${e.name} checked out`);
  };

  return (
    <>
      <PageHeader title="Attendance" subtitle={`Check-ins after ${LATE_AFTER} are marked late.`} />
      <Tabs tabs={['Daily', 'Report']} value={tab} onChange={setTab} />

      {tab === 'Report' ? (
        <AttendanceReport />
      ) : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Present" value={count('Present')} icon={CircleCheck} />
            <StatCard label="Late" value={count('Late')} icon={Clock} />
            <StatCard label={date < today() ? 'Absent' : 'Not marked'} value={count(date < today() ? 'Absent' : 'Not marked')} icon={CircleAlert} />
            <StatCard label="On leave" value={count('On leave')} icon={Plane} />
          </div>
          <Card title={formatDate(date)} action={<Field type="date" aria-label="Date" max={today()} value={date} onChange={(e) => setDate(e.target.value || today())} />}>
            <Table
              columns={['Employee', 'Department', 'Check-in', 'Check-out', 'Hours', 'Status', 'Action']}
              rows={rows.map(({ e, record, status }) => ({
                key: e.id,
                cells: [
                  <span key="n" className="font-medium">{e.name}</span>,
                  e.department,
                  record?.checkIn || '—',
                  record?.checkOut || '—',
                  record?.checkOut ? hoursWorked(record.checkIn, record.checkOut).toFixed(1) : '—',
                  <Badge key="s">{status}</Badge>,
                  date !== today() || status === 'On leave' ? '—'
                    : !record ? <Button key="a" size="sm" icon={LogIn} onClick={() => checkIn(e)}>Check in</Button>
                    : !record.checkOut ? <Button key="a" size="sm" variant="secondary" icon={LogOut} onClick={() => checkOut(e)}>Check out</Button>
                    : <span key="a" className="text-xs text-slate-400">Done</span>,
                ],
              }))}
            />
          </Card>
        </>
      )}
    </>
  );
}
