import { useEffect, useState } from 'react';
import { UserPlus, Link2, Phone, Mail, Clock, Trash2, Edit3 } from 'lucide-react';
import { api } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { useToast } from '../../context/ToastContext';

const EMPTY_TRAINER = {
  fullName: '',
  phone: '',
  email: '',
  specialization: '',
  experienceYears: 5,
  scheduleSummary: 'Mon–Sat • 6 AM – 2 PM',
  availabilityStatus: 'AVAILABLE',
};

export default function TrainersPage() {
  const { showToast } = useToast();
  const [trainers, setTrainers] = useState([]);
  const [members, setMembers] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [trainerModal, setTrainerModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_TRAINER);

  const [assignModal, setAssignModal] = useState(false);
  const [assignForm, setAssignForm] = useState({ memberId: '', trainerId: '', scheduleSlot: 'Mon/Wed/Fri 7:00 AM', notes: '' });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [tList, mList, aList] = await Promise.all([
        api.trainers.list(),
        api.members.list(),
        api.trainers.assignments(),
      ]);
      setTrainers(tList || []);
      setMembers(mList || []);
      setAssignments(aList || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_TRAINER);
    setTrainerModal(true);
  };

  const openEdit = (t) => {
    setEditing(t);
    setForm({
      fullName: t.fullName || '',
      phone: t.phone || '',
      email: t.email || '',
      specialization: t.specialization || '',
      experienceYears: t.experienceYears || 5,
      scheduleSummary: t.scheduleSummary || '',
      availabilityStatus: t.availabilityStatus || 'AVAILABLE',
    });
    setTrainerModal(true);
  };

  const handleSaveTrainer = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, experienceYears: Number(form.experienceYears) };
      if (editing) {
        await api.trainers.update(editing.id, payload);
        showToast('Trainer updated!', 'success');
      } else {
        await api.trainers.create(payload);
        showToast('New trainer added!', 'success');
      }
      setTrainerModal(false);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.trainers.remove(id);
      showToast('Trainer removed.', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.trainers.assign({
        memberId: Number(assignForm.memberId),
        trainerId: Number(assignForm.trainerId),
        scheduleSlot: assignForm.scheduleSlot,
        notes: assignForm.notes,
      });
      showToast('Trainer assigned to member!', 'success');
      setAssignModal(false);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const openAssignModal = () => {
    setAssignForm({
      memberId: members[0] ? String(members[0].id) : '',
      trainerId: trainers[0] ? String(trainers[0].id) : '',
      scheduleSlot: 'Mon/Wed/Fri • 7:00 AM',
      notes: '',
    });
    setAssignModal(true);
  };

  if (loading) return <LoadingSpinner label="Loading coaching roster..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Trainer Management</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Manage trainer profiles, specializations, weekly availability, and member assignments.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={openAssignModal}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-bold dark:border-zinc-800 dark:bg-zinc-900 hover:border-orange-500 cursor-pointer"
          >
            <Link2 className="h-4 w-4 text-orange-500" /> Assign to Member
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600 cursor-pointer"
          >
            <UserPlus className="h-4 w-4" /> Add Trainer
          </button>
        </div>
      </div>

      {/* Trainer Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {trainers.map((t) => (
          <div
            key={t.id}
            className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-orange-500 text-white font-extrabold grid place-items-center">
                  {(t.fullName || 'TR').slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-bold text-base">{t.fullName}</h3>
                  <p className="text-xs font-semibold text-orange-500">{t.specialization}</p>
                </div>
              </div>
              <StatusBadge status={t.availabilityStatus} />
            </div>

            <div className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-400">
              <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-orange-500" /> {t.phone}</p>
              <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-orange-500" /> {t.email}</p>
              <p className="flex items-center gap-2"><Clock className="h-3.5 w-3.5 text-orange-500" /> {t.scheduleSummary}</p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800 text-xs">
              <span className="font-semibold text-zinc-500">{t.experienceYears}+ Years Exp.</span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(t)}
                  className="rounded-lg p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                  aria-label="Edit trainer"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(t.id)}
                  className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10 cursor-pointer"
                  aria-label="Delete trainer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Assignments Table */}
      <div className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/70 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <h2 className="text-base font-bold">Active Trainer–Member Assignments</h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
            <tr>
              <th className="px-5 py-3">Member</th>
              <th className="px-5 py-3">Assigned Trainer</th>
              <th className="px-5 py-3">Training Schedule</th>
              <th className="px-5 py-3">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {assignments.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-8 text-center text-zinc-500">
                  No trainer assignments created yet.
                </td>
              </tr>
            ) : (
              assignments.map((a) => (
                <tr key={a.id}>
                  <td className="px-5 py-3 font-bold">{a.memberName}</td>
                  <td className="px-5 py-3 text-orange-500 font-semibold">{a.trainerName}</td>
                  <td className="px-5 py-3">{a.scheduleSlot}</td>
                  <td className="px-5 py-3 text-zinc-500">{a.notes || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Trainer Modal */}
      <Modal
        isOpen={trainerModal}
        onClose={() => setTrainerModal(false)}
        title={editing ? 'Edit Trainer Profile' : 'Add Personal Trainer'}
      >
        <form onSubmit={handleSaveTrainer} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Phone *</label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Specialization *</label>
              <input
                type="text"
                required
                value={form.specialization}
                onChange={(e) => setForm((p) => ({ ...p, specialization: e.target.value }))}
                placeholder="Strength & Hypertrophy, Boxing, Mobility..."
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Experience (Yrs)</label>
              <input
                type="number"
                min={0}
                value={form.experienceYears}
                onChange={(e) => setForm((p) => ({ ...p, experienceYears: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Availability</label>
              <select
                value={form.availabilityStatus}
                onChange={(e) => setForm((p) => ({ ...p, availabilityStatus: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              >
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="BUSY">BUSY</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Schedule Summary</label>
              <input
                type="text"
                value={form.scheduleSummary}
                onChange={(e) => setForm((p) => ({ ...p, scheduleSummary: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
          </div>
          <button type="submit" className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white cursor-pointer">
            Save Trainer
          </button>
        </form>
      </Modal>

      {/* Assign Modal */}
      <Modal isOpen={assignModal} onClose={() => setAssignModal(false)} title="Assign Trainer to Member">
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Member *</label>
            <select
              required
              value={assignForm.memberId}
              onChange={(e) => setAssignForm((p) => ({ ...p, memberId: e.target.value }))}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.fullName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Trainer *</label>
            <select
              required
              value={assignForm.trainerId}
              onChange={(e) => setAssignForm((p) => ({ ...p, trainerId: e.target.value }))}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            >
              {trainers.map((t) => (
                <option key={t.id} value={t.id}>{t.fullName} ({t.specialization})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Training Schedule</label>
            <input
              type="text"
              value={assignForm.scheduleSlot}
              onChange={(e) => setAssignForm((p) => ({ ...p, scheduleSlot: e.target.value }))}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Coaching Notes</label>
            <input
              type="text"
              value={assignForm.notes}
              onChange={(e) => setAssignForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="e.g., Focus on squat depth & fat loss"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            />
          </div>
          <button type="submit" className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white cursor-pointer">
            Confirm Assignment
          </button>
        </form>
      </Modal>
    </div>
  );
}
