import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading FITZONE data...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-zinc-500 dark:text-zinc-400">
      <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
