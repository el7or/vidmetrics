import { Info } from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { cn } from '../lib/format';

interface InfoTooltipProps extends PropsWithChildren {
  label: string;
  className?: string;
}

export const InfoTooltip = ({ label, className, children }: InfoTooltipProps) => (
  <span className={cn('group relative inline-flex items-center', className)}>
    <button
      type="button"
      aria-label={label}
      className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/50 bg-white/70 text-slate-500 transition hover:border-sky-300 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-400 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:text-white"
    >
      <Info className="h-3.5 w-3.5" />
    </button>
    <span className="pointer-events-none absolute left-1/2 top-full z-30 mt-3 hidden w-64 -translate-x-1/2 rounded-2xl border border-white/70 bg-white/95 p-3 text-left text-xs leading-5 text-slate-600 shadow-xl backdrop-blur group-hover:block group-focus-within:block dark:border-slate-700 dark:bg-slate-950/95 dark:text-slate-300">
      <span className="block font-medium text-slate-900 dark:text-white">{label}</span>
      <span className="mt-1 block">{children}</span>
    </span>
  </span>
);
