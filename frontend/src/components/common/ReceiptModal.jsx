import { Printer, CheckCircle2, ShieldCheck } from 'lucide-react';
import Modal from './Modal';
import BrandLogo from './BrandLogo';

export default function ReceiptModal({ receipt, onClose }) {
  if (!receipt) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      isOpen={!!receipt}
      onClose={onClose}
      title="Official Payment Receipt"
      subtitle={`Receipt #${receipt.receiptNumber}`}
      maxWidth="max-w-md"
    >
      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-5 dark:border-zinc-800 dark:bg-zinc-950 space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <BrandLogo size="sm" subtitle="Gym Management System" />
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-500">
            <CheckCircle2 className="h-3.5 w-3.5" /> {receipt.paymentStatus}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs text-zinc-500">Member Name</p>
            <p className="font-semibold text-zinc-900 dark:text-white">{receipt.memberName}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">Phone</p>
            <p className="font-medium text-zinc-800 dark:text-zinc-200">{receipt.memberPhone}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">Membership Plan</p>
            <p className="font-semibold text-zinc-900 dark:text-white">{receipt.planName}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">Payment Method</p>
            <p className="font-medium text-zinc-800 dark:text-zinc-200">{receipt.paymentMethod}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">Payment Date</p>
            <p className="font-medium text-zinc-800 dark:text-zinc-200">
              {receipt.paidAt ? new Date(receipt.paidAt).toLocaleString() : 'N/A'}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">Gateway / Ref ID</p>
            <p className="font-mono text-xs text-zinc-700 dark:text-zinc-300 break-all">
              {receipt.transactionRef || receipt.gatewayPaymentId || 'COUNTER-CASH'}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-lg bg-white p-3.5 border border-zinc-200 dark:bg-zinc-900 dark:border-zinc-800">
          <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Total Amount Paid</span>
          <span className="text-2xl font-extrabold text-orange-500">
            ₹{Number(receipt.amount || 0).toLocaleString('en-IN')}
          </span>
        </div>

        {receipt.gatewayVerified && (
          <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Cryptographically verified via Payment Gateway HMAC signature</span>
          </div>
        )}
      </div>

      <div className="mt-5 flex gap-3">
        <button
          type="button"
          onClick={handlePrint}
          className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 transition-colors cursor-pointer"
        >
          <Printer className="h-4 w-4" /> Print / Save as PDF
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          Close
        </button>
      </div>
    </Modal>
  );
}
