
import { useState } from 'react';
import {
  Bell,
  Briefcase,
  CalendarClock,
  CalendarDays,
  ChartColumn,
  CircleAlert,
  CircleCheck,
  Clock,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  ScanSearch,
  Sparkles,
  Users,
  X,
} from 'lucide-react';

import { useApp } from '../context/AppContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { navigate } from '../hooks/useHashRoute.js';

const NAV = [
  ['dashboard', 'Dashboard', LayoutDashboard],
  ['recruitment', 'Recruitment', Briefcase],
  ['screening', 'AI Resume Screening', ScanSearch],
  ['interviews', 'Interviews', CalendarClock],
  ['employees', 'Employees', Users],
  ['attendance', 'Attendance', Clock],
  ['leave', 'Leave', CalendarDays],
  ['reports', 'Reports', ChartColumn],
];

export default function Layout({ page, children }) {
  const [open, setOpen] = useState(false);

  const { leaves, toast, resetData } = useApp();
  const { user, logout } = useAuth();

  const pending = leaves.filter(
    (l) => l.status === 'Pending'
  ).length;

  const go = (path) => {
    navigate(path);
    setOpen(false);
  };

  const handleLogout = () => {
    const confirmed = window.confirm(
      'Are you sure you want to logout?'
    );

    if (!confirmed) return;

    logout();
    navigate('signin');
  };

  return (
    <div className="min-h-screen lg:pl-64">

      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-30 animate-fade-in bg-slate-900/40 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-gradient-to-b from-blue-950 via-indigo-950 to-violet-950 text-white transition-all duration-300 lg:visible lg:translate-x-0 ${
          open
            ? 'visible translate-x-0'
            : 'invisible -translate-x-full'
        }`}
      >
        <div className="flex items-center gap-3 px-5 py-5">
          <span className="rounded-xl bg-gradient-to-br from-blue-500 to-violet-500 p-2">
            <Sparkles size={20} />
          </span>

          <span className="text-lg font-bold">
            HireFlow AI
          </span>

          <button
            type="button"
            className="ml-auto lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3">
          {NAV.map(([path, label, Icon]) => (
            <button
              type="button"
              key={path}
              onClick={() => go(path)}
              aria-current={
                page === path ? 'page' : undefined
              }
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                page === path
                  ? 'bg-white/15 font-semibold text-white'
                  : 'text-indigo-200 hover:translate-x-1 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon size={18} />

              {label}

              {path === 'leave' && pending > 0 && (
                <span className="ml-auto rounded-full bg-violet-500 px-2 text-xs">
                  {pending}
                </span>
              )}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={() =>
            window.confirm(
              'Replace all your changes with the original sample data?'
            ) && resetData()
          }
          className="m-3 flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-indigo-300 hover:bg-white/10 hover:text-white"
        >
          <RotateCcw size={14} />
          Reset sample data
        </button>
      </aside>

      {/* Header */}
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200/70 bg-white/85 px-4 py-3 backdrop-blur sm:px-6">

        <button
          type="button"
          className="lg:hidden"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
        >
          <Menu size={22} />
        </button>

        <p className="text-sm text-slate-500">
          {new Date().toLocaleDateString('en-IN', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })}
        </p>

        <button
          type="button"
          onClick={() => go('leave')}
          className="relative ml-auto rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          aria-label={`${pending} pending leave requests`}
        >
          <Bell size={18} />

          {pending > 0 && (
            <span className="absolute top-1 right-1 size-2 rounded-full bg-violet-600" />
          )}
        </button>

        {/* HR Profile */}
        <div className="flex items-center gap-3">

          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold text-slate-800">
              {user?.name || 'HR User'}
            </p>

            <p className="text-xs text-slate-500">
              {user?.email || ''}
            </p>
          </div>

          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue-600 to-violet-600 text-xs font-bold text-white">
            {user?.name
              ? user.name.charAt(0).toUpperCase()
              : 'HR'}
          </span>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-slate-600 transition hover:bg-rose-50 hover:text-rose-600"
            title="Logout"
          >
            <LogOut size={17} />
            <span className="hidden sm:inline">
              Logout
            </span>
          </button>

        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl p-4 sm:p-6">
        {children}
      </main>

      {/* Toast Notifications */}
      {toast && (
        <div
          role="status"
          key={toast.id}
          className="fixed right-4 bottom-4 left-4 z-[60] flex animate-fade-up items-start gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-xl sm:left-auto sm:max-w-sm"
        >
          {toast.tone === 'error' ? (
            <CircleAlert
              size={18}
              className="shrink-0 text-rose-400"
            />
          ) : (
            <CircleCheck
              size={18}
              className="shrink-0 text-emerald-400"
            />
          )}

          {toast.message}
        </div>
      )}

    </div>
  );
}
