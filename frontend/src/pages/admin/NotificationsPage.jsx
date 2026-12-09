import { useEffect, useState } from 'react';
import {
  BellRing,
  Mail,
  MessageSquare,
  Send,
  Play,
  ShieldCheck,
  RefreshCw,
  Settings2,
  ExternalLink,
  Check,
} from 'lucide-react';
import { api } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { useToast } from '../../context/ToastContext';

function buildWhatsappWebUrl(phone, message) {
  let digits = (phone || '').replace(/[^0-9]/g, '');
  if (digits.length === 10) digits = `91${digits}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message || '')}`;
}

export default function NotificationsPage() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState([]);
  const [config, setConfig] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sweeping, setSweeping] = useState(false);
  const [retryingWa, setRetryingWa] = useState(false);

  const [sendModal, setSendModal] = useState(false);
  const [customForm, setCustomForm] = useState({ memberId: '', channel: 'WHATSAPP', title: '', message: '' });

  const [waModal, setWaModal] = useState(false);
  const [waForm, setWaForm] = useState({ phoneNumberId: '', accessToken: '' });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [nList, cfg, mList] = await Promise.all([
        api.notifications.list(),
        api.notifications.channelConfig(),
        api.members.list(),
      ]);
      setLogs(nList || []);
      setConfig(cfg);
      setMembers(mList || []);
      setWaForm((p) => ({ ...p, phoneNumberId: cfg?.whatsappPhoneNumberId || '' }));
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleRunSweep = async () => {
    setSweeping(true);
    try {
      const res = await api.notifications.runSweep();
      showToast(
        `Automated expiry check finished: ${res.sentCount || 0} notification(s) dispatched.`,
        'success',
        'Expiry Scheduler Executed'
      );
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSweeping(false);
    }
  };

  const handleRetryPendingWhatsapp = async () => {
    setRetryingWa(true);
    try {
      const res = await api.notifications.retryPendingWhatsapp();
      if (!res.whatsappConfigured) {
        showToast(
          'WhatsApp Cloud API is not configured yet. Enter your Meta Phone Number ID & Token, or click "Send on WhatsApp" on each pending row.',
          'info',
          'WhatsApp API Setup Needed'
        );
        setWaModal(true);
      } else {
        showToast(
          `Processed ${res.processed}: ${res.sent} sent, ${res.failed} failed.`,
          res.failed > 0 ? 'info' : 'success',
          'Pending WhatsApp Queue'
        );
      }
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setRetryingWa(false);
    }
  };

  const handleSaveWhatsappConfig = async (e) => {
    e.preventDefault();
    try {
      const res = await api.notifications.saveWhatsappConfig(waForm);
      showToast(
        `WhatsApp API saved! Pending queue flushed: ${res.sent || 0} sent, ${res.failed || 0} failed.`,
        'success',
        'WhatsApp Connected'
      );
      setWaModal(false);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleMarkSent = async (id) => {
    try {
      await api.notifications.markSent(id);
      showToast('Marked as sent via WhatsApp Web.', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSendCustom = async (e) => {
    e.preventDefault();
    try {
      await api.notifications.sendCustom({
        memberId: Number(customForm.memberId),
        channel: customForm.channel,
        title: customForm.title,
        message: customForm.message,
      });
      showToast('Notification dispatched & logged!', 'success');
      setSendModal(false);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const pendingWaCount = config?.pendingWhatsappCount ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Automatic Notification System</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Automated 7-day, 3-day, expiry-day &amp; owner alerts across In-App, Email SMTP, and WhatsApp.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={retryingWa}
            onClick={handleRetryPendingWhatsapp}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${retryingWa ? 'animate-spin' : ''}`} />
            Send Pending WhatsApp ({pendingWaCount})
          </button>
          <button
            type="button"
            onClick={() => {
              setCustomForm({
                memberId: members[0] ? String(members[0].id) : '',
                channel: 'WHATSAPP',
                title: 'Membership Reminder',
                message: '',
              });
              setSendModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-bold dark:border-zinc-800 dark:bg-zinc-900 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5 text-orange-500" /> Send Custom Notification
          </button>
          <button
            type="button"
            disabled={sweeping}
            onClick={handleRunSweep}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-50 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" /> {sweeping ? 'Running Sweep...' : 'Run Expiry Sweep Now'}
          </button>
        </div>
      </div>

      {/* Channel Cards */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="flex items-center justify-between mb-2">
            <BellRing className="h-5 w-5 text-orange-500" />
            <StatusBadge status="ACTIVE" />
          </div>
          <h3 className="font-bold text-sm">In-App Notifications</h3>
          <p className="text-xs text-zinc-500 mt-1">
            Always active for Member Dashboard &amp; Owner Dashboard alerts.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="flex items-center justify-between mb-2">
            <Mail className="h-5 w-5 text-orange-500" />
            <StatusBadge status={config?.emailConfigured ? 'ACTIVE' : 'PENDING'} />
          </div>
          <h3 className="font-bold text-sm">Email (SMTP)</h3>
          <p className="text-xs text-zinc-500 mt-1">
            {config?.emailConfigured
              ? 'SMTP configured and dispatching live emails.'
              : 'Ready via SPRING_MAIL_* env vars; logs delivery state safely.'}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70 space-y-2">
          <div className="flex items-center justify-between">
            <MessageSquare className="h-5 w-5 text-emerald-500" />
            <StatusBadge status={config?.whatsappConfigured ? 'ACTIVE' : 'PENDING'} />
          </div>
          <h3 className="font-bold text-sm">WhatsApp Business Cloud API</h3>
          <p className="text-xs text-zinc-500">
            {config?.whatsappConfigured
              ? `Connected (Phone ID: ${config.whatsappPhoneNumberId}). Pending queue: ${pendingWaCount}.`
              : `${pendingWaCount} pending WhatsApp message(s). Configure API or send via WhatsApp Web below.`}
          </p>
          <button
            type="button"
            onClick={() => setWaModal(true)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-500 hover:underline cursor-pointer"
          >
            <Settings2 className="h-3.5 w-3.5" /> Configure WhatsApp API
          </button>
        </div>
      </div>

      {/* Schedule Info */}
      <div className="rounded-xl border border-orange-500/25 bg-orange-500/5 px-4 py-3 text-xs flex items-center gap-2.5 text-zinc-700 dark:text-zinc-300">
        <ShieldCheck className="h-4 w-4 text-orange-500 shrink-0" />
        <span>
          <strong>Automated Rules:</strong> Scheduler checks daily for 7-day, 3-day &amp; expiry alerts, plus
          automatically flushes pending WhatsApp messages every 5 minutes once Cloud API credentials are connected.
        </span>
      </div>

      {/* Notification History Table */}
      {loading ? (
        <LoadingSpinner label="Loading notification delivery logs..." />
      ) : (
        <div className="rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/70 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950">
                <tr>
                  <th className="px-5 py-3.5">Recipient</th>
                  <th className="px-5 py-3.5">Trigger Type</th>
                  <th className="px-5 py-3.5">Channel</th>
                  <th className="px-5 py-3.5">Message</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action / Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-zinc-500">
                      No notification history yet. Click &quot;Run Expiry Sweep Now&quot; to evaluate active memberships.
                    </td>
                  </tr>
                ) : (
                  logs.map((n) => {
                    const isPendingWa =
                      n.channel === 'WHATSAPP' &&
                      (n.deliveryStatus === 'QUEUED' || n.deliveryStatus === 'FAILED');
                    return (
                      <tr key={n.id}>
                        <td className="px-5 py-3.5">
                          <p className="font-bold">{n.recipientName}</p>
                          <p className="text-xs text-zinc-500">{n.recipientContact || n.recipientRole}</p>
                        </td>
                        <td className="px-5 py-3.5 text-xs font-semibold">{n.triggerType}</td>
                        <td className="px-5 py-3.5 text-xs font-bold text-orange-500">{n.channel}</td>
                        <td className="px-5 py-3.5 max-w-md">
                          <p className="font-semibold text-xs">{n.title}</p>
                          <p className="text-xs text-zinc-500 line-clamp-2">{n.message}</p>
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge status={n.deliveryStatus} />
                        </td>
                        <td className="px-5 py-3.5 text-right space-y-1.5">
                          {isPendingWa ? (
                            <div className="inline-flex items-center gap-1.5">
                              <a
                                href={buildWhatsappWebUrl(n.recipientContact, n.message)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                              >
                                Send on WhatsApp <ExternalLink className="h-3 w-3" />
                              </a>
                              <button
                                type="button"
                                onClick={() => handleMarkSent(n.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-700 px-2 py-1 text-[11px] font-semibold hover:border-emerald-500 cursor-pointer"
                              >
                                <Check className="h-3 w-3 text-emerald-500" /> Mark Sent
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-zinc-500">
                              {n.createdAt ? new Date(n.createdAt).toLocaleString() : '—'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Send Custom Modal */}
      <Modal isOpen={sendModal} onClose={() => setSendModal(false)} title="Send Custom Notification">
        <form onSubmit={handleSendCustom} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Member</label>
            <select
              value={customForm.memberId}
              onChange={(e) => setCustomForm((p) => ({ ...p, memberId: e.target.value }))}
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
            <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Channel</label>
            <select
              value={customForm.channel}
              onChange={(e) => setCustomForm((p) => ({ ...p, channel: e.target.value }))}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            >
              <option value="WHATSAPP">WhatsApp Business API</option>
              <option value="IN_APP">In-App Notification</option>
              <option value="EMAIL">Email (SMTP)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Title *</label>
            <input
              type="text"
              required
              value={customForm.title}
              onChange={(e) => setCustomForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">Message *</label>
            <textarea
              rows="3"
              required
              value={customForm.message}
              onChange={(e) => setCustomForm((p) => ({ ...p, message: e.target.value }))}
              placeholder="Write your reminder or gym announcement..."
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            />
          </div>
          <button type="submit" className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white cursor-pointer">
            Dispatch Notification
          </button>
        </form>
      </Modal>

      {/* Configure Meta WhatsApp Cloud API Modal */}
      <Modal
        isOpen={waModal}
        onClose={() => setWaModal(false)}
        title="Connect Official WhatsApp Business Cloud API"
        subtitle="Once saved, all pending WhatsApp messages in queue will be sent automatically."
      >
        <form onSubmit={handleSaveWhatsappConfig} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">
              Meta Phone Number ID *
            </label>
            <input
              type="text"
              required
              value={waForm.phoneNumberId}
              onChange={(e) => setWaForm((p) => ({ ...p, phoneNumberId: e.target.value }))}
              placeholder="e.g., 109283746512345"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-zinc-500 mb-1">
              Permanent / System User Access Token *
            </label>
            <input
              type="password"
              required
              value={waForm.accessToken}
              onChange={(e) => setWaForm((p) => ({ ...p, accessToken: e.target.value }))}
              placeholder="EAAG..."
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 cursor-pointer"
          >
            Save &amp; Send All Pending WhatsApp Messages
          </button>
        </form>
      </Modal>
    </div>
  );
}
