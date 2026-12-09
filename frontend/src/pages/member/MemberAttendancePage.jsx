import { useEffect, useState } from 'react';
import { CalendarCheck, Clock } from 'lucide-react';
import { api } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';

export default function MemberAttendancePage() {
  const { showToast } = useToast();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.memberPortal
      .attendance()
      .then((res) => setRecords(res || []))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your attendance logs..." />;

  const formatTime = (iso) =>
    iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';

  const totalMinutes = records.reduce((acc, r) => acc + (r.durationMinutes || 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">My Gym Attendance History</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Your private check-in/out logs and cumulative training time.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70 flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-orange-500/15 text-orange-500 grid place-items-center">
            <CalendarCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-zinc-500">Total Sessions Logged</p>
            <p className="text-2xl font-extrabold">{records.length}</p>
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70 flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-emerald-500/15 text-emerald-500 grid place-items-center">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-zinc-500">Total Time Trained</p>
            <p className="text-2xl font-extrabold">{Math.round(totalMinutes / 60)} hrs ({totalMinutes} mins)</p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/70 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
            <tr>
              <th className="px-5 py-3.5">Date</th>
              <th className="px-5 py-3.5">Check-In</th>
              <th className="px-5 py-3.5">Check-Out</th>
              <th className="px-5 py-3.5">Duration</th>
              <th className="px-5 py-3.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {records.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-zinc-500">
                  No gym visits recorded yet.
                </td>
              </tr>
            ) : (
              records.map((att) => (
                <tr key={att.id}>
                  <td className="px-5 py-3.5 font-semibold">{att.attendanceDate}</td>
                  <td className="px-5 py-3.5 text-emerald-500">{formatTime(att.checkInTime)}</td>
                  <td className="px-5 py-3.5 text-zinc-500">{formatTime(att.checkOutTime)}</td>
                  <td className="px-5 py-3.5">{att.durationMinutes ? `${att.durationMinutes} min` : 'Active'}</td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={att.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
