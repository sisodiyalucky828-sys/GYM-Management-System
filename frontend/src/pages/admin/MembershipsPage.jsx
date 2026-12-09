import { useEffect, useState } from 'react';
import { Plus, RefreshCw, Repeat, Award } from 'lucide-react';
import { api } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import PaymentGatewayModal from '../../components/common/PaymentGatewayModal';
import { useToast } from '../../context/ToastContext';

export default function MembershipsPage() {
  const { showToast } = useToast();
  const [filter, setFilter] = useState('ALL');
  const [plans, setPlans] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [planModal, setPlanModal] = useState(false);
  const [planForm, setPlanForm] = useState({ name: '', durationMonths: 1, price: '', description: '' });

  const [renewModal, setRenewModal] = useState(false);
  const [renewForm, setRenewForm] = useState({
    memberId: '',
    planId: '',
    startDate: new Date().toISOString().slice(0, 10),
    customEndDate: '',
    paymentMethod: 'CASH',
  });
  const [gatewaySession, setGatewaySession] = useState(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [pList, mShips, mList] = await Promise.all([
        api.plans.list(),
        api.memberships.list(filter),
        api.members.list(),
      ]);
      setPlans(pList || []);
      setMemberships(mShips || []);
      setMembers(mList || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [filter]);

  const handleRefreshStatuses = async () => {
    try {
      const res = await api.memberships.refreshStatuses();
      showToast(`Status sync complete. ${res.updatedCount || 0} memberships updated.`, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreatePlan = async (e) => {
    e.preventDefault();
    try {
      await api.plans.create({
        ...planForm,
        durationMonths: Number(planForm.durationMonths),
        price: Number(planForm.price),
      });
      showToast('Membership plan saved!', 'success');
      setPlanModal(false);
      setPlanForm({ name: '', durationMonths: 1, price: '', description: '' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const openRenewForMember = (memberId = '', planId = '') => {
    setRenewForm({
      memberId: memberId ? String(memberId) : members[0] ? String(members[0].id) : '',
      planId: planId ? String(planId) : plans[0] ? String(plans[0].id) : '',
      startDate: new Date().toISOString().slice(0, 10),
      customEndDate: '',
      paymentMethod: 'CASH',
    });
    setRenewModal(true);
  };

  const handleRenewSubmit = async (e) => {
    e.preventDefault();
    try {
      const chosenPlan = plans.find((p) => String(p.id) === String(renewForm.planId));
      if (renewForm.paymentMethod === 'ONLINE') {
        const order = await api.payments.initiateOnlineOrder({
          memberId: Number(renewForm.memberId),
          planId: Number(renewForm.planId),
          amount: chosenPlan?.price || 0,
          purpose: 'MEMBERSHIP_RENEWAL',
          startDate: renewForm.startDate,
          customEndDate: renewForm.customEndDate || null,
        });
        setRenewModal(false);
        setGatewaySession(order);
        return;
      }

      await api.memberships.activateOrRenew({
        memberId: Number(renewForm.memberId),
        planId: Number(renewForm.planId),
        startDate: renewForm.startDate,
        customEndDate: renewForm.customEndDate || null,
        paymentMethod: renewForm.paymentMethod,
      });
      showToast('Membership renewed & confirmation notification sent!', 'success');
      setRenewModal(false);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Membership Management</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Configure plans (1M, 3M, 6M, 12M, Custom), renew memberships, and monitor expiring accounts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleRefreshStatuses}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-bold dark:border-zinc-800 dark:bg-zinc-900 hover:border-orange-500 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Auto-Update Expiry Statuses
          </button>
          <button
            type="button"
            onClick={() => setPlanModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-bold dark:border-zinc-800 dark:bg-zinc-900 hover:border-orange-500 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> New Plan
          </button>
          <button
            type="button"
            onClick={() => openRenewForMember()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600 cursor-pointer"
          >
            <Repeat className="h-3.5 w-3.5" /> Activate / Renew
          </button>
        </div>
      </div>

      {/* Plans Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {plans.map((p) => (
          <div
            key={p.id}
            className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70"
          >
            <div className="flex items-center justify-between mb-1">
              <Award className="h-4 w-4 text-orange-500" />
              <span className="text-[11px] font-semibold text-zinc-500">
                {p.durationMonths > 0 ? `${p.durationMonths} Mo` : 'Custom'}
              </span>
            </div>
            <p className="font-bold text-sm">{p.name}</p>
            <p className="text-xl font-extrabold text-orange-500 mt-1">
              ₹{Number(p.price).toLocaleString('en-IN')}
            </p>
          </div>
        ))}
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900">
        {[
          { id: 'ALL', label: 'All Memberships' },
          { id: 'ACTIVE', label: 'Active' },
          { id: 'EXPIRING_SOON', label: 'Expiring Soon (≤7d)' },
          { id: 'EXPIRED', label: 'Expired Members' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
              filter === t.id ? 'bg-orange-500 text-white' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading memberships..." />
      ) : (
        <div className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/70 overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
              <tr>
                <th className="px-5 py-3.5">Member</th>
                <th className="px-5 py-3.5">Plan</th>
                <th className="px-5 py-3.5">Start Date</th>
                <th className="px-5 py-3.5">Expiry Date</th>
                <th className="px-5 py-3.5">Days Left</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {memberships.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-zinc-500">
                    No memberships in this category.
                  </td>
                </tr>
              ) : (
                memberships.map((ms) => (
                  <tr key={ms.id}>
                    <td className="px-5 py-3.5">
                      <p className="font-bold">{ms.memberName}</p>
                      <p className="text-xs text-zinc-500">{ms.memberPhone}</p>
                    </td>
                    <td className="px-5 py-3.5 font-semibold">{ms.planName}</td>
                    <td className="px-5 py-3.5">{ms.startDate}</td>
                    <td className="px-5 py-3.5">{ms.endDate}</td>
                    <td className="px-5 py-3.5 font-semibold">
                      {ms.daysRemaining >= 0 ? `${ms.daysRemaining} days` : `Expired ${Math.abs(ms.daysRemaining)}d ago`}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={ms.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openRenewForMember(ms.memberId, ms.planId)}
                        className="rounded-lg bg-orange-500/15 px-3 py-1.5 text-xs font-bold text-orange-600 dark:text-orange-400 hover:bg-orange-500 hover:text-white transition-colors cursor-pointer"
                      >
                        Renew
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Plan Modal */}
      <Modal isOpen={planModal} onClose={() => setPlanModal(false)} title="Create Membership Plan">
        <form onSubmit={handleCreatePlan} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Plan Name *</label>
            <input
              type="text"
              required
              value={planForm.name}
              onChange={(e) => setPlanForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g., 6 Months Transformation"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">
                Duration (Months, 0=Custom)
              </label>
              <input
                type="number"
                min={0}
                value={planForm.durationMonths}
                onChange={(e) => setPlanForm((p) => ({ ...p, durationMonths: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Price (₹) *</label>
              <input
                type="number"
                required
                min={1}
                value={planForm.price}
                onChange={(e) => setPlanForm((p) => ({ ...p, price: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Description</label>
            <textarea
              rows="2"
              value={planForm.description}
              onChange={(e) => setPlanForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            />
          </div>
          <button type="submit" className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white cursor-pointer">
            Save Plan
          </button>
        </form>
      </Modal>

      {/* Renew Modal */}
      <Modal isOpen={renewModal} onClose={() => setRenewModal(false)} title="Activate or Renew Membership">
        <form onSubmit={handleRenewSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Member *</label>
            <select
              required
              value={renewForm.memberId}
              onChange={(e) => setRenewForm((p) => ({ ...p, memberId: e.target.value }))}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.phone})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Membership Plan *</label>
            <select
              required
              value={renewForm.planId}
              onChange={(e) => setRenewForm((p) => ({ ...p, planId: e.target.value }))}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — ₹{p.price}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Start Date</label>
              <input
                type="date"
                value={renewForm.startDate}
                onChange={(e) => setRenewForm((p) => ({ ...p, startDate: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">
                Custom Expiry (optional)
              </label>
              <input
                type="date"
                value={renewForm.customEndDate}
                onChange={(e) => setRenewForm((p) => ({ ...p, customEndDate: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Payment Method</label>
            <select
              value={renewForm.paymentMethod}
              onChange={(e) => setRenewForm((p) => ({ ...p, paymentMethod: e.target.value }))}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            >
              <option value="CASH">Cash (Counter)</option>
              <option value="UPI">UPI (Counter Verified)</option>
              <option value="ONLINE">Online Gateway (Requires HMAC Verification)</option>
            </select>
          </div>
          <button type="submit" className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white cursor-pointer">
            {renewForm.paymentMethod === 'ONLINE' ? 'Proceed to Gateway Checkout' : 'Confirm Activation & Send Receipt'}
          </button>
        </form>
      </Modal>

      <PaymentGatewayModal
        orderSession={gatewaySession}
        onClose={() => setGatewaySession(null)}
        onVerified={() => {
          setGatewaySession(null);
          loadAll();
        }}
      />
    </div>
  );
}
