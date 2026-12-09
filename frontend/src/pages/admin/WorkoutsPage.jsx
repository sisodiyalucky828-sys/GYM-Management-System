import { useEffect, useState } from 'react';
import { Dumbbell, Plus, TrendingUp, UserCheck } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { api } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import { useToast } from '../../context/ToastContext';

export default function WorkoutsPage() {
  const { showToast } = useToast();
  const [plans, setPlans] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [members, setMembers] = useState([]);
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [progressLogs, setProgressLogs] = useState([]);
  const [catFilter, setCatFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const [planModal, setPlanModal] = useState(false);
  const [planForm, setPlanForm] = useState({
    title: '',
    goal: 'Strength & Hypertrophy',
    difficulty: 'INTERMEDIATE',
    weeklySchedule: 'Mon: Push | Tue: Pull | Thu: Legs | Sat: Conditioning',
  });

  const [exerciseModal, setExerciseModal] = useState(false);
  const [exForm, setExForm] = useState({ name: '', category: 'Chest', setsReps: '4 x 8-10', equipment: 'Barbell' });

  const [assignModal, setAssignModal] = useState(false);
  const [assignForm, setAssignForm] = useState({ memberId: '', workoutPlanId: '' });

  const [progressModal, setProgressModal] = useState(false);
  const [progForm, setProgForm] = useState({ weightKg: '', bodyFatPct: '', squatPrKg: '', benchPrKg: '', notes: '' });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [pList, exList, mList] = await Promise.all([
        api.workouts.plans(),
        api.workouts.exercises(),
        api.members.list(),
      ]);
      setPlans(pList || []);
      setExercises(exList || []);
      setMembers(mList || []);
      const firstId = selectedMemberId || (mList?.[0] ? String(mList[0].id) : '');
      if (firstId) {
        setSelectedMemberId(firstId);
        const logs = await api.workouts.memberProgress(firstId);
        setProgressLogs(logs || []);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleMemberProgressSelect = async (id) => {
    setSelectedMemberId(id);
    try {
      const logs = await api.workouts.memberProgress(id);
      setProgressLogs(logs || []);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const categories = ['ALL', ...new Set(exercises.map((e) => e.category))];
  const filteredExercises = catFilter === 'ALL' ? exercises : exercises.filter((e) => e.category === catFilter);

  const handleCreatePlan = async (e) => {
    e.preventDefault();
    try {
      await api.workouts.createPlan(planForm);
      showToast('Workout plan created!', 'success');
      setPlanModal(false);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateExercise = async (e) => {
    e.preventDefault();
    try {
      await api.workouts.createExercise(exForm);
      showToast('Exercise added to library!', 'success');
      setExerciseModal(false);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAssignPlan = async (e) => {
    e.preventDefault();
    try {
      await api.workouts.assignPlanToMember({
        memberId: Number(assignForm.memberId),
        workoutPlanId: Number(assignForm.workoutPlanId),
      });
      showToast('Workout plan assigned to member!', 'success');
      setAssignModal(false);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleLogProgress = async (e) => {
    e.preventDefault();
    try {
      await api.workouts.logProgress({
        memberId: Number(selectedMemberId),
        weightKg: Number(progForm.weightKg),
        bodyFatPct: progForm.bodyFatPct ? Number(progForm.bodyFatPct) : null,
        squatPrKg: progForm.squatPrKg ? Number(progForm.squatPrKg) : null,
        benchPrKg: progForm.benchPrKg ? Number(progForm.benchPrKg) : null,
        notes: progForm.notes,
      });
      showToast('Progress snapshot saved!', 'success');
      setProgressModal(false);
      handleMemberProgressSelect(selectedMemberId);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading workout & fitness plans..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Workouts &amp; Fitness Tracking</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Build weekly workout plans, manage exercise categories, assign plans, and track body progress.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setAssignForm({
                memberId: members[0] ? String(members[0].id) : '',
                workoutPlanId: plans[0] ? String(plans[0].id) : '',
              });
              setAssignModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-bold dark:border-zinc-800 dark:bg-zinc-900 cursor-pointer"
          >
            <UserCheck className="h-4 w-4 text-orange-500" /> Assign Plan
          </button>
          <button
            type="button"
            onClick={() => setExerciseModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-bold dark:border-zinc-800 dark:bg-zinc-900 cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add Exercise
          </button>
          <button
            type="button"
            onClick={() => setPlanModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600 cursor-pointer"
          >
            <Plus className="h-4 w-4" /> New Workout Plan
          </button>
        </div>
      </div>

      {/* Workout Plans */}
      <div className="grid md:grid-cols-3 gap-4">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-orange-500/15 px-2.5 py-0.5 text-[11px] font-bold text-orange-500">
                {plan.difficulty}
              </span>
              <Dumbbell className="h-4 w-4 text-zinc-400" />
            </div>
            <h3 className="font-bold text-base">{plan.title}</h3>
            <p className="text-xs font-semibold text-zinc-500">Goal: {plan.goal}</p>
            <p className="text-xs text-zinc-600 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-950 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800">
              {plan.weeklySchedule}
            </p>
          </div>
        ))}
      </div>

      {/* Exercise Categories */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold">Exercise Library by Category</h2>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  catFilter === cat
                    ? 'bg-orange-500 text-white'
                    : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {filteredExercises.map((ex) => (
            <div
              key={ex.id}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 bg-zinc-50 dark:bg-zinc-950"
            >
              <span className="text-[11px] font-bold uppercase text-orange-500">{ex.category}</span>
              <p className="font-bold text-sm mt-0.5">{ex.name}</p>
              <p className="text-xs text-zinc-500 mt-1">
                {ex.setsReps} • {ex.equipment}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Member Progress Tracking */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-orange-500" /> Member Fitness Progress Tracking
            </h2>
            <p className="text-xs text-zinc-500">Track bodyweight, body fat %, and strength PR progression</p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={selectedMemberId}
              onChange={(e) => handleMemberProgressSelect(e.target.value)}
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold dark:border-zinc-800 dark:bg-zinc-950"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.fullName}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setProgressModal(true)}
              className="rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
            >
              + Log Progress
            </button>
          </div>
        </div>

        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={progressLogs}>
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

      {/* Modals */}
      <Modal isOpen={planModal} onClose={() => setPlanModal(false)} title="Create Workout Plan">
        <form onSubmit={handleCreatePlan} className="space-y-3.5">
          <input
            type="text"
            required
            placeholder="Plan Title (e.g., Lean Hypertrophy 4-Day)"
            value={planForm.title}
            onChange={(e) => setPlanForm((p) => ({ ...p, title: e.target.value }))}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          />
          <input
            type="text"
            required
            placeholder="Goal"
            value={planForm.goal}
            onChange={(e) => setPlanForm((p) => ({ ...p, goal: e.target.value }))}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          />
          <select
            value={planForm.difficulty}
            onChange={(e) => setPlanForm((p) => ({ ...p, difficulty: e.target.value }))}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          >
            <option value="BEGINNER">BEGINNER</option>
            <option value="INTERMEDIATE">INTERMEDIATE</option>
            <option value="ADVANCED">ADVANCED</option>
          </select>
          <textarea
            rows="3"
            required
            value={planForm.weeklySchedule}
            onChange={(e) => setPlanForm((p) => ({ ...p, weeklySchedule: e.target.value }))}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          />
          <button type="submit" className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white cursor-pointer">
            Save Plan
          </button>
        </form>
      </Modal>

      <Modal isOpen={exerciseModal} onClose={() => setExerciseModal(false)} title="Add Exercise">
        <form onSubmit={handleCreateExercise} className="space-y-3.5">
          <input
            type="text"
            required
            placeholder="Exercise Name"
            value={exForm.name}
            onChange={(e) => setExForm((p) => ({ ...p, name: e.target.value }))}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          />
          <select
            value={exForm.category}
            onChange={(e) => setExForm((p) => ({ ...p, category: e.target.value }))}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          >
            {['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Cardio', 'Core'].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Sets & Reps (e.g., 4 x 8-12)"
            value={exForm.setsReps}
            onChange={(e) => setExForm((p) => ({ ...p, setsReps: e.target.value }))}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          />
          <input
            type="text"
            placeholder="Equipment"
            value={exForm.equipment}
            onChange={(e) => setExForm((p) => ({ ...p, equipment: e.target.value }))}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          />
          <button type="submit" className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white cursor-pointer">
            Add Exercise
          </button>
        </form>
      </Modal>

      <Modal isOpen={assignModal} onClose={() => setAssignModal(false)} title="Assign Workout Plan to Member">
        <form onSubmit={handleAssignPlan} className="space-y-3.5">
          <select
            value={assignForm.memberId}
            onChange={(e) => setAssignForm((p) => ({ ...p, memberId: e.target.value }))}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          >
            {members.map((m) => <option key={m.id} value={m.id}>{m.fullName}</option>)}
          </select>
          <select
            value={assignForm.workoutPlanId}
            onChange={(e) => setAssignForm((p) => ({ ...p, workoutPlanId: e.target.value }))}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          >
            {plans.map((pl) => <option key={pl.id} value={pl.id}>{pl.title}</option>)}
          </select>
          <button type="submit" className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white cursor-pointer">
            Assign Plan
          </button>
        </form>
      </Modal>

      <Modal isOpen={progressModal} onClose={() => setProgressModal(false)} title="Log Member Fitness Progress">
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
            placeholder="Coach notes"
            value={progForm.notes}
            onChange={(e) => setProgForm((p) => ({ ...p, notes: e.target.value }))}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          />
          <button type="submit" className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white cursor-pointer">
            Save Snapshot
          </button>
        </form>
      </Modal>
    </div>
  );
}
