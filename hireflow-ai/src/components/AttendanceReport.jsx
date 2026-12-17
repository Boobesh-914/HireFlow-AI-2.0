import { useState } from 'react';
import { Download } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { attendanceSummary } from '../utils/attendance.js';
import { downloadCSV } from '../utils/csv.js';
import { today } from '../utils/format.js';
import { Button, Card, Field, Table } from './ui.jsx';

export default function AttendanceReport() {
  const { employees, attendance, leaves } = useApp();
  const months = [...new Set([today().slice(0, 7), ...attendance.map((a) => a.date.slice(0, 7))])].sort().reverse();
  const [month, setMonth] = useState(months[0]);
  const rows = attendanceSummary(employees, attendance, leaves, month);

  return (
    <Card
      title="Monthly attendance report"
      action={
        <div className="flex gap-2">
          <Field as="select" aria-label="Month" value={month} onChange={(e) => setMonth(e.target.value)} options={months} />
          <Button
            variant="secondary"
            icon={Download}
            onClick={() => downloadCSV(`attendance-${month}.csv`, rows.map((r) => ({ ID: r.employee.id, Name: r.employee.name, Present: r.Present, Late: r.Late, Absent: r.Absent, Leave: r['On leave'], 'Attendance %': r.rate ?? '' })))}
          >
            CSV
          </Button>
        </div>
      }
    >
      <Table
        columns={['Employee', 'Present', 'Late', 'Absent', 'Leave', 'Attendance']}
        rows={rows.map((r) => ({
          key: r.employee.id,
          cells: [r.employee.name, r.Present, r.Late, r.Absent, r['On leave'], r.rate === null ? '—' : `${r.rate}%`],
        }))}
      />
    </Card>
  );
}
