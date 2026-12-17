import { today } from './format.js';

export const LATE_AFTER = '09:30';

export function attendanceStatus(employeeId, date, attendance, leaves) {
  const record = attendance.find((a) => a.employeeId === employeeId && a.date === date);
  if (record) return { record, status: record.checkIn > LATE_AFTER ? 'Late' : 'Present' };
  const onLeave = leaves.some((l) => l.employeeId === employeeId && l.status === 'Approved' && l.from <= date && date <= l.to);
  const weekend = [0, 6].includes(new Date(`${date}T00:00:00`).getDay());
  if (onLeave) return { status: 'On leave' };
  return { status: weekend || date >= today() ? 'Not marked' : 'Absent' };
}

/** Per-employee totals over every weekday that has at least one record. */
export function attendanceSummary(employees, attendance, leaves, month) {
  const dates = [...new Set(attendance.map((a) => a.date))].filter((d) => d.startsWith(month));
  return employees.map((e) => {
    const totals = { Present: 0, Late: 0, Absent: 0, 'On leave': 0, 'Not marked': 0 };
    dates.filter((d) => d >= e.joined).forEach((d) => (totals[attendanceStatus(e.id, d, attendance, leaves).status] += 1));
    const attended = totals.Present + totals.Late;
    const expected = attended + totals.Absent;
    return { employee: e, ...totals, rate: expected ? Math.round((attended / expected) * 100) : null };
  });
}
