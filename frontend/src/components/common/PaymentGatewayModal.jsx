import { useState } from 'react';
import { ShieldCheck, Lock, AlertTriangle, CheckCircle2, CreditCard, Loader2 } from 'lucide-react';
import Modal from './Modal';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function PaymentGatewayModal({ orderSession, onClose, onVerified }) {
  const { showToast } = useToast();
  const [cardLast4, setCardLast4] = useState('4242');
  const [submitting, setSubmitting] = useState(false);

  if (!orderSession) return null;

  const handleConfirmGateway = async (simulateFailure = false) => {
    setSubmitting(true);
    try {
      const payload = simulateFailure
        ? {
            paymentId: orderSession.paymentId,
            gatewayOrderId: orderSession.gatewayOrderId,
            gatewayPaymentId: `pay_fail_${Date.now()}`,
            gatewaySignature: 'INVALID_SIGNATURE_TAMPERED',
          }
        : {
            paymentId: orderSession.paymentId,
            gatewayOrderId: orderSession.gatewayOrderId,
            gatewayPaymentId: orderSession.sandboxPaymentId || `pay_fz_${Date.now()}`,
            gatewaySignature: orderSession.sandboxExpectedSignature,
            cardLast4,
          };

      const verified = await api.payments.verifyOnlineOrder(payload);
      showToast('Online payment verified via gateway HMAC signature!', 'success', 'Payment Verified');
      onVerified(verified);
    } catch (err) {
      showToast(err.message || 'Gateway signature verification rejected this payment.', 'error', 'Verification Failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={!!orderSession}
      onClose={onClose}
      title="FITZONE Secure Payment Gateway"
      subtitle="Online payments remain PENDING_VERIFICATION until HMAC signature verification succeeds"
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-orange-500/30 bg-orange-500/10 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-500">Order Total</p>
            <p className="text-2xl font-extrabold text-zinc-900 dark:text-white">
              ₹{Number(orderSession.amount || 0).toLocaleString('en-IN')}
            </p>
          </div>
          <div className="text-right text-xs text-zinc-600 dark:text-zinc-300">
            <p className="font-semibold">Gateway Order ID</p>
            <p className="font-mono">{orderSession.gatewayOrderId}</p>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3 bg-zinc-50 dark:bg-zinc-950">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-700 dark:text-zinc-300">
              <CreditCard className="h-4 w-4 text-orange-500" /> {orderSession.gatewayMode || 'SIGNED_SANDBOX_GATEWAY'}
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-500 font-semibold">
              <Lock className="h-3.5 w-3.5" /> TLS + HMAC-SHA256
            </span>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Test Card / UPI Instrument Reference
            </label>
            <input
              type="text"
              maxLength={4}
              value={cardLast4}
              onChange={(e) => setCardLast4(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              placeholder="4242"
            />
          </div>

          <p className="text-xs text-zinc-500 dark:text-zinc-400 flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-orange-500 shrink-0 mt-0.5" />
            <span>
              Backend will compute HMAC-SHA256(orderId + &quot;|&quot; + paymentId) and reject tampered or unverified callbacks.
            </span>
          </p>
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleConfirmGateway(false)}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            Authorize & Verify Payment
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleConfirmGateway(true)}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/20 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Test Invalid Signature (Verify Rejection)
          </button>
        </div>
      </div>
    </Modal>
  );
}
