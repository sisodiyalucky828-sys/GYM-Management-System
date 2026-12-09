const STYLES = {
  ACTIVE: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  PAID: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  SENT: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  AVAILABLE: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  CHECKED_IN: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  EXPIRING_SOON: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
  PENDING: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
  PENDING_VERIFICATION: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
  QUEUED: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
  BUSY: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
  EXPIRED: 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30',
  FAILED: 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30',
  UNPAID: 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30',
  CHECKED_OUT: 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-300 border-zinc-500/30',
};

export default function StatusBadge({ status }) {
  const key = (status || '').toUpperCase();
  const style =
    STYLES[key] || 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-300 border-zinc-500/30';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${style}`}
    >
      {key.replaceAll('_', ' ')}
    </span>
  );
}
