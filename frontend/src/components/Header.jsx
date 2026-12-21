import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const homePath = user.role === 'admin' ? '/admin' : '/dashboard';

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="bg-[#0f2748] text-white shadow-lg">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link to={homePath} className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-lg font-black text-[#0f2748]">
            V
          </span>
          <span>
            <span className="block text-lg font-bold leading-tight">
              VaultPay Financial Core
            </span>
            <span className="block text-xs text-slate-300">
              Nexus Corporate Services
            </span>
          </span>
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-right">
            <p className="text-sm font-semibold">{user.name}</p>
            <p className="text-xs capitalize text-slate-300">
              {user.role}
              {user.company ? ' · ' + user.company : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold transition hover:bg-white/20"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
