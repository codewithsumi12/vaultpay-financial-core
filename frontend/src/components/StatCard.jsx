export default function StatCard({ label, value, note }) {
  return (
    <article className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-3xl font-black tracking-tight text-[#0f2748]">
        {value}
      </p>
      {note ? <p className="mt-1 text-sm text-slate-500">{note}</p> : null}
    </article>
  );
}
