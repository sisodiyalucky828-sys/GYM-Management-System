import { useEffect, useState } from 'react';
import {
  Search,
  UserPlus,
  Edit3,
  Trash2,
  Eye,
  Upload,
  Phone,
  Mail,
  MapPin,
  ShieldAlert,
} from 'lucide-react';
import { api, resolveMediaUrl } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { useToast } from '../../context/ToastContext';

const INITIAL_FORM = {
  fullName: '',
  phone: '',
  email: '',
  address: '',
  joiningDate: new Date().toISOString().slice(0, 10),
  planId: '',
  membershipStartDate: new Date().toISOString().slice(0, 10),
  membershipExpiryDate: '',
  paymentStatus: 'PAID',
  paymentMethod: 'CASH',
  emergencyContact: '',
  password: '',
};

export default function MembersPage() {
  const { showToast } = useToast();
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [photoFile, setPhotoFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const [profileMember, setProfileMember] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [mList, pList] = await Promise.all([
        api.members.list({ search, status: statusFilter }),
        api.plans.list(),
      ]);
      setMembers(mList || []);
      setPlans(pList || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchAll, 200);
    return () => clearTimeout(timer);
  }, [search, statusFilter]);

  const openAddModal = () => {
    setEditingMember(null);
    const defaultPlan = plans[0];
    setForm({
      ...INITIAL_FORM,
      planId: defaultPlan ? String(defaultPlan.id) : '',
      membershipExpiryDate: defaultPlan ? calcExpiry(INITIAL_FORM.membershipStartDate, defaultPlan.durationMonths) : '',
    });
    setPhotoFile(null);
    setFormOpen(true);
  };

  const openEditModal = (m) => {
    setEditingMember(m);
    setForm({
      fullName: m.fullName || '',
      phone: m.phone || '',
      email: m.email || '',
      address: m.address || '',
      joiningDate: m.joiningDate || '',
      planId: m.currentPlanId ? String(m.currentPlanId) : '',
      membershipStartDate: m.membershipStartDate || '',
      membershipExpiryDate: m.membershipExpiryDate || '',
      paymentStatus: m.paymentStatus || 'PAID',
      paymentMethod: 'CASH',
      emergencyContact: m.emergencyContact || '',
      password: '',
    });
    setPhotoFile(null);
    setFormOpen(true);
  };

  const calcExpiry = (startStr, months) => {
    if (!startStr || !months || months <= 0) return '';
    const d = new Date(startStr);
    d.setMonth(d.getMonth() + Number(months));
    return d.toISOString().slice(0, 10);
  };

  const handlePlanOrDateChange = (field, val) => {
    setForm((prev) => {
      const updated = { ...prev, [field]: val };
      const chosenPlan = plans.find((p) => String(p.id) === String(updated.planId));
      if (chosenPlan && chosenPlan.durationMonths > 0 && updated.membershipStartDate) {
        updated.membershipExpiryDate = calcExpiry(updated.membershipStartDate, chosenPlan.durationMonths);
      }
      return updated;
    });
  };

  const handleSaveMember = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let saved;
      const payload = {
        ...form,
        planId: form.planId ? Number(form.planId) : null,
      };
      if (editingMember) {
        saved = await api.members.update(editingMember.id, payload);
        showToast('Member profile updated successfully.', 'success');
      } else {
        saved = await api.members.create(payload);
        showToast('New member added & membership activated!', 'success');
      }
      if (photoFile && saved?.id) {
        await api.members.uploadPhoto(saved.id, photoFile);
      }
      setFormOpen(false);
      fetchAll();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenProfile = async (id) => {
    try {
      const detail = await api.members.getById(id);
      setProfileMember(detail);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.members.remove(deleteTarget.id);
      showToast(`${deleteTarget.fullName} removed.`, 'success');
      setDeleteTarget(null);
      fetchAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Member Management</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Add, search, update, and inspect complete member profiles &amp; membership history.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-orange-500/20 hover:bg-orange-600 transition-colors cursor-pointer"
        >
          <UserPlus className="h-4 w-4" /> Add New Member
        </button>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-zinc-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search members by name or phone number..."
            className="w-full rounded-xl border border-zinc-200 bg-white pl-10 pr-4 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-900 focus:border-orange-500 outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium dark:border-zinc-800 dark:bg-zinc-900 outline-none"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="EXPIRING_SOON">Expiring Soon</option>
          <option value="EXPIRED">Expired</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner label="Loading member directory..." />
      ) : (
        <div className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/70 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
                <tr>
                  <th className="px-5 py-3.5">Member</th>
                  <th className="px-5 py-3.5">Contact</th>
                  <th className="px-5 py-3.5">Membership Plan</th>
                  <th className="px-5 py-3.5">Start / Expiry</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Payment</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {members.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-zinc-500">
                      No members matched your search.
                    </td>
                  </tr>
                ) : (
                  members.map((m) => (
                    <tr key={m.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {m.photoUrl ? (
                            <img
                              src={resolveMediaUrl(m.photoUrl)}
                              alt={m.fullName}
                              className="h-10 w-10 rounded-xl object-cover border border-zinc-200 dark:border-zinc-700"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-xl bg-orange-500/15 text-orange-500 font-bold grid place-items-center shrink-0">
                              {(m.fullName || 'M').slice(0, 1).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-zinc-900 dark:text-white">{m.fullName}</p>
                            <p className="text-xs text-zinc-500">Joined {m.joiningDate}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium">{m.phone}</p>
                        <p className="text-xs text-zinc-500">{m.email}</p>
                      </td>
                      <td className="px-5 py-3.5 font-semibold">{m.currentPlanName || 'Unassigned'}</td>
                      <td className="px-5 py-3.5 text-xs">
                        <p>{m.membershipStartDate || '—'}</p>
                        <p className="text-zinc-500">to {m.membershipExpiryDate || '—'}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={m.membershipStatus || 'EXPIRED'} />
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={m.paymentStatus || 'PENDING'} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenProfile(m.id)}
                            title="View Complete Profile"
                            className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-orange-500 dark:hover:bg-zinc-800 cursor-pointer"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(m)}
                            title="Edit Member"
                            className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-white cursor-pointer"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(m)}
                            title="Delete Member"
                            className="rounded-lg p-2 text-zinc-500 hover:bg-red-500/10 hover:text-red-500 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingMember ? `Edit ${editingMember.fullName}` : 'Add New Gym Member'}
        subtitle="Stores member credentials, membership timeline, and emergency contact in MySQL."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveMember} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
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
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Phone Number *</label>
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
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Emergency Contact *</label>
              <input
                type="text"
                required
                value={form.emergencyContact}
                onChange={(e) => setForm((p) => ({ ...p, emergencyContact: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Joining Date</label>
              <input
                type="date"
                value={form.joiningDate}
                onChange={(e) => setForm((p) => ({ ...p, joiningDate: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Membership Plan</label>
              <select
                value={form.planId}
                onChange={(e) => handlePlanOrDateChange('planId', e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              >
                <option value="">Select Plan</option>
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — ₹{p.price}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Membership Start Date</label>
              <input
                type="date"
                value={form.membershipStartDate}
                onChange={(e) => handlePlanOrDateChange('membershipStartDate', e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Membership Expiry Date</label>
              <input
                type="date"
                value={form.membershipExpiryDate}
                onChange={(e) => setForm((p) => ({ ...p, membershipExpiryDate: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Payment Status</label>
              <select
                value={form.paymentStatus}
                onChange={(e) => setForm((p) => ({ ...p, paymentStatus: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              >
                <option value="PAID">PAID</option>
                <option value="PENDING">PENDING</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Profile Photo</label>
              <label className="flex items-center gap-2 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 px-3 py-2 text-xs font-medium cursor-pointer hover:border-orange-500">
                <Upload className="h-4 w-4 text-orange-500" />
                <span className="truncate">{photoFile ? photoFile.name : 'Upload photo (JPG/PNG)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
            {!editingMember && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">
                  Member Portal Login Password (optional — defaults to Member@123)
                </label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder="Min 6 characters"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-zinc-200 dark:border-zinc-700 px-4 py-2 text-sm font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-orange-500 px-5 py-2 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : editingMember ? 'Update Member' : 'Save Member'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Complete Profile Modal */}
      <Modal
        isOpen={!!profileMember}
        onClose={() => setProfileMember(null)}
        title="Complete Member Profile"
        subtitle={profileMember ? `Member ID #FZ-${profileMember.id}` : ''}
        maxWidth="max-w-2xl"
      >
        {profileMember && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-4">
              {profileMember.photoUrl ? (
                <img
                  src={resolveMediaUrl(profileMember.photoUrl)}
                  alt={profileMember.fullName}
                  className="h-16 w-16 rounded-2xl object-cover"
                />
              ) : (
                <div className="h-16 w-16 rounded-2xl bg-orange-500 text-white text-2xl font-extrabold grid place-items-center">
                  {profileMember.fullName?.slice(0, 1)}
                </div>
              )}
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-xl font-bold">{profileMember.fullName}</h4>
                  <StatusBadge status={profileMember.membershipStatus} />
                </div>
                <div className="flex flex-wrap gap-4 text-xs text-zinc-500 mt-1">
                  <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {profileMember.phone}</span>
                  <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> {profileMember.email}</span>
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {profileMember.address || 'N/A'}</span>
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 text-sm">
              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3 border border-zinc-200 dark:border-zinc-800">
                <p className="text-xs text-zinc-500">Joining Date</p>
                <p className="font-semibold mt-0.5">{profileMember.joiningDate}</p>
              </div>
              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3 border border-zinc-200 dark:border-zinc-800">
                <p className="text-xs text-zinc-500">Emergency Contact</p>
                <p className="font-semibold mt-0.5">{profileMember.emergencyContact || 'Not listed'}</p>
              </div>
              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3 border border-zinc-200 dark:border-zinc-800">
                <p className="text-xs text-zinc-500">Assigned Trainer</p>
                <p className="font-semibold mt-0.5">{profileMember.assignedTrainerName || 'Unassigned'}</p>
              </div>
            </div>

            <div>
              <h5 className="text-sm font-bold mb-2">Membership History</h5>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {(profileMember.membershipHistory || []).length === 0 ? (
                  <p className="text-xs text-zinc-500">No membership records found.</p>
                ) : (
                  profileMember.membershipHistory.map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between rounded-xl border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-bold">{h.planName}</p>
                        <p className="text-zinc-500">
                          {h.startDate} → {h.endDate}
                        </p>
                      </div>
                      <StatusBadge status={h.status} />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Confirm Member Deletion"
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-zinc-600 dark:text-zinc-300 flex items-start gap-2.5">
            <ShieldAlert className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
            <span>
              Are you sure you want to delete <strong>{deleteTarget?.fullName}</strong>? Associated
              membership records will be removed.
            </span>
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="rounded-xl border border-zinc-200 dark:border-zinc-700 px-4 py-2 text-sm font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 cursor-pointer"
            >
              Delete Member
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
