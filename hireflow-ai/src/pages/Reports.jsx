import { useState } from 'react';
import { Download } from 'lucide-react';
import AttendanceReport from '../components/AttendanceReport.jsx';
import { BarList, Button, Card, PageHeader, StatCard, Tabs } from '../components/ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { STATUSES } from '../data/sampleData.js';
import { downloadCSV } from '../utils/csv.js';
import { countBy } from '../utils/format.js';
import { Briefcase, FileText, Sparkles, UserCheck, Users } from 'lucide-react';

export default function Reports() {
  const { employees, jobs, candidates } = useApp();
  const [tab, setTab] = useState('Recruitment');
  const byStatus = countBy(candidates, 'status');
  const scores = candidates.filter((c) => c.ai.state === 'done' && c.ai.result.matchScore !== null).map((c) => c.ai.result.matchScore);
  const jobTitle = (id) => jobs.find((j) => j.id === id)?.title ?? '';

  return (
    <>
      <PageHeader title="Reports" subtitle="Live figures from the data in this app.">
        {tab === 'Recruitment' && (
          <Button variant="secondary" icon={Download} onClick={() => downloadCSV('recruitment.csv', candidates.map((c) => ({ ID: c.id, Name: c.name, Email: c.email, Vacancy: jobTitle(c.jobId), Status: c.status, Applied: c.applied, 'AI score': c.ai.result?.matchScore ?? '' })))}>Export CSV</Button>
        )}
        {tab === 'Employees' && (
          <Button variant="secondary" icon={Download} onClick={() => downloadCSV('employees.csv', employees.map((e) => ({ ID: e.id, Name: e.name, Department: e.department, Designation: e.designation, Location: e.location, Joined: e.joined })))}>Export CSV</Button>
        )}
      </PageHeader>

      <Tabs tabs={['Recruitment', 'Attendance', 'Employees']} value={tab} onChange={setTab} />

      {tab === 'Recruitment' && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Applications" value={candidates.length} icon={FileText} />
            <StatCard label="Open vacancies" value={jobs.filter((j) => j.status === 'Open').length} icon={Briefcase} />
            <StatCard label="Hired" value={byStatus.Hired || 0} icon={UserCheck} />
            <StatCard label="Average AI score" value={scores.length ? `${Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)}%` : '—'} hint={`${scores.length} screened`} icon={Sparkles} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Candidates by status"><BarList data={STATUSES.map((s) => [s, byStatus[s] || 0])} /></Card>
            <Card title="Applications per vacancy"><BarList data={jobs.map((j) => [j.title, candidates.filter((c) => c.jobId === j.id).length])} /></Card>
          </div>
        </>
      )}

      {tab === 'Attendance' && <AttendanceReport />}

      {tab === 'Employees' && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3">
            <StatCard label="Headcount" value={employees.length} icon={Users} />
            <StatCard label="Departments" value={new Set(employees.map((e) => e.department)).size} icon={Briefcase} />
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <Card title="By department"><BarList data={Object.entries(countBy(employees, 'department'))} /></Card>
            <Card title="By location"><BarList data={Object.entries(countBy(employees, 'location'))} /></Card>
            <Card title="By joining year">
              <BarList data={Object.entries(countBy(employees.map((e) => ({ year: e.joined.slice(0, 4) })), 'year')).sort()} />
            </Card>
          </div>
        </>
      )}
    </>
  );
}
