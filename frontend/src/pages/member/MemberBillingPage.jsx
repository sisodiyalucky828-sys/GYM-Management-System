import { useEffect, useState } from 'react';
import { CreditCard, Receipt, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import ReceiptModal from '../../components/common/ReceiptModal';
import PaymentGatewayModal from '../../components/common/PaymentGatewayModal';
import { useToast } from '../../context/ToastContext';

export default function MemberBillingPage() {
  const { showToast } = useToast();
  const [dashboard, setDashboard] = useState(null);
  const [payments, setPayments] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [receipt, setReceipt] = useState(null);
  const [gatewaySession, setGatewaySession] = useState(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [dash, payList, pList] = await Promise.all([
        api.memberPortal.dashboard(),
        api.memberPortal.payments(),
        api.plans.list(),
      ]);
      setDashboard(dash);
      setPayments(payList || []);
      setPlans(pList || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handlePayOnline = async (plan) => {
    try {
      const order = await api.payments.initiateOnlineOrder({
        memberId: dashboard.member.id,
        planId: plan.id,
        amount: plan.price,
        purpose: 'MEMBERSHIP_RENEWAL',
      });
      setGatewaySession(order);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading membership & payment history..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Membership &amp; Billing</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Inspect your membership expiry date, renew securely online, and download verified receipts.
        </p>
      </div>

      {/* Current Plan */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-orange-500">Current Membership</p>
          <h2 className="text-2xl font-extrabold mt-1">{dashboard?.membership?.planName || 'No Active Plan'}</h2>
          <p className="text-sm text-zinc-500 mt-1">
            Valid: {dashboard?.membership?.startDate || '—'} to {dashboard?.membership?.endDate || '—'}
          </p>
        </div>
        <div className="text-left sm:text-right space-y-1.5">
          <StatusBadge status={dashboard?.membership?.status || 'EXPIRED'} />
          <p className="text-xs text-zinc-500">
            {dashboard?.daysRemaining >= 0
              ? `${dashboard.daysRemaining} day(s) remaining`
              : 'Membership expired — renew below'}
          </p>
        </div>
      </div>

      {/* Online Renewal Options */}
      <div>
        <h2 className="text-base font-bold mb-3 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-orange-500" /> Renew Online (Gateway Verified)
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70 flex flex-col justify-between"
            >
              <div>
                <p className="font-bold text-sm">{p.name}</p>
                <p className="text-2xl font-extrabold text-orange-500 my-2">
                  ₹{Number(p.price).toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-zinc-500 mb-4">{p.description}</p>
              </div>
              <button
                type="button"
                onClick={() => handlePayOnline(p)}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-500 py-2 text-xs font-bold text-white hover:bg-orange-600 cursor-pointer"
              >
                <CreditCard className="h-3.5 w-3.5" /> Pay &amp; Activate
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Payment History */}
      <div className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/70 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <h2 className="text-base font-bold">My Payment History</h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
            <tr>
              <th className="px-5 py-3.5">Receipt #</th>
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
                <td colSpan={6} className="px-5 py-10 text-center text-zinc-500">
                  No payment history found.
                </td>
              </tr>
            ) : (
              payments.map((pay) => (
                <tr key={pay.id}>
                  <td className="px-5 py-3.5 font-mono text-xs">{pay.receiptNumber}</td>
                  <td className="px-5 py-3.5 font-semibold">{pay.planName || 'Membership'}</td>
                  <td className="px-5 py-3.5">{pay.paymentMethod}</td>
                  <td className="px-5 py-3.5 font-bold">₹{Number(pay.amount).toLocaleString('en-IN')}</td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={pay.paymentStatus} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const rec = await api.payments.receipt(pay.id);
                          setReceipt(rec);
                        } catch (err) {
                          showToast(err.message, 'error');
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-700 px-3 py-1.5 text-xs font-semibold hover:border-orange-500 cursor-pointer"
                    >
                      <Receipt className="h-3.5 w-3.5 text-orange-500" /> View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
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
