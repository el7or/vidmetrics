import type { BaseVideoSignal, VideoMetric } from '../types';

export const PERFORMANCE_SCORE_COPY =
  'Performance Score blends views per day, engagement rate, total views, and recency so recent breakouts rise above older catalog hits.';

export const PERFORMANCE_SCORE_FORMULA = [
  '40% views per day',
  '25% engagement rate',
  '20% recency',
  '15% total views',
];

const daysBetween = (publishedAt: string) => {
  const diff = Date.now() - new Date(publishedAt).getTime();
  return Math.max(1, Math.round(diff / (1000 * 60 * 60 * 24)));
};

const normalize = (value: number, max: number) => {
  if (max <= 0 || value <= 0) return 0;
  return Math.log10(value + 1) / Math.log10(max + 1);
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const buildVideoMetrics = (videos: BaseVideoSignal[]): VideoMetric[] => {
  const enriched = videos.map((video) => {
    const daysSincePublished = daysBetween(video.publishedAt);
    const viewsPerDay = video.views / daysSincePublished;
    const engagementRate = video.views > 0 ? ((video.likes + video.comments) / video.views) * 100 : 0;

    return {
      ...video,
      daysSincePublished,
      viewsPerDay,
      engagementRate,
    };
  });

  const maxViews = Math.max(...enriched.map((video) => video.views), 1);
  const maxViewsPerDay = Math.max(...enriched.map((video) => video.viewsPerDay), 1);
  const maxEngagement = Math.max(...enriched.map((video) => video.engagementRate), 1);
  const averageViewsPerDay =
    enriched.reduce((sum, video) => sum + video.viewsPerDay, 0) / Math.max(enriched.length, 1);

  return enriched
    .map((video) => {
      // Weighted score favors recent velocity over legacy catalog scale.
      const score =
        normalize(video.viewsPerDay, maxViewsPerDay) * 0.4 +
        normalize(video.engagementRate, maxEngagement) * 0.25 +
        (1 - clamp(video.daysSincePublished / 30, 0, 1)) * 0.2 +
        normalize(video.views, maxViews) * 0.15;

      const performanceScore = Math.round(score * 100);

      let trendBadge: VideoMetric['trendBadge'] = 'Slow';
      if (video.daysSincePublished <= 21 && video.viewsPerDay > averageViewsPerDay * 1.45 && video.engagementRate >= 5.5) {
        trendBadge = 'Breakout';
      } else if (performanceScore >= 78) {
        trendBadge = 'Rising';
      } else if (performanceScore >= 62) {
        trendBadge = 'Strong';
      } else if (video.daysSincePublished > 30 && video.views >= maxViews * 0.55) {
        trendBadge = 'Evergreen';
      }

      return {
        ...video,
        performanceScore,
        trendBadge,
      };
    })
    .sort((a, b) => b.performanceScore - a.performanceScore);
};
