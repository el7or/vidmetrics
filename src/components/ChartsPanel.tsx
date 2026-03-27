import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import type { VideoMetric } from '../types';
import { formatCompactNumber, formatPercent } from '../lib/format';

interface ChartsPanelProps {
  videos: VideoMetric[];
}

const chartColors = ['#0f766e', '#0d9488', '#14b8a6', '#0ea5e9', '#1d4ed8', '#1e40af'];

export const ChartsPanel = ({ videos }: ChartsPanelProps) => {
  const topVideos = videos.slice(0, 6).map((video) => ({
    shortTitle: video.title.length > 24 ? `${video.title.slice(0, 24)}…` : video.title,
    views: video.views,
    score: video.performanceScore,
    title: video.title,
  }));

  const scatterData = videos.slice(0, 12).map((video) => ({
    title: video.title,
    x: Math.round(video.viewsPerDay),
    y: Number(video.engagementRate.toFixed(2)),
    z: video.performanceScore,
  }));

  const formatTooltipNumber = (value: number | string | readonly (number | string)[] | undefined) => {
    const normalized = Array.isArray(value) ? value[0] : value;
    const numericValue = typeof normalized === 'number' ? normalized : Number(normalized ?? 0);
    return numericValue;
  };

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <section className="rounded-[30px] border border-white/60 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur dark:border-slate-800 dark:bg-slate-950/70">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-950 dark:text-white">Views by top performers</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Best-performing videos in the current filtered set.</p>
          </div>
        </div>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topVideos} margin={{ top: 10, right: 10, left: -10, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.18)" />
              <XAxis dataKey="shortTitle" tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 12 }} interval={0} angle={-18} textAnchor="end" height={72} />
              <YAxis tickFormatter={(value) => formatCompactNumber(value)} tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
              <Tooltip
                cursor={{ fill: 'rgba(15,118,110,0.08)' }}
                contentStyle={{
                  borderRadius: 16,
                  border: '1px solid rgba(148,163,184,0.18)',
                  background: 'rgba(255,255,255,0.98)',
                  boxShadow: '0 18px 48px rgba(15,23,42,0.12)',
                }}
                formatter={(value) => [formatCompactNumber(formatTooltipNumber(value)), 'Views']}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.title ?? ''}
              />
              <Bar dataKey="views" radius={[10, 10, 0, 0]}>
                {topVideos.map((entry, index) => (
                  <Cell key={entry.title} fill={chartColors[index % chartColors.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-[30px] border border-white/60 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur dark:border-slate-800 dark:bg-slate-950/70">
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-slate-950 dark:text-white">Engagement vs. views/day</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">Bubble size reflects the custom performance score.</p>
        </div>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
              <XAxis
                type="number"
                dataKey="x"
                name="Views/day"
                tickFormatter={(value) => formatCompactNumber(value)}
                tick={{ fill: '#64748b', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="number"
                dataKey="y"
                name="Engagement"
                unit="%"
                tickFormatter={(value) => `${value}%`}
                tick={{ fill: '#64748b', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <ZAxis type="number" dataKey="z" range={[80, 420]} />
              <Tooltip
                cursor={{ strokeDasharray: '4 4' }}
                contentStyle={{
                  borderRadius: 16,
                  border: '1px solid rgba(148,163,184,0.18)',
                  background: 'rgba(255,255,255,0.98)',
                  boxShadow: '0 18px 48px rgba(15,23,42,0.12)',
                }}
                formatter={(value, name) => {
                  const numericValue = formatTooltipNumber(value);
                  if (name === 'Engagement') return [formatPercent(numericValue), 'Engagement'];
                  if (name === 'Views/day') return [formatCompactNumber(numericValue), 'Views/day'];
                  return [numericValue, name];
                }}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.title ?? ''}
              />
              <Scatter data={scatterData} name="Views/day" fill="#0ea5e9" />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
};
