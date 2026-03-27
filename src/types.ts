export type DataSource = 'youtube';

export type TrendBadge = 'Breakout' | 'Rising' | 'Strong' | 'Evergreen' | 'Slow';

export type SortOption =
  | 'performance'
  | 'views'
  | 'viewsPerDay'
  | 'engagement'
  | 'newest'
  | 'oldest'
  | 'comments';

export type ViewMode = 'table' | 'cards';

export type RangeFilter = 7 | 30 | 90;

export interface ChannelProfile {
  id: string;
  title: string;
  handle: string;
  description: string;
  thumbnailUrl: string;
  subscribers: number;
  totalViews: number;
  videoCount: number;
  url: string;
}

export interface VideoMetric {
  id: string;
  title: string;
  thumbnailUrl: string;
  publishedAt: string;
  duration: string;
  views: number;
  likes: number;
  comments: number;
  viewsPerDay: number;
  engagementRate: number;
  performanceScore: number;
  trendBadge: TrendBadge;
  daysSincePublished: number;
}

export interface ChannelAnalysis {
  channel: ChannelProfile;
  videos: VideoMetric[];
  source: DataSource;
  sourceLabel: string;
  fetchedAt: string;
  note?: string;
  query: string;
}

export interface Filters {
  rangeDays: RangeFilter;
  minViews: number;
  minEngagementRate: number;
  keyword: string;
  trend: TrendBadge | 'all';
}

export interface StoredChannelReference {
  id: string;
  title: string;
  handle: string;
  thumbnailUrl: string;
  url: string;
  source: DataSource;
  savedAt: string;
}

export interface ParsedChannelInput {
  rawInput: string;
  kind: 'channelId' | 'username' | 'handle' | 'custom' | 'search';
  value: string;
  normalizedUrl?: string;
}

export interface BaseVideoSignal {
  id: string;
  title: string;
  thumbnailUrl: string;
  publishedAt: string;
  duration: string;
  views: number;
  likes: number;
  comments: number;
}
