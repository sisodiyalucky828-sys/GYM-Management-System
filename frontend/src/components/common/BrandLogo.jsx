import { Dumbbell } from 'lucide-react';

export default function BrandLogo({ size = 'md', subtitle = '' }) {
  const iconSizes = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-10 w-10 rounded-xl';
  const textSizes = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSizes} bg-gradient-to-br from-orange-500 to-orange-600 text-white grid place-items-center shadow-lg shadow-orange-500/25`}
      >
        <Dumbbell className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} strokeWidth={2.4} />
      </div>
      <div className="leading-none">
        <span className={`${textSizes} font-display font-extrabold tracking-tight text-zinc-900 dark:text-white`}>
          FIT<span className="text-orange-500">ZONE</span>
        </span>
        {subtitle && (
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500 dark:text-zinc-400 mt-0.5">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
