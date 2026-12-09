import { useEffect, useState } from 'react';
import { Dumbbell, Plus, TrendingUp, UserCheck } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { api } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import { useToast } from '../../context/ToastContext';

export default function MemberWorkoutsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [progModal, setProgModal] = useState(false);
  const [progForm, setProgForm] = useState({ weightKg: '', bodyFatPct: '', squatPrKg: '', benchPrKg: '', notes: '' });

  const loadWorkouts = async () => {
    setLoading(true);
    try {
      const res = await api.memberPortal.workouts();
      setData(res);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkouts();
  }, []);

  const handleLogProgress = async (e) => {
    e.preventDefault();
    try {
      await api.workouts.logProgress({
        weightKg: Number(progForm.weightKg),
        bodyFatPct: progForm.bodyFatPct ? Number(progForm.bodyFatPct) : null,
        squatPrKg: progForm.squatPrKg ? Number(progForm.squatPrKg) : null,
        benchPrKg: progForm.benchPrKg ? Number(progForm.benchPrKg) : null,
        notes: progForm.notes,
      });
      showToast('Fitness progress logged!', 'success');
      setProgModal(false);
      setProgForm({ weightKg: '', bodyFatPct: '', squatPrKg: '', benchPrKg: '', notes: '' });
      loadWorkouts();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading your workouts & fitness metrics..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">My Workouts &amp; Progress</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Your trainer-assigned weekly program, recommended exercises, and personal progress logs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setProgModal(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-bold text-white hover:bg-orange-600 cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Log Body &amp; Lift Progress
        </button>
      </div>

      {/* Trainer + Workout Plan */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70 space-y-3">
          <h2 className="text-base font-bold flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-orange-500" /> Assigned Trainer
          </h2>
          {data?.trainer ? (
            <div className="space-y-1.5 text-sm">
              <p className="text-lg font-extrabold">{data.trainer.trainerName}</p>
              <p className="text-xs font-semibold text-orange-500">{data.trainer.specialization}</p>
              <p className="text-xs text-zinc-500">Schedule: {data.trainer.scheduleSlot}</p>
              <p className="text-xs text-zinc-500">Contact: {data.trainer.trainerPhone}</p>
            </div>
          ) : (
            <p className="text-sm text-zinc-500">No trainer assigned yet.</p>
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70 space-y-3">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Dumbbell className="h-4 w-4 text-orange-500" /> Assigned Workout Plan
          </h2>
          {data?.workoutPlan ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-extrabold text-lg">{data.workoutPlan.title}</p>
                <span className="rounded-full bg-orange-500/15 px-3 py-0.5 text-xs font-bold text-orange-500">
                  {data.workoutPlan.difficulty}
                </span>
              </div>
              <p className="text-xs text-zinc-500">Goal: {data.workoutPlan.goal}</p>
              <p className="text-sm rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3.5 border border-zinc-200 dark:border-zinc-800">
                {data.workoutPlan.weeklySchedule}
              </p>
            </div>
          ) : (
            <p className="text-sm text-zinc-500">Ask your coach to assign a custom split.</p>
          )}
        </div>
      </div>

      {/* Progress Chart */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
        <h2 className="text-base font-bold flex items-center gap-2 mb-4">
          <TrendingUp className="h-4 w-4 text-orange-500" /> My Weight &amp; Strength Trend
        </h2>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data?.progressLogs || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(161,161,170,0.18)" />
              <XAxis dataKey="recordedDate" stroke="#71717a" fontSize={12} />
              <YAxis stroke="#71717a" fontSize={12} />
              <Tooltip />
              <Line type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#f97316" strokeWidth={2.5} />
              <Line type="monotone" dataKey="squatPrKg" name="Squat PR (kg)" stroke="#10b981" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Exercise Reference */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
        <h2 className="text-base font-bold mb-3">Gym Exercise Reference</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(data?.exercises || []).map((ex) => (
            <div key={ex.id} className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 bg-zinc-50 dark:bg-zinc-950">
              <span className="text-[10px] font-bold uppercase text-orange-500">{ex.category}</span>
              <p className="font-bold text-sm">{ex.name}</p>
              <p className="text-xs text-zinc-500">{ex.setsReps} • {ex.equipment}</p>
            </div>
          ))}
        </div>
      </div>

      <Modal isOpen={progModal} onClose={() => setProgModal(false)} title="Log My Progress">
        <form onSubmit={handleLogProgress} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              step="0.1"
              required
              placeholder="Weight (kg)"
              value={progForm.weightKg}
              onChange={(e) => setProgForm((p) => ({ ...p, weightKg: e.target.value }))}
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            />
            <input
              type="number"
              step="0.1"
              placeholder="Body Fat (%)"
              value={progForm.bodyFatPct}
              onChange={(e) => setProgForm((p) => ({ ...p, bodyFatPct: e.target.value }))}
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            />
            <input
              type="number"
              step="0.5"
              placeholder="Squat PR (kg)"
              value={progForm.squatPrKg}
              onChange={(e) => setProgForm((p) => ({ ...p, squatPrKg: e.target.value }))}
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            />
            <input
              type="number"
              step="0.5"
              placeholder="Bench PR (kg)"
              value={progForm.benchPrKg}
              onChange={(e) => setProgForm((p) => ({ ...p, benchPrKg: e.target.value }))}
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            />
          </div>
          <input
            type="text"
            placeholder="Session notes"
            value={progForm.notes}
            onChange={(e) => setProgForm((p) => ({ ...p, notes: e.target.value }))}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          />
          <button type="submit" className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white cursor-pointer">
            Save Entry
          </button>
        </form>
      </Modal>
    </div>
  );
}
