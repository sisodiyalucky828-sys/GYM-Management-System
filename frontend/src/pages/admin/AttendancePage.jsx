import { useEffect, useState } from 'react';
import { LogIn, LogOut, Search, Users, Clock, Calendar } from 'lucide-react';
import { api } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';

export default function AttendancePage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('today');
  const [members, setMembers] = useState([]);
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [insideList, setInsideList] = useState([]);
  const [todayList, setTodayList] = useState([]);
  const [historyList, setHistoryList] = useState([]);
  const [monthlyReport, setMonthlyReport] = useState([]);
  const [searchName, setSearchName] = useState('');
  const [monthFilter, setMonthFilter] = useState(new Date().toISOString().slice(0, 7));
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [mList, inside, today, hist, monthly] = await Promise.all([
        api.members.list(),
        api.attendance.currentlyInside(),
        api.attendance.today(),
        api.attendance.history(searchName, monthFilter),
        api.attendance.monthlySummary(monthFilter),
      ]);
      setMembers(mList || []);
      setInsideList(inside || []);
      setTodayList(today || []);
      setHistoryList(hist || []);
      setMonthlyReport(monthly || []);
      if (!selectedMemberId && mList?.length) {
        setSelectedMemberId(String(mList[0].id));
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [monthFilter]);

  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        const hist = await api.attendance.history(searchName, monthFilter);
        setHistoryList(hist || []);
      } catch {
        // ignore typing transient
      }
    }, 250);
    return () => clearTimeout(t);
  }, [searchName, monthFilter]);

  const handleCheckIn = async () => {
    if (!selectedMemberId) return;
    try {
      await api.attendance.checkIn(Number(selectedMemberId));
      showToast('Member checked in successfully!', 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCheckOut = async (memberId) => {
    try {
      await api.attendance.checkOut(memberId);
      showToast('Member checked out & session duration recorded.', 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const formatTime = (iso) =>
    iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Gym Attendance System</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Track live check-ins, active floor occupancy, exit timestamps, and monthly attendance.
          </p>
        </div>

        {/* Check-in Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedMemberId}
            onChange={(e) => setSelectedMemberId(e.target.value)}
            className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-900 min-w-[220px]"
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.fullName} ({m.phone})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleCheckIn}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-600 cursor-pointer"
          >
            <LogIn className="h-4 w-4" /> Check In Member
          </button>
        </div>
      </div>

      {/* Currently Inside Gym Banner */}
      <div className="rounded-2xl border border-orange-500/30 bg-orange-500/5 p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Users className="h-5 w-5 text-orange-500" />
            Currently Inside Gym ({insideList.length})
          </h2>
          <span className="text-xs font-semibold text-emerald-500">Live Occupancy</span>
        </div>

        {insideList.length === 0 ? (
          <p className="text-sm text-zinc-500">No members are currently checked in.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {insideList.map((att) => (
              <div
                key={att.id}
                className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div>
                  <p className="font-bold text-sm">{att.memberName}</p>
                  <p className="text-xs text-zinc-500 flex items-center gap-1 mt-0.5">
                    <Clock className="h-3 w-3" /> Entered at {formatTime(att.checkInTime)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCheckOut(att.memberId)}
                  className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 text-white dark:bg-zinc-800 px-3 py-1.5 text-xs font-semibold hover:bg-orange-500 transition-colors cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" /> Check Out
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tabs & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900">
          {[
            { id: 'today', label: `Today's Attendance (${todayList.length})` },
            { id: 'history', label: 'Complete History' },
            { id: 'monthly', label: 'Monthly Report' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-orange-500 text-white'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {tab === 'history' && (
            <div className="relative">
              <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
                placeholder="Search member name..."
                className="rounded-xl border border-zinc-200 bg-white pl-9 pr-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900 outline-none"
              />
            </div>
          )}
          <div className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 dark:border-zinc-800 dark:bg-zinc-900">
            <Calendar className="h-4 w-4 text-orange-500" />
            <input
              type="month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="bg-transparent text-xs font-semibold outline-none"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading attendance records..." />
      ) : tab === 'monthly' ? (
        <div className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/70 overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
              <tr>
                <th className="px-5 py-3.5">Member</th>
                <th className="px-5 py-3.5">Total Visits ({monthFilter})</th>
                <th className="px-5 py-3.5">Total Minutes</th>
                <th className="px-5 py-3.5">Last Visit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {monthlyReport.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-zinc-500">
                    No attendance logged for {monthFilter}.
                  </td>
                </tr>
              ) : (
                monthlyReport.map((row) => (
                  <tr key={row.memberId}>
                    <td className="px-5 py-3.5 font-bold">{row.memberName}</td>
                    <td className="px-5 py-3.5">{row.totalVisits}</td>
                    <td className="px-5 py-3.5">{row.totalDurationMinutes} mins</td>
                    <td className="px-5 py-3.5 text-zinc-500">{row.lastVisitDate}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/70 overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
              <tr>
                <th className="px-5 py-3.5">Member</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Check-In</th>
                <th className="px-5 py-3.5">Check-Out</th>
                <th className="px-5 py-3.5">Duration</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {(tab === 'today' ? todayList : historyList).length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-zinc-500">
                    No attendance logs found.
                  </td>
                </tr>
              ) : (
                (tab === 'today' ? todayList : historyList).map((att) => (
                  <tr key={att.id}>
                    <td className="px-5 py-3.5 font-bold">{att.memberName}</td>
                    <td className="px-5 py-3.5">{att.attendanceDate}</td>
                    <td className="px-5 py-3.5 text-emerald-500 font-medium">{formatTime(att.checkInTime)}</td>
                    <td className="px-5 py-3.5 text-zinc-500">{formatTime(att.checkOutTime)}</td>
                    <td className="px-5 py-3.5">{att.durationMinutes ? `${att.durationMinutes} min` : 'In progress'}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={att.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {att.status === 'CHECKED_IN' && (
                        <button
                          type="button"
                          onClick={() => handleCheckOut(att.memberId)}
                          className="rounded-lg bg-orange-500 px-3 py-1 text-xs font-bold text-white hover:bg-orange-600 cursor-pointer"
                        >
                          Check Out
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
