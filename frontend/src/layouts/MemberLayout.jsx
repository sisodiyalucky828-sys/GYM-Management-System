import { useState } from 'react';
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarCheck,
  CreditCard,
  Dumbbell,
  Bell,
  UserCircle,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import ThemeToggle from '../components/common/ThemeToggle';
import { useAuth } from '../context/AuthContext';

const MEMBER_NAV = [
  { to: '/member', label: 'My Overview', icon: LayoutDashboard, end: true },
  { to: '/member/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/member/billing', label: 'Membership & Bills', icon: CreditCard },
  { to: '/member/workouts', label: 'Workouts & Progress', icon: Dumbbell },
  { to: '/member/notifications', label: 'Notifications', icon: Bell },
  { to: '/member/profile', label: 'My Profile', icon: UserCircle },
];

export default function MemberLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between px-4 py-5 border-b border-zinc-200 dark:border-zinc-800/80">
          <Link to="/" onClick={() => setSidebarOpen(false)}>
            <BrandLogo size="sm" subtitle="Member Portal" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded-lg p-1.5 text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="p-3 space-y-1">
          {MEMBER_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-orange-500 text-white shadow-md shadow-orange-500/25'
                      : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="p-3 border-t border-zinc-200 dark:border-zinc-800/80 space-y-2">
        <Link
          to="/"
          className="flex items-center justify-between rounded-xl border border-zinc-200 dark:border-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:border-orange-500/50 transition-colors"
        >
          <span>Back to FITZONE Home</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
        <div className="flex items-center gap-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 p-2.5">
          <div className="h-9 w-9 rounded-lg bg-orange-500 text-white font-bold grid place-items-center shrink-0 text-sm">
            {(user?.fullName || 'M').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-zinc-900 dark:text-white">
              {user?.fullName || 'Member'}
            </p>
            <p className="truncate text-[11px] text-zinc-500">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-red-500/10 hover:text-red-500 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 flex">
      <aside className="hidden lg:block w-64 shrink-0 border-r border-zinc-200 bg-white dark:border-zinc-800/80 dark:bg-zinc-950 sticky top-0 h-screen">
        {navContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-64 max-w-[80vw] bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800 h-full z-10">
            {navContent}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-zinc-200 bg-white/85 px-4 sm:px-8 py-3.5 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/85">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-xl border border-zinc-200 dark:border-zinc-800 p-2 text-zinc-600 dark:text-zinc-300"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-orange-500">
                Member Athlete Space
              </p>
              <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                Welcome back, {user?.fullName || 'Athlete'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/member/notifications"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-700 hover:border-orange-500/60 hover:text-orange-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 transition-colors"
              aria-label="Member notifications"
            >
              <Bell className="h-4 w-4" />
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
