import { ArrowUpRight, MessageSquare, ThumbsUp } from 'lucide-react';
import { formatCompactNumber, formatDate, formatDaysAgo, formatDurationLabel, formatPercent } from '../lib/format';
import type { VideoMetric, ViewMode } from '../types';

interface VideoResultsProps {
  videos: VideoMetric[];
  viewMode: ViewMode;
}

const badgeTone: Record<VideoMetric['trendBadge'], string> = {
  Breakout: 'bg-emerald-500/15 text-emerald-700 ring-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-300',
  Rising: 'bg-sky-500/15 text-sky-700 ring-sky-500/20 dark:bg-sky-500/15 dark:text-sky-300',
  Strong: 'bg-violet-500/15 text-violet-700 ring-violet-500/20 dark:bg-violet-500/15 dark:text-violet-300',
  Evergreen: 'bg-amber-500/15 text-amber-700 ring-amber-500/20 dark:bg-amber-500/15 dark:text-amber-300',
  Slow: 'bg-slate-500/15 text-slate-700 ring-slate-500/20 dark:bg-slate-500/15 dark:text-slate-300',
};

const TrendBadge = ({ label }: { label: VideoMetric['trendBadge'] }) => (
  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${badgeTone[label]}`}>
    {label}
  </span>
);

const EmptyState = () => (
  <div className="rounded-[30px] border border-dashed border-slate-300/80 bg-white/70 p-10 text-center dark:border-slate-700 dark:bg-slate-950/50">
    <h3 className="text-lg font-semibold text-slate-950 dark:text-white">No videos match these filters</h3>
    <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
      Try a wider published window, a lower minimum view threshold, or clear the keyword filter.
    </p>
  </div>
);

export const VideoResults = ({ videos, viewMode }: VideoResultsProps) => {
  if (videos.length === 0) return <EmptyState />;

  if (viewMode === 'cards') {
    return (
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {videos.map((video) => (
          <article
            key={video.id}
            className="overflow-hidden rounded-[28px] border border-white/60 bg-white/80 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur transition hover:-translate-y-1 dark:border-slate-800 dark:bg-slate-950/70"
          >
            <img src={video.thumbnailUrl} alt={video.title} className="aspect-video w-full object-cover" />
            <div className="space-y-4 p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-950 dark:text-white">{video.title}</h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {formatDate(video.publishedAt)} · {formatDaysAgo(video.daysSincePublished)} · {formatDurationLabel(video.duration)}
                  </p>
                </div>
                <TrendBadge label={video.trendBadge} />
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-2xl bg-slate-950/[0.04] p-3 dark:bg-white/5">
                  <p className="text-slate-500 dark:text-slate-400">Performance</p>
                  <p className="mt-2 text-xl font-semibold text-slate-950 dark:text-white">{video.performanceScore}</p>
                </div>
                <div className="rounded-2xl bg-slate-950/[0.04] p-3 dark:bg-white/5">
                  <p className="text-slate-500 dark:text-slate-400">Views/day</p>
                  <p className="mt-2 text-xl font-semibold text-slate-950 dark:text-white">{formatCompactNumber(video.viewsPerDay)}</p>
                </div>
                <div className="rounded-2xl bg-slate-950/[0.04] p-3 dark:bg-white/5">
                  <p className="text-slate-500 dark:text-slate-400">Views</p>
                  <p className="mt-2 text-xl font-semibold text-slate-950 dark:text-white">{formatCompactNumber(video.views)}</p>
                </div>
                <div className="rounded-2xl bg-slate-950/[0.04] p-3 dark:bg-white/5">
                  <p className="text-slate-500 dark:text-slate-400">Engagement</p>
                  <p className="mt-2 text-xl font-semibold text-slate-950 dark:text-white">{formatPercent(video.engagementRate)}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <ThumbsUp className="h-4 w-4" />
                  {formatCompactNumber(video.likes)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MessageSquare className="h-4 w-4" />
                  {formatCompactNumber(video.comments)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ArrowUpRight className="h-4 w-4" />
                  {formatCompactNumber(video.viewsPerDay)} / day
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[30px] border border-white/60 bg-white/85 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur dark:border-slate-800 dark:bg-slate-950/70">
      <div className="hidden md:block">
        <table className="min-w-full divide-y divide-slate-200/70 dark:divide-slate-800">
          <thead className="bg-slate-950/[0.03] text-left dark:bg-white/[0.03]">
            <tr className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
              <th className="px-6 py-4">Video</th>
              <th className="px-4 py-4">Trend</th>
              <th className="px-4 py-4">Score</th>
              <th className="px-4 py-4">Views</th>
              <th className="px-4 py-4">Views/day</th>
              <th className="px-4 py-4">Engagement</th>
              <th className="px-4 py-4">Comments</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
            {videos.map((video) => (
              <tr key={video.id} className="align-top">
                <td className="px-6 py-5">
                  <div className="flex items-start gap-4">
                    <img src={video.thumbnailUrl} alt={video.title} className="h-20 w-36 rounded-2xl object-cover" />
                    <div className="max-w-xl">
                      <h3 className="text-sm font-semibold leading-6 text-slate-950 dark:text-white">{video.title}</h3>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {formatDate(video.publishedAt)} · {formatDaysAgo(video.daysSincePublished)} · {formatDurationLabel(video.duration)}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-5"><TrendBadge label={video.trendBadge} /></td>
                <td className="px-4 py-5 text-sm font-semibold text-slate-950 dark:text-white">{video.performanceScore}</td>
                <td className="px-4 py-5 text-sm text-slate-600 dark:text-slate-300">{formatCompactNumber(video.views)}</td>
                <td className="px-4 py-5 text-sm text-slate-600 dark:text-slate-300">{formatCompactNumber(video.viewsPerDay)}</td>
                <td className="px-4 py-5 text-sm text-slate-600 dark:text-slate-300">{formatPercent(video.engagementRate)}</td>
                <td className="px-4 py-5 text-sm text-slate-600 dark:text-slate-300">{formatCompactNumber(video.comments)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-4 p-4 md:hidden">
        {videos.map((video) => (
          <article key={video.id} className="rounded-[24px] border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/80">
            <div className="flex items-start gap-3">
              <img src={video.thumbnailUrl} alt={video.title} className="h-20 w-28 rounded-2xl object-cover" />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-sm font-semibold leading-6 text-slate-950 dark:text-white">{video.title}</h3>
                  <TrendBadge label={video.trendBadge} />
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {formatDate(video.publishedAt)} · {formatDaysAgo(video.daysSincePublished)}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>Score {video.performanceScore}</span>
                  <span>Views {formatCompactNumber(video.views)}</span>
                  <span>Views/day {formatCompactNumber(video.viewsPerDay)}</span>
                  <span>Engagement {formatPercent(video.engagementRate)}</span>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
