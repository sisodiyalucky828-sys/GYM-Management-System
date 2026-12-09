import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CalendarCheck,
  Dumbbell,
  UserCheck,
  Bell,
  Clock,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';

export default function MemberOverviewPage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.memberPortal
      .dashboard()
      .then(setData)
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your FITZONE portal..." />;
  if (!data) return null;

  const daysLeft = data.daysRemaining ?? 0;
  const expiringSoon = daysLeft >= 0 && daysLeft <= 7;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Hey {data.member?.fullName?.split(' ')[0] || 'Athlete'}, Ready to Train?
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Track your active membership, workout plan, coach schedule, and personal milestones.
          </p>
        </div>
        <Link
          to="/member/billing"
          className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-600 transition-colors"
        >
          Renew / Upgrade Plan <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {expiringSoon && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-sm text-amber-600 dark:text-amber-400">
                Membership Expiring in {daysLeft} Day{daysLeft === 1 ? '' : 's'}
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-300">
                Your {data.membership?.planName} expires on {data.membership?.endDate}. Renew now to avoid check-in interruption.
              </p>
            </div>
          </div>
          <Link
            to="/member/billing"
            className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white hover:bg-amber-600 shrink-0 text-center"
          >
            Renew Now
          </Link>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase text-zinc-500">Membership Status</span>
            <Award className="h-4 w-4 text-orange-500" />
          </div>
          <p className="text-lg font-extrabold">{data.membership?.planName || 'No Active Plan'}</p>
          <div className="mt-2 flex items-center justify-between">
            <StatusBadge status={data.membership?.status || 'EXPIRED'} />
            <span className="text-xs text-zinc-500">
              {data.membership?.endDate ? `Exp: ${data.membership.endDate}` : ''}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase text-zinc-500">Days Remaining</span>
            <Clock className="h-4 w-4 text-orange-500" />
          </div>
          <p className="text-3xl font-extrabold text-orange-500">{Math.max(0, daysLeft)}</p>
          <p className="text-xs text-zinc-500 mt-1">Expires {data.membership?.endDate || '—'}</p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase text-zinc-500">Visits This Month</span>
            <CalendarCheck className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-3xl font-extrabold">{data.monthlyVisits ?? 0}</p>
          <p className="text-xs text-zinc-500 mt-1">Total sessions: {data.totalVisits ?? 0}</p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase text-zinc-500">Assigned Trainer</span>
            <UserCheck className="h-4 w-4 text-orange-500" />
          </div>
          <p className="text-lg font-extrabold">{data.trainer?.trainerName || 'Not Assigned'}</p>
          <p className="text-xs text-zinc-500 mt-1">{data.trainer?.scheduleSlot || 'Ask front desk to assign'}</p>
        </div>
      </div>

      {/* Workout Plan & Notifications */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Dumbbell className="h-4 w-4 text-orange-500" /> My Workout Schedule
            </h2>
            <Link to="/member/workouts" className="text-xs font-bold text-orange-500 hover:underline">
              Full Plan
            </Link>
          </div>
          {data.workoutPlan ? (
            <div className="space-y-2">
              <p className="font-bold text-sm">{data.workoutPlan.title}</p>
              <p className="text-xs text-zinc-500">Goal: {data.workoutPlan.goal}</p>
              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3.5 border border-zinc-200 dark:border-zinc-800 text-xs leading-relaxed">
                {data.workoutPlan.weeklySchedule}
              </div>
            </div>
          ) : (
            <p className="text-sm text-zinc-500 py-6">No workout plan assigned yet.</p>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Bell className="h-4 w-4 text-orange-500" /> Recent Alerts
            </h2>
            <Link to="/member/notifications" className="text-xs font-bold text-orange-500 hover:underline">
              View All
            </Link>
          </div>
          {(data.recentNotifications || []).length === 0 ? (
            <p className="text-sm text-zinc-500 py-6">You have no alerts right now.</p>
          ) : (
            <div className="space-y-2.5">
              {data.recentNotifications.slice(0, 4).map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 bg-zinc-50 dark:bg-zinc-950"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold">{n.title}</p>
                    <span className="text-[10px] text-zinc-500">{n.channel}</span>
                  </div>
                  <p className="text-xs text-zinc-500 mt-1">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
