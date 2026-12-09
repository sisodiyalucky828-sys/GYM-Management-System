import { useEffect, useState } from 'react';
import { Plus, Receipt, ShieldCheck, IndianRupee } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { api } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ReceiptModal from '../../components/common/ReceiptModal';
import PaymentGatewayModal from '../../components/common/PaymentGatewayModal';
import { useToast } from '../../context/ToastContext';

export default function PaymentsPage() {
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({ monthlyTotal: 0, yearlyTotal: 0, chart: [] });
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  const [payModal, setPayModal] = useState(false);
  const [payForm, setPayForm] = useState({
    memberId: '',
    planId: '',
    amount: '',
    paymentMethod: 'CASH',
    paymentStatus: 'PAID',
    transactionRef: '',
  });
  const [receipt, setReceipt] = useState(null);
  const [gatewaySession, setGatewaySession] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [list, rev, mList, pList] = await Promise.all([
        api.payments.list(statusFilter),
        api.payments.revenueSummary(),
        api.members.list(),
        api.plans.list(),
      ]);
      setPayments(list || []);
      setSummary(rev || { monthlyTotal: 0, yearlyTotal: 0, chart: [] });
      setMembers(mList || []);
      setPlans(pList || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const openRecordModal = () => {
    const firstPlan = plans[0];
    setPayForm({
      memberId: members[0] ? String(members[0].id) : '',
      planId: firstPlan ? String(firstPlan.id) : '',
      amount: firstPlan ? String(firstPlan.price) : '',
      paymentMethod: 'CASH',
      paymentStatus: 'PAID',
      transactionRef: '',
    });
    setPayModal(true);
  };

  const handlePlanChange = (pid) => {
    const chosen = plans.find((p) => String(p.id) === String(pid));
    setPayForm((prev) => ({
      ...prev,
      planId: pid,
      amount: chosen ? String(chosen.price) : prev.amount,
    }));
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    try {
      if (payForm.paymentMethod === 'ONLINE') {
        const order = await api.payments.initiateOnlineOrder({
          memberId: Number(payForm.memberId),
          planId: payForm.planId ? Number(payForm.planId) : null,
          amount: Number(payForm.amount),
          purpose: 'PAYMENT_COLLECTION',
        });
        setPayModal(false);
        setGatewaySession(order);
        return;
      }

      await api.payments.recordOffline({
        memberId: Number(payForm.memberId),
        planId: payForm.planId ? Number(payForm.planId) : null,
        amount: Number(payForm.amount),
        paymentMethod: payForm.paymentMethod,
        paymentStatus: payForm.paymentStatus,
        transactionRef: payForm.transactionRef,
      });
      showToast('Payment record saved!', 'success');
      setPayModal(false);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleOpenReceipt = async (id) => {
    try {
      const rec = await api.payments.receipt(id);
      setReceipt(rec);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Payment Management</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Record Cash/UPI payments, run HMAC-verified online checkouts, and issue digital receipts.
          </p>
        </div>
        <button
          type="button"
          onClick={openRecordModal}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-600 cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Record Payment
        </button>
      </div>

      {/* Revenue Summary + Chart */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase text-zinc-500">This Month Revenue</p>
              <IndianRupee className="h-4 w-4 text-orange-500" />
            </div>
            <p className="text-3xl font-extrabold text-emerald-500 mt-2">
              ₹{Number(summary.monthlyTotal || 0).toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase text-zinc-500">Year-to-Date Revenue</p>
              <ShieldCheck className="h-4 w-4 text-orange-500" />
            </div>
            <p className="text-3xl font-extrabold mt-2">
              ₹{Number(summary.yearlyTotal || 0).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        <div className="lg:col-span-8 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
          <h2 className="text-base font-bold mb-3">Monthly Revenue Breakdown</h2>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.chart || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(161,161,170,0.18)" />
                <XAxis dataKey="label" stroke="#71717a" fontSize={12} />
                <YAxis stroke="#71717a" fontSize={12} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#f97316" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Status Filter */}
      <div className="inline-flex rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900">
        {['ALL', 'PAID', 'PENDING', 'PENDING_VERIFICATION', 'FAILED'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
              statusFilter === st ? 'bg-orange-500 text-white' : 'text-zinc-500'
            }`}
          >
            {st.replaceAll('_', ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading payment ledger..." />
      ) : (
        <div className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/70 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
                <tr>
                  <th className="px-5 py-3.5">Receipt #</th>
                  <th className="px-5 py-3.5">Member</th>
                  <th className="px-5 py-3.5">Plan</th>
                  <th className="px-5 py-3.5">Method</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-zinc-500">
                      No payment records match this filter.
                    </td>
                  </tr>
                ) : (
                  payments.map((pay) => (
                    <tr key={pay.id}>
                      <td className="px-5 py-3.5 font-mono text-xs">{pay.receiptNumber}</td>
                      <td className="px-5 py-3.5 font-bold">{pay.memberName}</td>
                      <td className="px-5 py-3.5">{pay.planName || 'Membership'}</td>
                      <td className="px-5 py-3.5">{pay.paymentMethod}</td>
                      <td className="px-5 py-3.5 font-bold">₹{Number(pay.amount).toLocaleString('en-IN')}</td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={pay.paymentStatus} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenReceipt(pay.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-700 px-3 py-1.5 text-xs font-semibold hover:border-orange-500 cursor-pointer"
                        >
                          <Receipt className="h-3.5 w-3.5 text-orange-500" /> View Receipt
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      <Modal
        isOpen={payModal}
        onClose={() => setPayModal(false)}
        title="Record Membership Payment"
        subtitle="Online payments require HMAC gateway signature verification before marking PAID."
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Member *</label>
            <select
              required
              value={payForm.memberId}
              onChange={(e) => setPayForm((p) => ({ ...p, memberId: e.target.value }))}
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
            <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Membership Plan</label>
            <select
              value={payForm.planId}
              onChange={(e) => handlePlanChange(e.target.value)}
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
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Amount (₹) *</label>
              <input
                type="number"
                required
                min={1}
                value={payForm.amount}
                onChange={(e) => setPayForm((p) => ({ ...p, amount: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Method</label>
              <select
                value={payForm.paymentMethod}
                onChange={(e) => setPayForm((p) => ({ ...p, paymentMethod: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              >
                <option value="CASH">Cash</option>
                <option value="UPI">UPI</option>
                <option value="ONLINE">Online Gateway (Verified)</option>
              </select>
            </div>
          </div>
          {payForm.paymentMethod !== 'ONLINE' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Status</label>
                <select
                  value={payForm.paymentStatus}
                  onChange={(e) => setPayForm((p) => ({ ...p, paymentStatus: e.target.value }))}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <option value="PAID">PAID</option>
                  <option value="PENDING">PENDING</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">UPI / Cash Ref</label>
                <input
                  type="text"
                  value={payForm.transactionRef}
                  onChange={(e) => setPayForm((p) => ({ ...p, transactionRef: e.target.value }))}
                  placeholder="UTR / Receipt Ref"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                />
              </div>
            </div>
          )}
          <button type="submit" className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white cursor-pointer">
            {payForm.paymentMethod === 'ONLINE' ? 'Initiate Online Payment Order' : 'Save Payment Record'}
          </button>
        </form>
      </Modal>

      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
      <PaymentGatewayModal
        orderSession={gatewaySession}
        onClose={() => setGatewaySession(null)}
        onVerified={() => {
          setGatewaySession(null);
          loadData();
        }}
      />
    </div>
  );
}
