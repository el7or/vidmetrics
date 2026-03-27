import { useEffect } from 'react';
import { CircleHelp, X } from 'lucide-react';
import { PERFORMANCE_SCORE_COPY, PERFORMANCE_SCORE_FORMULA } from '../lib/scoring';

interface HelpDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HelpDialog = ({ isOpen, onClose }: HelpDialogProps) => {
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl overflow-hidden rounded-[32px] border border-white/60 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200/70 px-6 py-5 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-white dark:bg-slate-100 dark:text-slate-950">
              <CircleHelp className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-xl font-semibold text-slate-950 dark:text-white">About VidMetrics</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Concise guidance on how channel analysis and scoring work.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:border-slate-300 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-slate-800 dark:text-slate-300 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-5 px-6 py-6 md:grid-cols-2">
          <section className="rounded-[24px] bg-slate-50 p-5 dark:bg-slate-900/80">
            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">What this app does</h3>
            <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
              VidMetrics analyzes public performance on any YouTube channel and highlights which recent videos are gaining
              momentum fastest.
            </p>
          </section>

          <section className="rounded-[24px] bg-slate-50 p-5 dark:bg-slate-900/80">
            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Metric definitions</h3>
            <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
              Views/day equals total views divided by days since publish. Engagement rate equals likes plus comments divided
              by views.
            </p>
          </section>

          <section className="rounded-[24px] bg-slate-50 p-5 dark:bg-slate-900/80">
            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">How analysis works</h3>
            <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">{PERFORMANCE_SCORE_COPY}</p>
            <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              {PERFORMANCE_SCORE_FORMULA.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="rounded-[24px] bg-slate-50 p-5 dark:bg-slate-900/80">
            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Public data notes</h3>
            <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
              The app uses the YouTube Data API directly from the browser. Public metric availability can vary by channel,
              and some videos may hide likes or comments.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
