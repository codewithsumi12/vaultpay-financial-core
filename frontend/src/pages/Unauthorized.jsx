import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Unauthorized() {
  const { user } = useAuth();
  const homePath = user && user.role === 'admin' ? '/admin' : '/dashboard';

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <section className="w-full max-w-lg rounded-3xl bg-white p-10 text-center shadow-xl">
        <p className="text-6xl font-black tracking-tight text-[#0f2748]">403</p>
        <h1 className="mt-3 text-2xl font-bold text-slate-900">Unauthorized</h1>
        <p className="mt-3 leading-7 text-slate-600">
          403 — Unauthorized. You do not have permission to view this page.
        </p>
        <Link
          to={homePath}
          className="mt-7 inline-flex rounded-xl bg-[#0f2748] px-5 py-3 font-semibold text-white transition hover:bg-[#173a68]"
        >
          Back to my dashboard
        </Link>
      </section>
    </main>
  );
}
