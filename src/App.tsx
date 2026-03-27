import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bookmark,
  BookmarkCheck,
  CircleHelp,
  ChartColumnBig,
  Clock3,
  Copy,
  Download,
  Eye,
  EyeOff,
  Filter,
  KeyRound,
  LoaderCircle,
  MessageSquareText,
  RefreshCcw,
  Search,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { ChannelAvatar } from './components/ChannelAvatar';
import { HelpDialog } from './components/HelpDialog';
import { InfoTooltip } from './components/InfoTooltip';
import { KpiCard } from './components/KpiCard';
import { ThemeToggle } from './components/ThemeToggle';
import { VideoResults } from './components/VideoResults';
import { cn, formatCompactNumber, formatDateTime, formatInteger, formatPercent } from './lib/format';
import { PERFORMANCE_SCORE_COPY } from './lib/scoring';
import { readStorage, removeStorage, storageKeys, writeStorage } from './lib/storage';
import { fetchYouTubeChannelAnalysis } from './lib/youtube';
import type { ChannelAnalysis, Filters, SortOption, StoredChannelReference, TrendBadge, ViewMode } from './types';

const ChartsPanel = lazy(async () => {
  const module = await import('./components/ChartsPanel');
  return { default: module.ChartsPanel };
});

const defaultFilters: Filters = {
  rangeDays: 30,
  minViews: 0,
  minEngagementRate: 0,
  keyword: '',
  trend: 'all',
};

const sortLabels: Record<SortOption, string> = {
  performance: 'Performance score',
  views: 'Highest views',
  viewsPerDay: 'Highest views/day',
  engagement: 'Highest engagement',
  newest: 'Newest',
  oldest: 'Oldest',
  comments: 'Most comments',
};

const trendOptions: Array<{ label: string; value: TrendBadge | 'all' }> = [
  { label: 'All trends', value: 'all' },
  { label: 'Breakout', value: 'Breakout' },
  { label: 'Rising', value: 'Rising' },
  { label: 'Strong', value: 'Strong' },
  { label: 'Evergreen', value: 'Evergreen' },
  { label: 'Slow', value: 'Slow' },
];

const getUrlState = () => {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);

  return {
    channel: params.get('channel') ?? '',
    sort: (params.get('sort') as SortOption | null) ?? null,
    range: Number(params.get('range') ?? 30),
    trend: (params.get('trend') as TrendBadge | 'all' | null) ?? null,
    keyword: params.get('keyword') ?? '',
    minViews: Number(params.get('minViews') ?? 0),
    minEngagement: Number(params.get('minEngagement') ?? 0),
    view: (params.get('view') as ViewMode | null) ?? null,
  };
};

const dedupeChannels = (items: StoredChannelReference[]) =>
  items.filter((item, index) => items.findIndex((candidate) => candidate.id === item.id) === index);

const getStoredAnalysis = () => {
  const stored = readStorage<ChannelAnalysis | null>(storageKeys.lastAnalysis, null);
  return stored?.source === 'youtube' ? stored : null;
};

const getStoredChannelReferences = (key: string) =>
  dedupeChannels(readStorage<StoredChannelReference[]>(key, []).filter((item) => item.source === 'youtube'));

const sortVideos = (videos: ChannelAnalysis['videos'], sortOption: SortOption) =>
  [...videos].sort((left, right) => {
    switch (sortOption) {
      case 'views':
        return right.views - left.views;
      case 'viewsPerDay':
        return right.viewsPerDay - left.viewsPerDay;
      case 'engagement':
        return right.engagementRate - left.engagementRate;
      case 'newest':
        return new Date(right.publishedAt).getTime() - new Date(left.publishedAt).getTime();
      case 'oldest':
        return new Date(left.publishedAt).getTime() - new Date(right.publishedAt).getTime();
      case 'comments':
        return right.comments - left.comments;
      case 'performance':
      default:
        return right.performanceScore - left.performanceScore;
    }
  });

const buildChannelReference = (analysis: ChannelAnalysis): StoredChannelReference => ({
  id: analysis.channel.id,
  title: analysis.channel.title,
  handle: analysis.channel.handle,
  thumbnailUrl: analysis.channel.thumbnailUrl,
  url: analysis.channel.url,
  source: analysis.source,
  savedAt: analysis.fetchedAt,
});

const createCsv = (analysis: ChannelAnalysis, videos: ChannelAnalysis['videos']) => {
  const rows = [
    ['Channel', analysis.channel.title],
    ['Generated At', analysis.fetchedAt],
    [],
    ['Title', 'Published', 'Views', 'Likes', 'Comments', 'Views/Day', 'Engagement Rate', 'Performance Score', 'Trend'],
    ...videos.map((video) => [
      video.title,
      video.publishedAt,
      String(video.views),
      String(video.likes),
      String(video.comments),
      String(Math.round(video.viewsPerDay)),
      video.engagementRate.toFixed(2),
      String(video.performanceScore),
      video.trendBadge,
    ]),
  ];

  return rows
    .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
};

const LoadingState = () => (
  <div className="space-y-5">
    <div className="grid gap-5 xl:grid-cols-[1.4fr,1fr]">
      <div className="h-56 animate-pulse rounded-[32px] bg-white/70 dark:bg-slate-900/70" />
      <div className="h-56 animate-pulse rounded-[32px] bg-white/70 dark:bg-slate-900/70" />
    </div>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="h-36 animate-pulse rounded-[28px] bg-white/70 dark:bg-slate-900/70" />
      ))}
    </div>
    <div className="grid gap-5 xl:grid-cols-2">
      <div className="h-96 animate-pulse rounded-[30px] bg-white/70 dark:bg-slate-900/70" />
      <div className="h-96 animate-pulse rounded-[30px] bg-white/70 dark:bg-slate-900/70" />
    </div>
    <div className="h-96 animate-pulse rounded-[30px] bg-white/70 dark:bg-slate-900/70" />
  </div>
);

function App() {
  const sharedState = getUrlState();
  const storedAnalysis = getStoredAnalysis();
  const bootAnalysis = storedAnalysis;

  const [analysis, setAnalysis] = useState<ChannelAnalysis | null>(bootAnalysis);
  const [query, setQuery] = useState(sharedState?.channel || bootAnalysis?.query || '');
  const [apiKey, setApiKey] = useState(() => readStorage(storageKeys.apiKey, 'AIzaSyB0gtIOD9WmcZb2sQZu93gylTyUp4GbZO0'));
  const [apiKeyDraft, setApiKeyDraft] = useState(() => readStorage(storageKeys.apiKey, 'AIzaSyB0gtIOD9WmcZb2sQZu93gylTyUp4GbZO0'));
  const [recentChannels, setRecentChannels] = useState<StoredChannelReference[]>(() =>
    getStoredChannelReferences(storageKeys.recentChannels),
  );
  const [favoriteChannels, setFavoriteChannels] = useState<StoredChannelReference[]>(() =>
    getStoredChannelReferences(storageKeys.favoriteChannels),
  );
  const [sortOption, setSortOption] = useState<SortOption>(
    () => sharedState?.sort ?? readStorage(storageKeys.sortOption, 'performance'),
  );
  const [filters, setFilters] = useState<Filters>(() => {
    const storedFilters = readStorage(storageKeys.filters, defaultFilters);
    return {
      ...defaultFilters,
      ...storedFilters,
      rangeDays:
        sharedState?.range === 7 || sharedState?.range === 30 || sharedState?.range === 90
          ? sharedState.range
          : storedFilters.rangeDays,
      trend: sharedState?.trend ?? storedFilters.trend ?? defaultFilters.trend,
      keyword: sharedState?.keyword ?? storedFilters.keyword ?? '',
      minViews: Number.isFinite(sharedState?.minViews) ? sharedState?.minViews ?? 0 : storedFilters.minViews,
      minEngagementRate: Number.isFinite(sharedState?.minEngagement)
        ? sharedState?.minEngagement ?? 0
        : storedFilters.minEngagementRate,
    };
  });
  const [viewMode, setViewMode] = useState<ViewMode>(() => sharedState?.view ?? readStorage(storageKeys.viewMode, 'cards'));
  const [darkMode, setDarkMode] = useState(() => readStorage(storageKeys.darkMode, false));
  const [isApiPanelOpen, setIsApiPanelOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState('');
  const hasAnalysis = Boolean(analysis);

  const favoriteIds = useMemo(() => new Set(favoriteChannels.map((channel) => channel.id)), [favoriteChannels]);

  const rangeScopedVideos = useMemo(
    () => analysis?.videos.filter((video) => video.daysSincePublished <= filters.rangeDays) ?? [],
    [analysis, filters.rangeDays],
  );

  const filteredVideos = useMemo(() => {
    const scoped =
      analysis?.videos.filter((video) => {
        if (video.daysSincePublished > filters.rangeDays) return false;
        if (video.views < filters.minViews) return false;
        if (video.engagementRate < filters.minEngagementRate) return false;
        if (filters.trend !== 'all' && video.trendBadge !== filters.trend) return false;
        if (filters.keyword && !video.title.toLowerCase().includes(filters.keyword.toLowerCase())) return false;
        return true;
      }) ?? [];

    return sortVideos(scoped, sortOption);
  }, [analysis, filters, sortOption]);

  const highlightVideo = filteredVideos[0] ?? rangeScopedVideos[0] ?? analysis?.videos[0] ?? null;
  const breakoutCount = rangeScopedVideos.filter((video) => video.trendBadge === 'Breakout').length;
  const averageViewsPerDay = Math.round(
    rangeScopedVideos.reduce((sum, video) => sum + video.viewsPerDay, 0) / Math.max(rangeScopedVideos.length, 1),
  );
  const averageEngagement =
    rangeScopedVideos.reduce((sum, video) => sum + video.engagementRate, 0) / Math.max(rangeScopedVideos.length, 1);
  const crushingCount = rangeScopedVideos.filter((video) => video.performanceScore >= 70).length;

  useEffect(() => {
    writeStorage(storageKeys.apiKey, apiKey);
  }, [apiKey]);

  useEffect(() => {
    writeStorage(storageKeys.recentChannels, recentChannels);
  }, [recentChannels]);

  useEffect(() => {
    writeStorage(storageKeys.favoriteChannels, favoriteChannels);
  }, [favoriteChannels]);

  useEffect(() => {
    writeStorage(storageKeys.sortOption, sortOption);
  }, [sortOption]);

  useEffect(() => {
    writeStorage(storageKeys.filters, filters);
  }, [filters]);

  useEffect(() => {
    writeStorage(storageKeys.darkMode, darkMode);
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    writeStorage(storageKeys.viewMode, viewMode);
  }, [viewMode]);

  useEffect(() => {
    if (!analysis) return;
    writeStorage(storageKeys.lastAnalysis, analysis);
  }, [analysis]);

  useEffect(() => {
    const params = new URLSearchParams();
    params.set('channel', query);
    params.set('sort', sortOption);
    params.set('range', String(filters.rangeDays));
    params.set('trend', filters.trend);
    if (filters.keyword) params.set('keyword', filters.keyword);
    if (filters.minViews) params.set('minViews', String(filters.minViews));
    if (filters.minEngagementRate) params.set('minEngagement', String(filters.minEngagementRate));
    params.set('view', viewMode);
    window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`);
  }, [filters, query, sortOption, viewMode]);

  const analyzeChannel = async (incomingQuery: string) => {
    const trimmed = incomingQuery.trim();
    if (!trimmed) {
      setStatusMessage('Paste a YouTube channel URL, @handle, or channel ID.');
      return;
    }

    if (!apiKey) {
      setStatusMessage('Add a YouTube API key to analyze public channel performance.');
      return;
    }

    setQuery(trimmed);
    setIsLoading(true);

    try {
      const nextAnalysis = await fetchYouTubeChannelAnalysis(trimmed, apiKey);
      setStatusMessage('Live public YouTube data loaded successfully.');

      setAnalysis(nextAnalysis);

      const reference = buildChannelReference(nextAnalysis);
      setRecentChannels((current) => [reference, ...current.filter((item) => item.id !== reference.id)].slice(0, 6));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to load YouTube channel data.';
      setStatusMessage(message);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleFavoriteChannel = () => {
    if (!analysis) return;

    const reference = buildChannelReference(analysis);
    setFavoriteChannels((current) => {
      if (current.some((item) => item.id === reference.id)) {
        return current.filter((item) => item.id !== reference.id);
      }

      return [reference, ...current].slice(0, 6);
    });
  };

  const saveApiKey = () => {
    setApiKey(apiKeyDraft.trim());
    setIsApiPanelOpen(false);
    setStatusMessage(
      apiKeyDraft.trim()
        ? 'API key saved locally for this browser. New searches will try live public YouTube data first.'
        : 'API key removed. Add a new key to analyze YouTube channels again.',
    );
  };

  const clearApiKey = () => {
    setApiKey('');
    setApiKeyDraft('');
    removeStorage(storageKeys.apiKey);
    setStatusMessage('API key removed from local storage.');
  };

  const exportCsv = () => {
    if (!analysis || filteredVideos.length === 0) return;

    const blob = new Blob([createCsv(analysis, filteredVideos)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${analysis.channel.handle.replace('@', '')}-vidmetrics.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareFeedback('Share link copied');
      window.setTimeout(() => setShareFeedback(''), 1800);
    } catch {
      setShareFeedback('Copy failed');
      window.setTimeout(() => setShareFeedback(''), 1800);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden px-4 pb-12 pt-4 text-slate-800 transition-colors duration-300 sm:px-6 lg:px-8">
      <div className="absolute inset-x-0 top-0 -z-20 h-[34rem] bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.22),_transparent_32%),radial-gradient(circle_at_top_right,_rgba(20,184,166,0.16),_transparent_28%),linear-gradient(180deg,rgba(255,255,255,0.9),rgba(245,247,251,1))] dark:bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.18),_transparent_32%),radial-gradient(circle_at_top_right,_rgba(20,184,166,0.16),_transparent_28%),linear-gradient(180deg,rgba(2,6,23,0.96),rgba(2,8,23,1))]" />
      <div className="absolute inset-x-0 top-0 -z-10 h-full bg-[radial-gradient(circle_at_center,_rgba(148,163,184,0.12),_transparent_44%)] dark:bg-[radial-gradient(circle_at_center,_rgba(15,23,42,0.4),_transparent_42%)]" />

      <div className="mx-auto max-w-[1500px]">
        <header className="sticky top-4 z-40 mb-6 rounded-[30px] border border-white/70 bg-white/75 px-5 py-4 shadow-[0_24px_80px_rgba(15,23,42,0.10)] backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/75">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-lg shadow-sky-500/10 dark:bg-slate-100 dark:text-slate-950">
                <ChartColumnBig className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-lg font-semibold tracking-tight text-slate-950 dark:text-white">VidMetrics</h1>
                  {analysis ? (
                    <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                      Live public data
                    </span>
                  ) : null}
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Competitor YouTube analysis for the videos crushing it this month.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setIsHelpOpen(true)}
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/70 bg-white/80 text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 active:translate-y-0 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-200 dark:hover:bg-slate-900"
                aria-label="Open help"
              >
                <CircleHelp className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsApiPanelOpen(true)}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-white/70 bg-white/80 px-4 text-sm font-medium text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 active:translate-y-0 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-200 dark:hover:bg-slate-900"
              >
                <KeyRound className="h-4 w-4" />
                {apiKey ? 'Manage API key' : 'Add API key'}
              </button>
              <ThemeToggle darkMode={darkMode} onToggle={() => setDarkMode((current) => !current)} />
            </div>
          </div>
        </header>

        <main className={cn('gap-6', hasAnalysis ? 'grid xl:grid-cols-[minmax(0,1fr),320px]' : 'mx-auto max-w-5xl')}>
          <div className="space-y-6">
            <section className="overflow-hidden rounded-[36px] border border-white/70 bg-white/78 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.10)] backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/74 lg:p-8">
              <div>
                <h2 className="max-w-3xl text-3xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
                  Understand What&apos;s Working on Any YouTube Channel
                </h2>
                <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base">
                  Analyze public channel performance using real YouTube data, then surface the videos driving the strongest
                  recent momentum.
                </p>
              </div>

              <form
                className="mt-8 rounded-[30px] border border-slate-200/80 bg-white/85 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950/80"
                onSubmit={(event) => {
                  event.preventDefault();
                  void analyzeChannel(query);
                }}
              >
                <div className="flex flex-col gap-3 lg:flex-row">
                  <label className="relative flex-1">
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                    <input
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Example: https://www.youtube.com/@MrBeast"
                      className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-12 pr-4 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:focus:bg-slate-950 dark:focus:ring-sky-500/10"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="inline-flex h-14 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-slate-950 px-6 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-200 active:translate-y-0 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white dark:focus-visible:ring-sky-500/20"
                  >
                    {isLoading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <TrendingUp className="h-4 w-4" />}
                    Analyze Channel
                  </button>
                </div>
                <div className="mt-4 flex flex-col gap-2 text-sm lg:flex-row lg:items-center lg:justify-between">
                  <p className="text-slate-500 dark:text-slate-400">
                    Use a public channel URL, `@handle`, or channel ID. Example: `https://www.youtube.com/@MrBeast`.
                  </p>
                  {statusMessage ? (
                    <p className="text-sm text-slate-600 dark:text-slate-300">{statusMessage}</p>
                  ) : (
                    <p className="text-sm text-slate-500 dark:text-slate-400">A YouTube Data API key is required.</p>
                  )}
                </div>
              </form>
            </section>

            {isLoading ? (
              <LoadingState />
            ) : analysis ? (
              <>
                <section className="grid gap-5 xl:grid-cols-[1.4fr,1fr]">
                  <div className="overflow-hidden rounded-[34px] border border-white/70 bg-white/82 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.10)] backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/72">
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                      <div className="flex min-w-0 items-start gap-4">
                        <ChannelAvatar
                          src={analysis.channel.thumbnailUrl}
                          name={analysis.channel.title}
                          className="h-16 w-16 rounded-[22px] ring-1 ring-black/5 dark:ring-white/10"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">
                              {analysis.channel.title}
                            </h3>
                            <span className="rounded-full border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300">
                              {analysis.channel.handle}
                            </span>
                          </div>
                          <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600 dark:text-slate-300">
                            {analysis.channel.description}
                          </p>
                          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                            <span className="rounded-full border border-slate-200 px-3 py-1.5 dark:border-slate-700">
                              Last updated {formatDateTime(analysis.fetchedAt)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={toggleFavoriteChannel}
                          className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:-translate-y-0.5 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 active:translate-y-0 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
                        >
                          {favoriteIds.has(analysis.channel.id) ? (
                            <BookmarkCheck className="h-4 w-4 text-emerald-500" />
                          ) : (
                            <Bookmark className="h-4 w-4" />
                          )}
                          {favoriteIds.has(analysis.channel.id) ? 'Saved to watchlist' : 'Save to watchlist'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void analyzeChannel(query)}
                          className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:-translate-y-0.5 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 active:translate-y-0 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
                        >
                          <RefreshCcw className="h-4 w-4" />
                          Refresh
                        </button>
                      </div>
                    </div>

                    <div className="mt-6 grid gap-4 sm:grid-cols-3">
                      <div className="rounded-[24px] bg-slate-950/[0.03] p-4 dark:bg-white/[0.03]">
                        <p className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Subscribers</p>
                        <p className="mt-2 text-2xl font-semibold text-slate-950 dark:text-white">
                          {formatCompactNumber(analysis.channel.subscribers)}
                        </p>
                      </div>
                      <div className="rounded-[24px] bg-slate-950/[0.03] p-4 dark:bg-white/[0.03]">
                        <p className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Lifetime views</p>
                        <p className="mt-2 text-2xl font-semibold text-slate-950 dark:text-white">
                          {formatCompactNumber(analysis.channel.totalViews)}
                        </p>
                      </div>
                      <div className="rounded-[24px] bg-slate-950/[0.03] p-4 dark:bg-white/[0.03]">
                        <p className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Videos on channel</p>
                        <p className="mt-2 text-2xl font-semibold text-slate-950 dark:text-white">
                          {formatInteger(analysis.channel.videoCount)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[34px] border border-white/70 bg-slate-950 p-6 text-white shadow-[0_24px_80px_rgba(15,23,42,0.14)] dark:border-slate-800">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-200">Top opportunity</p>
                        <h3 className="mt-3 text-xl font-semibold leading-8 tracking-tight">
                          {highlightVideo ? highlightVideo.title : 'No recent videos yet'}
                        </h3>
                        <p className="mt-2 text-sm text-slate-300">Current leader in the active filtered set.</p>
                      </div>
                      <span className="inline-flex rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90">
                        {highlightVideo?.trendBadge ?? 'Waiting'}
                      </span>
                    </div>
                    <div className="mt-5 rounded-[24px] bg-white/5 p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Why it stands out</p>
                      <p className="mt-3 text-sm leading-7 text-slate-300">
                        {highlightVideo
                          ? `This video leads on overall performance score, backed by ${formatCompactNumber(
                            highlightVideo.viewsPerDay,
                          )} views/day and ${formatPercent(highlightVideo.engagementRate)} engagement.`
                          : 'Analyze a channel to surface the highest-upside video.'}
                      </p>
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-3">
                      <div className="rounded-[24px] bg-white/5 p-4">
                        <p className="text-sm text-slate-300">Score</p>
                        <p className="mt-2 text-3xl font-semibold">{highlightVideo?.performanceScore ?? 0}</p>
                      </div>
                      <div className="rounded-[24px] bg-white/5 p-4">
                        <p className="text-sm text-slate-300">Views/day</p>
                        <p className="mt-2 text-3xl font-semibold">
                          {highlightVideo ? formatCompactNumber(highlightVideo.viewsPerDay) : '0'}
                        </p>
                      </div>
                      <div className="rounded-[24px] bg-white/5 p-4">
                        <p className="text-sm text-slate-300">Engagement</p>
                        <p className="mt-2 text-3xl font-semibold">
                          {highlightVideo ? formatPercent(highlightVideo.engagementRate) : '0%'}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                  <KpiCard
                    label={`Crushing in ${filters.rangeDays} days`}
                    value={String(crushingCount)}
                    hint="Videos scoring 70+ based on public momentum, engagement, total views, and recency."
                    icon={<Sparkles className="h-5 w-5" />}
                  />
                  <KpiCard
                    label="Average views/day"
                    value={formatCompactNumber(averageViewsPerDay)}
                    hint="How quickly the current recent set is compounding attention."
                    icon={<TrendingUp className="h-5 w-5" />}
                  />
                  <KpiCard
                    label="Average engagement"
                    value={formatPercent(averageEngagement)}
                    hint="Likes plus comments divided by total views across the current recent set."
                    icon={<MessageSquareText className="h-5 w-5" />}
                  />
                  <KpiCard
                    label="Breakout videos"
                    value={String(breakoutCount)}
                    hint="Recent outliers with above-average velocity and strong engagement."
                    icon={<BarChart3 className="h-5 w-5" />}
                  />
                </section>

                <Suspense
                  fallback={
                    <div className="grid gap-5 xl:grid-cols-2">
                      <div className="h-96 animate-pulse rounded-[30px] bg-white/70 dark:bg-slate-900/70" />
                      <div className="h-96 animate-pulse rounded-[30px] bg-white/70 dark:bg-slate-900/70" />
                    </div>
                  }
                >
                  <ChartsPanel videos={filteredVideos.length > 0 ? filteredVideos : rangeScopedVideos} />
                </Suspense>

                <section className="sticky top-[6.5rem] z-20 rounded-[30px] border border-white/70 bg-white/86 p-4 shadow-[0_24px_80px_rgba(15,23,42,0.10)] backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/82">
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-semibold text-slate-950 dark:text-white">Video rankings</h3>
                          <InfoTooltip label="Custom ranking logic">{PERFORMANCE_SCORE_COPY}</InfoTooltip>
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          Sort and filter the current dataset without leaving the page.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={exportCsv}
                        className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:-translate-y-0.5 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 active:translate-y-0 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
                      >
                          <Download className="h-4 w-4" />
                          Export CSV
                        </button>
                      <button
                        type="button"
                        onClick={() => void copyShareLink()}
                        className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:-translate-y-0.5 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 active:translate-y-0 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
                      >
                          <Copy className="h-4 w-4" />
                          {shareFeedback || 'Copy share link'}
                        </button>
                        <div className="inline-flex rounded-full border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-900">
                          <button
                            type="button"
                            onClick={() => setViewMode('table')}
                            className={cn(
                              'inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition',
                              viewMode === 'table'
                                ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-950 dark:text-white'
                                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
                            )}
                          >
                            <Eye className="h-4 w-4" />
                            Table
                          </button>
                          <button
                            type="button"
                            onClick={() => setViewMode('cards')}
                            className={cn(
                              'inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition',
                              viewMode === 'cards'
                                ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-950 dark:text-white'
                                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
                            )}
                          >
                            <EyeOff className="h-4 w-4" />
                            Cards
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
                      <label className="xl:col-span-2">
                        <span className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                          <Filter className="h-3.5 w-3.5" />
                          Keyword
                        </span>
                        <input
                          value={filters.keyword}
                          onChange={(event) => setFilters((current) => ({ ...current, keyword: event.target.value }))}
                          placeholder="Search titles"
                          className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:focus:bg-slate-950 dark:focus:ring-sky-500/10"
                        />
                      </label>

                      <label>
                        <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                          Published
                        </span>
                        <select
                          value={filters.rangeDays}
                          onChange={(event) =>
                            setFilters((current) => ({
                              ...current,
                              rangeDays: Number(event.target.value) as Filters['rangeDays'],
                            }))
                          }
                          className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:focus:bg-slate-950 dark:focus:ring-sky-500/10"
                        >
                          <option value={7}>Last 7 days</option>
                          <option value={30}>Last 30 days</option>
                          <option value={90}>Last 90 days</option>
                        </select>
                      </label>

                      <label>
                        <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                          Trend
                        </span>
                        <select
                          value={filters.trend}
                          onChange={(event) =>
                            setFilters((current) => ({
                              ...current,
                              trend: event.target.value as Filters['trend'],
                            }))
                          }
                          className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:focus:bg-slate-950 dark:focus:ring-sky-500/10"
                        >
                          {trendOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label>
                        <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                          Min views
                        </span>
                        <input
                          type="number"
                          min={0}
                          value={filters.minViews}
                          onChange={(event) =>
                            setFilters((current) => ({
                              ...current,
                              minViews: Number(event.target.value || 0),
                            }))
                          }
                          className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:focus:bg-slate-950 dark:focus:ring-sky-500/10"
                        />
                      </label>

                      <label>
                        <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                          Min engagement
                        </span>
                        <input
                          type="number"
                          min={0}
                          step={0.1}
                          value={filters.minEngagementRate}
                          onChange={(event) =>
                            setFilters((current) => ({
                              ...current,
                              minEngagementRate: Number(event.target.value || 0),
                            }))
                          }
                          className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:focus:bg-slate-950 dark:focus:ring-sky-500/10"
                        />
                      </label>
                    </div>

                    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                      <label className="flex items-center gap-3">
                        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                          Sort
                        </span>
                        <select
                          value={sortOption}
                          onChange={(event) => setSortOption(event.target.value as SortOption)}
                          className="h-11 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:focus:bg-slate-950 dark:focus:ring-sky-500/10"
                        >
                          {Object.entries(sortLabels).map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="button"
                        onClick={() => setFilters(defaultFilters)}
                        className="inline-flex h-10 cursor-pointer items-center gap-2 self-start rounded-full border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:-translate-y-0.5 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 active:translate-y-0 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
                      >
                        <RefreshCcw className="h-4 w-4" />
                        Reset filters
                      </button>
                    </div>
                  </div>
                </section>

                <VideoResults videos={filteredVideos} viewMode={viewMode} />
              </>
            ) : null}
          </div>

          {hasAnalysis ? <aside className="space-y-6">
            <section className="rounded-[30px] border border-white/70 bg-white/78 p-5 shadow-[0_24px_80px_rgba(15,23,42,0.10)] backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/74">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-semibold text-slate-950 dark:text-white">Recent searches</h3>
                <Clock3 className="h-4 w-4 text-slate-400" />
              </div>
              <div className="mt-4 space-y-3">
                {recentChannels.length === 0 ? (
                  <p className="text-sm leading-6 text-slate-500 dark:text-slate-400">
                    Recent channels will appear here after the first analysis.
                  </p>
                ) : (
                  recentChannels.map((channel) => (
                    <button
                      key={channel.id}
                      type="button"
                      onClick={() => {
                        setQuery(channel.url);
                        void analyzeChannel(channel.url);
                      }}
                      className="flex w-full cursor-pointer items-center gap-3 rounded-[22px] border border-slate-200/80 bg-white/80 p-3 text-left transition hover:-translate-y-0.5 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 active:translate-y-0 dark:border-slate-800 dark:bg-slate-950/80"
                    >
                      <ChannelAvatar src={channel.thumbnailUrl} name={channel.title} className="h-11 w-11 rounded-2xl" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{channel.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{channel.handle}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </section>

            <section className="rounded-[30px] border border-white/70 bg-white/78 p-5 shadow-[0_24px_80px_rgba(15,23,42,0.10)] backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/74">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-semibold text-slate-950 dark:text-white">Watchlist</h3>
                <Users className="h-4 w-4 text-slate-400" />
              </div>
              <div className="mt-4 space-y-3">
                {favoriteChannels.length === 0 ? (
                  <p className="text-sm leading-6 text-slate-500 dark:text-slate-400">
                    Save channels you want to revisit. Watchlist items persist locally on this device.
                  </p>
                ) : (
                  favoriteChannels.map((channel) => (
                    <button
                      key={channel.id}
                      type="button"
                      onClick={() => {
                        setQuery(channel.url);
                        void analyzeChannel(channel.url);
                      }}
                      className="flex w-full cursor-pointer items-center gap-3 rounded-[22px] border border-slate-200/80 bg-white/80 p-3 text-left transition hover:-translate-y-0.5 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 active:translate-y-0 dark:border-slate-800 dark:bg-slate-950/80"
                    >
                      <ChannelAvatar src={channel.thumbnailUrl} name={channel.title} className="h-11 w-11 rounded-2xl" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{channel.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{channel.handle}</p>
                      </div>
                      <BookmarkCheck className="h-4 w-4 text-emerald-500" />
                    </button>
                  ))
                )}
              </div>
            </section>
          </aside> : null}
        </main>
      </div>

      <HelpDialog isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />

      {isApiPanelOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-sm">
          <div className="h-full w-full max-w-lg border-l border-white/60 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-slate-950 dark:text-white">YouTube API key</h2>
                <p className="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-300">
                  Stored only in localStorage on this browser. No server or backend relay is used.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsApiPanelOpen(false)}
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:border-slate-300 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-slate-800 dark:text-slate-300 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-8 space-y-4">
              <label>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                  API key
                </span>
                <input
                  type="password"
                  value={apiKeyDraft}
                  onChange={(event) => setApiKeyDraft(event.target.value)}
                  placeholder="AIza..."
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:focus:bg-slate-950 dark:focus:ring-sky-500/10"
                />
              </label>

              <div className="rounded-[24px] border border-slate-200/80 bg-slate-50 p-4 text-sm leading-7 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                Public metrics come from the YouTube Data API. Like counts or comment counts may be unavailable for some
                videos, and quota limits can interrupt live fetches.
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={saveApiKey}
                  className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-slate-950 px-5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 active:translate-y-0 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
                >
                  Save key
                </button>
                <button
                  type="button"
                  onClick={clearApiKey}
                  className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white px-5 text-sm font-medium text-slate-700 transition hover:-translate-y-0.5 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 active:translate-y-0 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
                >
                  Clear key
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
