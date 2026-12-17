import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Inbox, X } from 'lucide-react';

const cx = (...classes) => classes.filter(Boolean).join(' ');

const variants = {
  primary: 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-sm hover:shadow-md hover:brightness-110',
  secondary: 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50',
  success: 'bg-emerald-600 text-white hover:bg-emerald-700',
  danger: 'bg-white text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50',
  ghost: 'text-slate-500 hover:bg-slate-100 hover:text-slate-800',
};

export function Button({ variant = 'primary', size = 'md', icon: Icon, children, className, ...props }) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap transition active:scale-95 disabled:pointer-events-none disabled:opacity-40',
        size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-4 py-2 text-sm',
        variants[variant],
        className,
      )}
      {...props}
    >
      {Icon && <Icon size={size === 'sm' ? 14 : 16} />}
      {children}
    </button>
  );
}

export function Card({ title, action, children, className }) {
  return (
    <section className={cx('min-w-0 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm sm:p-5', className)}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-slate-900">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

const tones = {
  blue: 'bg-blue-50 text-blue-700',
  violet: 'bg-violet-50 text-violet-700',
  green: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  red: 'bg-rose-50 text-rose-700',
  slate: 'bg-slate-100 text-slate-600',
};

const statusTones = {
  Open: 'green', Closed: 'slate', Applied: 'blue', Screening: 'violet', Shortlisted: 'violet', Interview: 'amber',
  Offered: 'green', Hired: 'green', Rejected: 'red', Scheduled: 'blue', Completed: 'green', Cancelled: 'slate',
  Pending: 'amber', Approved: 'green', Present: 'green', Late: 'amber', Absent: 'red', 'On leave': 'violet',
  'Not marked': 'slate',
};

export function Badge({ children, tone }) {
  return (
    <span className={cx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', tones[tone || statusTones[children] || 'slate'])}>
      {children}
    </span>
  );
}

export function Avatar({ name, size = 'md' }) {
  const initials = name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase();
  return (
    <span className={cx('grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue-500 to-violet-500 font-semibold text-white', size === 'lg' ? 'size-14 text-lg' : 'size-9 text-xs')}>
      {initials}
    </span>
  );
}

export function StatCard({ label, value, hint, icon: Icon, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      onClick={onClick}
      className="group flex items-start justify-between gap-2 rounded-2xl border border-slate-200/70 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5"
    >
      <span>
        <span className="block text-sm text-slate-500">{label}</span>
        <span className="mt-1 block text-3xl font-bold text-slate-900">{value}</span>
        {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
      </span>
      <span className="rounded-xl bg-gradient-to-br from-blue-50 to-violet-100 p-2.5 text-violet-600 transition group-hover:scale-110">
        <Icon size={20} />
      </span>
    </Tag>
  );
}

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Portal to <body> so animated page wrappers cannot trap the fixed overlay.
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex animate-fade-in items-end justify-center bg-slate-900/40 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-label={title} className="max-h-[92vh] w-full animate-fade-up overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:max-w-lg sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <Button variant="ghost" size="sm" icon={X} onClick={onClose} aria-label="Close" />
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

const control = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100';

export function Field({ label, as = 'input', options, className, ...props }) {
  const Tag = as;
  return (
    <label className={cx('block', className)}>
      {label && <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>}
      <Tag className={control} aria-label={label ? undefined : props.placeholder} {...props}>
        {as === 'select'
          ? options.map((o) => {
              const [value, text] = Array.isArray(o) ? o : [o, o];
              return <option key={value} value={value}>{text}</option>;
            })
          : undefined}
      </Tag>
    </label>
  );
}

/** Uncontrolled form: onSubmit receives the named field values as an object. */
export function Form({ onSubmit, submitLabel, children, secondary }) {
  return (
    <form
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const values = Object.fromEntries(new FormData(e.currentTarget));
        Object.keys(values).forEach((k) => typeof values[k] === 'string' && (values[k] = values[k].trim()));
        onSubmit(values);
      }}
    >
      {children}
      <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
        {secondary}
        <Button type="submit">{submitLabel}</Button>
      </div>
    </form>
  );
}

export function Table({ columns, rows, empty = 'Nothing to show yet.' }) {
  if (!rows.length) return <EmptyState text={empty} />;
  return (
    <div className="-mx-4 overflow-x-auto sm:-mx-5">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-100 text-xs text-slate-400 uppercase">
            {columns.map((c) => <th key={c} className="px-4 py-2 font-medium sm:px-5">{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-b border-slate-50 transition last:border-0 hover:bg-violet-50/40">
              {row.cells.map((cell, i) => <td key={columns[i]} className="px-4 py-3 align-middle sm:px-5">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function EmptyState({ text }) {
  return (
    <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-slate-400">
      <Inbox size={28} />
      {text}
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="mb-4 inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-slate-200/60 p-1">
      {tabs.map((tab) => (
        <button
          type="button"
          key={tab}
          onClick={() => onChange(tab)}
          className={cx('rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap transition', value === tab ? 'bg-white text-violet-700 shadow-sm' : 'text-slate-500 hover:text-slate-800')}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}

export function BarList({ data, suffix = '', max }) {
  const top = max || Math.max(1, ...data.map(([, v]) => v));
  if (!data.length) return <EmptyState text="No data yet." />;
  return (
    <ul className="space-y-3">
      {data.map(([label, value]) => (
        <li key={label}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="text-slate-600">{label}</span>
            <span className="font-semibold text-slate-900">{value}{suffix}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full origin-left animate-grow rounded-full bg-gradient-to-r from-blue-500 to-violet-500" style={{ width: `${(value / top) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
