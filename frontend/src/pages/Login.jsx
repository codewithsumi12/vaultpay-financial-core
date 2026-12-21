import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    try {
      const signedInUser = await login(email, password);
      toast.success('Welcome back, ' + signedInUser.name);
      navigate(signedInUser.role === 'admin' ? '/admin' : '/dashboard');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoEmail, demoPassword) {
    setEmail(demoEmail);
    setPassword(demoPassword);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0f2748] px-4 py-10">
      <section className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0f2748] text-2xl font-black text-white">
            V
          </div>
          <h1 className="mt-4 text-2xl font-black text-slate-900">
            VaultPay Financial Core
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Secure invoicing portal for Nexus Corporate Services
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-semibold">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={function (event) {
                setEmail(event.target.value);
              }}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-[#0f2748] focus:ring-2 focus:ring-blue-100"
              placeholder="you@company.com"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-semibold">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={function (event) {
                setPassword(event.target.value);
              }}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-[#0f2748] focus:ring-2 focus:ring-blue-100"
              placeholder="Enter your password"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#0f2748] px-4 py-3 font-bold text-white transition hover:bg-[#173a68] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-sm ring-1 ring-slate-200">
          <p className="font-bold text-slate-700">Demo accounts</p>
          <button
            type="button"
            onClick={function () {
              fillDemo('admin@nexuscorporate.com', 'admin123');
            }}
            className="mt-3 block w-full rounded-xl bg-white px-3 py-2 text-left ring-1 ring-slate-200 transition hover:ring-blue-300"
          >
            <span className="font-semibold">Admin:</span>{' '}
            admin@nexuscorporate.com / admin123
          </button>
          <button
            type="button"
            onClick={function () {
              fillDemo('client@acme.com', 'client123');
            }}
            className="mt-2 block w-full rounded-xl bg-white px-3 py-2 text-left ring-1 ring-slate-200 transition hover:ring-blue-300"
          >
            <span className="font-semibold">Client:</span> client@acme.com /
            client123
          </button>
        </div>
      </section>
    </main>
  );
}
