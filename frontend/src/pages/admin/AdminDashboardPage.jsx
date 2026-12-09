import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserX,
  UserPlus,
  CalendarCheck,
  IndianRupee,
  Clock,
  AlertTriangle,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { api } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';

const PIE_COLORS = ['#f97316', '#18181b', '#fb923c', '#52525b', '#a1a1aa'];

export default function AdminDashboardPage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.dashboard.adminStats();
      setData(res);
    } catch (err) {
      setError(err.message || 'Could not load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) return <LoadingSpinner label="Loading FITZONE Owner Analytics..." />;

  if (error) {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center space-y-3">
        <p className="font-semibold text-red-500">{error}</p>
        <button
          type="button"
          onClick={loadDashboard}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-sm font-bold text-white cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" /> Retry
        </button>
      </div>
    );
  }

  const kpis = [
    { label: 'Total Members', value: data?.totalMembers ?? 0, icon: Users, color: 'text-zinc-900 dark:text-white', to: '/admin/members' },
    { label: 'Active Members', value: data?.activeMembers ?? 0, icon: UserCheck, color: 'text-emerald-500', to: '/admin/memberships' },
    { label: 'Expired Memberships', value: data?.expiredMemberships ?? 0, icon: UserX, color: 'text-red-500', to: '/admin/memberships' },
    { label: 'New Members (30d)', value: data?.newMembers ?? 0, icon: UserPlus, color: 'text-orange-500', to: '/admin/members' },
    { label: "Today's Attendance", value: data?.todaysAttendance ?? 0, icon: CalendarCheck, color: 'text-orange-500', to: '/admin/attendance' },
    {
      label: 'Monthly Revenue',
      value: `₹${Number(data?.monthlyRevenue ?? 0).toLocaleString('en-IN')}`,
      icon: IndianRupee,
      color: 'text-emerald-500',
      to: '/admin/payments',
    },
    {
      label: 'Pending Payments',
      value: data?.pendingPaymentsCount ?? 0,
      sub: `₹${Number(data?.pendingPaymentsAmount ?? 0).toLocaleString('en-IN')}`,
      icon: Clock,
      color: 'text-amber-500',
      to: '/admin/payments',
    },
    {
      label: 'Upcoming Expirations',
      value: data?.upcomingExpirations ?? 0,
      sub: 'Within 7 days',
      icon: AlertTriangle,
      color: 'text-amber-500',
      to: '/admin/notifications',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Owner Dashboard</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Real-time gym occupancy, membership health, collections, and automated retention alerts.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={async () => {
              try {
                const res = await api.notifications.runSweep();
                showToast(`Expiry sweep complete: ${res.sentCount || 0} alerts processed.`, 'success');
                loadDashboard();
              } catch (err) {
                showToast(err.message, 'error');
              }
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-bold hover:border-orange-500 dark:border-zinc-800 dark:bg-zinc-900 transition-colors cursor-pointer"
          >
            <AlertTriangle className="h-3.5 w-3.5 text-orange-500" /> Run Expiry Sweep
          </button>
          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600 transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              to={item.to}
              className="group rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70 hover:border-orange-500/60 transition-all"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {item.label}
                </span>
                <div className="h-9 w-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 grid place-items-center group-hover:bg-orange-500/15 transition-colors">
                  <Icon className={`h-4 w-4 ${item.color}`} />
                </div>
              </div>
              <div className="flex items-end justify-between">
                <div>
                  <p className={`text-2xl font-extrabold ${item.color}`}>{item.value}</p>
                  {item.sub && <p className="text-xs text-zinc-500 mt-0.5">{item.sub}</p>}
                </div>
                <ArrowUpRight className="h-4 w-4 text-zinc-400 group-hover:text-orange-500 transition-colors" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="mb-4">
            <h2 className="text-base font-bold">Monthly Revenue Trend (₹)</h2>
            <p className="text-xs text-zinc-500">Verified collections across Cash, UPI &amp; Online Gateway</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.revenueChart || []}>
                <defs>
                  <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(161,161,170,0.18)" />
                <XAxis dataKey="label" stroke="#71717a" fontSize={12} />
                <YAxis stroke="#71717a" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#18181b',
                    borderColor: '#27272a',
                    borderRadius: '12px',
                    color: '#fff',
                  }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#f97316" strokeWidth={2.5} fill="url(#revFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="mb-4">
            <h2 className="text-base font-bold">Daily Attendance (Last 7 Days)</h2>
            <p className="text-xs text-zinc-500">Member check-ins per day</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.attendanceChart || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(161,161,170,0.18)" />
                <XAxis dataKey="label" stroke="#71717a" fontSize={12} />
                <YAxis stroke="#71717a" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#18181b',
                    borderColor: '#27272a',
                    borderRadius: '12px',
                    color: '#fff',
                  }}
                />
                <Bar dataKey="checkIns" fill="#f97316" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Plan Breakdown + Expiring Soon + Currently Inside */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
          <h2 className="text-base font-bold mb-1">Active Plan Mix</h2>
          <p className="text-xs text-zinc-500 mb-3">Distribution across active memberships</p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.planBreakdown || []}
                  dataKey="count"
                  nameKey="planName"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={4}
                >
                  {(data?.planBreakdown || []).map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 mt-2">
            {(data?.planBreakdown || []).map((item, idx) => (
              <div key={item.planName} className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  {item.planName}
                </span>
                <span className="font-bold">{item.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold">Currently Inside Gym</h2>
              <p className="text-xs text-zinc-500">{(data?.currentlyInside || []).length} active on floor</p>
            </div>
            <Link to="/admin/attendance" className="text-xs font-bold text-orange-500 hover:underline">
              Manage
            </Link>
          </div>
          <div className="space-y-2.5">
            {(data?.currentlyInside || []).length === 0 ? (
              <p className="text-sm text-zinc-500 py-8 text-center">No members checked in right now.</p>
            ) : (
              data.currentlyInside.slice(0, 5).map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3 border border-zinc-200/70 dark:border-zinc-800"
                >
                  <div>
                    <p className="text-sm font-semibold">{att.memberName}</p>
                    <p className="text-xs text-zinc-500">
                      In at {att.checkInTime ? new Date(att.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                    </p>
                  </div>
                  <StatusBadge status="CHECKED_IN" />
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold">Expiring Soon</h2>
              <p className="text-xs text-zinc-500">Memberships expiring within 7 days</p>
            </div>
            <Link to="/admin/memberships" className="text-xs font-bold text-orange-500 hover:underline">
              Renewals
            </Link>
          </div>
          <div className="space-y-2.5">
            {(data?.expiringSoonList || []).length === 0 ? (
              <p className="text-sm text-zinc-500 py-8 text-center">No upcoming expirations in the next 7 days.</p>
            ) : (
              data.expiringSoonList.slice(0, 5).map((m) => (
                <div
                  key={m.membershipId}
                  className="flex items-center justify-between rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3 border border-zinc-200/70 dark:border-zinc-800"
                >
                  <div>
                    <p className="text-sm font-semibold">{m.memberName}</p>
                    <p className="text-xs text-zinc-500">
                      {m.planName} • Ends {m.endDate}
                    </p>
                  </div>
                  <StatusBadge status="EXPIRING_SOON" />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
