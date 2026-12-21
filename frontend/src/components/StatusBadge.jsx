const styles = {
  Paid: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  Pending: 'bg-amber-100 text-amber-800 ring-amber-200',
  Overdue: 'bg-red-100 text-red-800 ring-red-200',
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={
        'inline-flex rounded-full px-2.5 py-1 text-xs font-bold ring-1 ' +
        (styles[status] || 'bg-slate-100 text-slate-700 ring-slate-200')
      }
    >
      {status}
    </span>
  );
}
