import type { ReactNode } from 'react';
import { cn } from '../lib/format';

interface KpiCardProps {
  label: string;
  value: string;
  hint: string;
  icon: ReactNode;
  accent?: string;
}

export const KpiCard = ({ label, value, hint, icon, accent }: KpiCardProps) => (
  <div
    className={cn(
      'rounded-[28px] border border-white/60 bg-white/80 p-5 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur dark:border-slate-800 dark:bg-slate-950/70',
      accent,
    )}
  >
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">{value}</p>
      </div>
      <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-white dark:bg-slate-100 dark:text-slate-950">
        {icon}
      </span>
    </div>
    <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">{hint}</p>
  </div>
);
