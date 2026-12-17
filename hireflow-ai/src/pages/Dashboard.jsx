import { Briefcase, CalendarClock, FileText, Plus, Users } from 'lucide-react';
import { Button, Card, BarList, EmptyState, PageHeader, StatCard, Badge } from '../components/ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { STATUSES } from '../data/sampleData.js';
import { navigate } from '../hooks/useHashRoute.js';
import { countBy, formatDate, timeAgo, today } from '../utils/format.js';

export default function Dashboard() {
  const { employees, jobs, candidates, interviews, activities, attendance, leaves } = useApp();
  const openJobs = jobs.filter((j) => j.status === 'Open');
  const upcoming = interviews
    .filter((i) => i.status === 'Scheduled' && i.date >= today())
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const byStatus = countBy(candidates, 'status');
  const presentToday = attendance.filter((a) => a.date === today()).length;

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`${presentToday} checked in today · ${leaves.filter((l) => l.status === 'Pending').length} leave request(s) waiting`}>
        <Button icon={Plus} onClick={() => navigate('screening')}>New application</Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Total employees" value={employees.length} icon={Users} onClick={() => navigate('employees')} />
        <StatCard label="Active vacancies" value={openJobs.length} hint={`${openJobs.reduce((n, j) => n + j.openings, 0)} positions`} icon={Briefcase} onClick={() => navigate('recruitment')} />
        <StatCard label="Total applicants" value={candidates.length} icon={FileText} onClick={() => navigate('recruitment/candidates')} />
        <StatCard label="Interviews scheduled" value={upcoming.length} hint="Upcoming" icon={CalendarClock} onClick={() => navigate('interviews')} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Hiring pipeline">
          <BarList data={STATUSES.map((s) => [s, byStatus[s] || 0])} />
        </Card>
        <Card title="Upcoming interviews" action={<Button size="sm" variant="ghost" onClick={() => navigate('interviews')}>View all</Button>}>
          {upcoming.length === 0 && <EmptyState text="No interviews scheduled." />}
          <ul className="space-y-3">
            {upcoming.slice(0, 5).map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-2 text-sm">
                <span>
                  <span className="block font-medium">{candidates.find((c) => c.id === i.candidateId)?.name ?? 'Removed candidate'}</span>
                  <span className="text-xs text-slate-400">with {i.interviewer}</span>
                </span>
                <Badge tone="violet">{formatDate(i.date)}, {i.time}</Badge>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Recent activities">
          <ul className="space-y-4">
            {activities.slice(0, 7).map((a) => (
              <li key={a.id} className="flex gap-3 text-sm">
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-violet-500" />
                <span>
                  {a.text}
                  <span className="block text-xs text-slate-400">{timeAgo(a.at)}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
