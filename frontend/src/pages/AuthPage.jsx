import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Mail, User, Phone, MapPin, ShieldAlert, ArrowRight, Loader2, Eye, EyeOff } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import ThemeToggle from '../components/common/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedPlan = searchParams.get('plan') || '';

  const { login, register } = useAuth();
  const { showToast } = useToast();

  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    address: '',
    emergencyContact: '',
  });

  const handleChange = (e) => {
    setError('');
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = isRegister
        ? await register(form)
        : await login(form.email, form.password);

      showToast(`Signed in as ${user.fullName}`, 'success', 'Welcome to FITZONE');
      navigate(user.role === 'ADMIN' ? '/admin' : '/member', { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed. Check credentials or ensure backend is running.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col">
      <header className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-900">
        <Link to="/">
          <BrandLogo subtitle="Gym Management Platform" />
        </Link>
        <div className="flex items-center gap-3">
          <Link
            to={isRegister ? '/login' : '/register'}
            className="text-sm font-semibold text-zinc-600 hover:text-orange-500 dark:text-zinc-300"
          >
            {isRegister ? 'Already a member? Sign In' : 'New here? Join FITZONE'}
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <div className="flex-1 grid lg:grid-cols-2">
        <div className="hidden lg:flex flex-col justify-between bg-zinc-950 text-white p-12 relative overflow-hidden border-r border-zinc-800">
          <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-orange-500/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-orange-600/15 blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-6 max-w-md mt-12">
            <span className="inline-flex items-center rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-orange-400">
              Secure RBAC Portal
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight leading-tight">
              One Unified Platform for <span className="text-orange-500">Owners &amp; Athletes</span>
            </h1>
            <p className="text-zinc-400 leading-relaxed">
              Manage memberships, live floor attendance, trainer assignments, automated expiry reminders,
              and verified payments backed by Spring Boot &amp; MySQL.
            </p>
          </div>

          <div className="relative z-10 grid grid-cols-2 gap-4 pt-8 border-t border-zinc-800">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
              <p className="text-xs font-bold text-orange-400 uppercase tracking-wider">Gym Owner</p>
              <p className="text-xs text-zinc-400 mt-1">
                Full dashboard analytics, member CRUD, check-in desk, reports &amp; notifications.
              </p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
              <p className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Member Account</p>
              <p className="text-xs text-zinc-400 mt-1">
                Isolated personal portal for attendance logs, workouts, trainer &amp; billing receipts.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center p-6 sm:p-12">
          <div className="w-full max-w-md space-y-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white">
                {isRegister ? 'Create Your FITZONE Account' : 'Sign In to FITZONE'}
              </h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                {isRegister
                  ? preselectedPlan
                    ? `Registering with interest in: ${preselectedPlan}`
                    : 'Register as a gym member to access workouts, attendance & billing.'
                  : 'Use your Admin or Member account credentials to continue.'}
              </p>
            </div>

            {error && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-sm text-red-600 dark:text-red-400 flex items-start gap-2.5">
                <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {isRegister && (
                <>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                      Full Name *
                    </label>
                    <div className="relative">
                      <User className="h-4 w-4 text-zinc-400 absolute left-3.5 top-3.5" />
                      <input
                        type="text"
                        name="fullName"
                        required
                        value={form.fullName}
                        onChange={handleChange}
                        placeholder="Aarav Sharma"
                        className="w-full rounded-xl border border-zinc-200 bg-white pl-10 pr-4 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-white focus:border-orange-500 outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                        Phone Number *
                      </label>
                      <div className="relative">
                        <Phone className="h-4 w-4 text-zinc-400 absolute left-3.5 top-3.5" />
                        <input
                          type="tel"
                          name="phone"
                          required
                          value={form.phone}
                          onChange={handleChange}
                          placeholder="+91 98765 43210"
                          className="w-full rounded-xl border border-zinc-200 bg-white pl-10 pr-3 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-white focus:border-orange-500 outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                        Emergency Contact
                      </label>
                      <input
                        type="text"
                        name="emergencyContact"
                        value={form.emergencyContact}
                        onChange={handleChange}
                        placeholder="+91 98111 22334"
                        className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-white focus:border-orange-500 outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                      Address
                    </label>
                    <div className="relative">
                      <MapPin className="h-4 w-4 text-zinc-400 absolute left-3.5 top-3.5" />
                      <input
                        type="text"
                        name="address"
                        value={form.address}
                        onChange={handleChange}
                        placeholder="Indiranagar, Bengaluru"
                        className="w-full rounded-xl border border-zinc-200 bg-white pl-10 pr-4 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-white focus:border-orange-500 outline-none"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-zinc-400 absolute left-3.5 top-3.5" />
                  <input
                    type="email"
                    name="email"
                    required
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@fitzone.com"
                    className="w-full rounded-xl border border-zinc-200 bg-white pl-10 pr-4 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-white focus:border-orange-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Password *
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-zinc-400 absolute left-3.5 top-3.5" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    name="password"
                    required
                    minLength={6}
                    value={form.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-zinc-200 bg-white pl-10 pr-10 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-white focus:border-orange-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((p) => !p)}
                    className="absolute right-3 top-3 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                    aria-label="Toggle password visibility"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-orange-500/25 hover:bg-orange-600 disabled:opacity-50 transition-all cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <span>{isRegister ? 'Create Member Account' : 'Sign In'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {!isRegister && (
              <div className="rounded-xl border border-zinc-200 bg-white p-4 text-xs dark:border-zinc-800 dark:bg-zinc-900/70 space-y-2">
                <p className="font-bold text-zinc-700 dark:text-zinc-200 uppercase tracking-wider">
                  Seeded Local Accounts (MySQL Backend)
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({ ...p, email: 'owner@fitzone.fit', password: 'Admin@123' }))
                    }
                    className="rounded-lg bg-orange-500/15 px-2.5 py-1.5 font-semibold text-orange-600 dark:text-orange-400 hover:bg-orange-500/25 cursor-pointer"
                  >
                    Fill Admin Login
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({ ...p, email: 'aarav@fitzone.fit', password: 'Member@123' }))
                    }
                    className="rounded-lg bg-zinc-200 px-2.5 py-1.5 font-semibold text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200 hover:bg-zinc-300 dark:hover:bg-zinc-700 cursor-pointer"
                  >
                    Fill Member Login
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
