import { buildVideoMetrics } from './scoring';
import type { BaseVideoSignal, ChannelAnalysis, ChannelProfile, ParsedChannelInput } from '../types';

const API_BASE = 'https://www.googleapis.com/youtube/v3';

interface YouTubeResponse<T> {
  items?: T[];
  nextPageToken?: string;
  error?: {
    code: number;
    message: string;
    errors?: Array<{ reason?: string; message?: string }>;
  };
}

interface ChannelItem {
  id: string;
  snippet: {
    title: string;
    description: string;
    customUrl?: string;
    thumbnails?: {
      high?: { url: string };
      medium?: { url: string };
      default?: { url: string };
    };
  };
  statistics?: {
    subscriberCount?: string;
    viewCount?: string;
    videoCount?: string;
  };
  contentDetails?: {
    relatedPlaylists?: {
      uploads?: string;
    };
  };
}

interface SearchItem {
  snippet: {
    channelId: string;
  };
}

interface PlaylistItem {
  contentDetails?: {
    videoId?: string;
  };
}

interface VideoItem {
  id: string;
  snippet: {
    title: string;
    publishedAt: string;
    thumbnails?: {
      maxres?: { url: string };
      high?: { url: string };
      medium?: { url: string };
    };
  };
  statistics?: {
    viewCount?: string;
    likeCount?: string;
    commentCount?: string;
  };
  contentDetails?: {
    duration?: string;
  };
}

const toDurationLabel = (isoDuration?: string) => {
  if (!isoDuration) return 'n/a';

  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 'n/a';

  const [, hours = '0', minutes = '0', seconds = '0'] = match;
  const pieces = [Number(hours), Number(minutes), Number(seconds)];

  if (pieces[0] > 0) {
    return pieces.map((part) => String(part).padStart(2, '0')).join(':');
  }

  return pieces.slice(1).map((part) => String(part).padStart(2, '0')).join(':');
};

const request = async <T>(path: string, apiKey: string, params: Record<string, string>) => {
  const url = new URL(`${API_BASE}/${path}`);
  url.searchParams.set('key', apiKey);

  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });

  const response = await fetch(url.toString());
  const data = (await response.json()) as YouTubeResponse<T>;

  if (!response.ok || data.error) {
    const errorReason = data.error?.errors?.[0]?.reason;
    const suffix =
      errorReason === 'quotaExceeded'
        ? 'YouTube quota was exceeded.'
        : errorReason === 'keyInvalid'
          ? 'The API key appears invalid.'
          : data.error?.message ?? 'YouTube API request failed.';
    throw new Error(suffix);
  }

  return data;
};

export const parseChannelInput = (input: string): ParsedChannelInput | null => {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^UC[\w-]{20,}$/.test(trimmed)) {
    return {
      rawInput: trimmed,
      kind: 'channelId',
      value: trimmed,
      normalizedUrl: `https://www.youtube.com/channel/${trimmed}`,
    };
  }

  if (trimmed.startsWith('@')) {
    return {
      rawInput: trimmed,
      kind: 'handle',
      value: trimmed.slice(1),
      normalizedUrl: `https://www.youtube.com/${trimmed}`,
    };
  }

  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(withProtocol);
    const path = url.pathname.replace(/\/+$/, '');
    const segments = path.split('/').filter(Boolean);

    if (!url.hostname.includes('youtube.com')) {
      return {
        rawInput: trimmed,
        kind: 'search',
        value: trimmed,
      };
    }

    if (segments[0] === 'channel' && segments[1]) {
      return {
        rawInput: trimmed,
        kind: 'channelId',
        value: segments[1],
        normalizedUrl: `https://www.youtube.com/channel/${segments[1]}`,
      };
    }

    if (segments[0] === 'user' && segments[1]) {
      return {
        rawInput: trimmed,
        kind: 'username',
        value: segments[1],
        normalizedUrl: `https://www.youtube.com/user/${segments[1]}`,
      };
    }

    if (segments[0]?.startsWith('@')) {
      return {
        rawInput: trimmed,
        kind: 'handle',
        value: segments[0].slice(1),
        normalizedUrl: `https://www.youtube.com/${segments[0]}`,
      };
    }

    if (segments[0] === 'c' && segments[1]) {
      return {
        rawInput: trimmed,
        kind: 'custom',
        value: segments[1],
        normalizedUrl: `https://www.youtube.com/c/${segments[1]}`,
      };
    }
  } catch {
    return {
      rawInput: trimmed,
      kind: 'search',
      value: trimmed,
    };
  }

  return {
    rawInput: trimmed,
    kind: 'search',
    value: trimmed,
  };
};

const resolveChannelItem = async (parsed: ParsedChannelInput, apiKey: string) => {
  const channelLookup = async (params: Record<string, string>) => {
    const response = await request<ChannelItem>('channels', apiKey, {
      part: 'snippet,statistics,contentDetails',
      ...params,
    });

    const item = response.items?.[0];
    if (!item) throw new Error('No YouTube channel was found for that input.');
    return item;
  };

  if (parsed.kind === 'channelId') {
    return channelLookup({ id: parsed.value });
  }

  if (parsed.kind === 'username') {
    return channelLookup({ forUsername: parsed.value });
  }

  const search = await request<SearchItem>('search', apiKey, {
    part: 'snippet',
    type: 'channel',
    maxResults: '1',
    q: parsed.value,
  });
  const channelId = search.items?.[0]?.snippet.channelId;
  if (!channelId) throw new Error('No matching public YouTube channel was found.');

  return channelLookup({ id: channelId });
};

const fetchUploads = async (playlistId: string, apiKey: string) => {
  const videoIds: string[] = [];
  let pageToken = '';

  for (let index = 0; index < 2; index += 1) {
    const response = await request<PlaylistItem>('playlistItems', apiKey, {
      part: 'contentDetails',
      maxResults: '25',
      playlistId,
      ...(pageToken ? { pageToken } : {}),
    });

    const batchIds =
      response.items?.map((item) => item.contentDetails?.videoId).filter((value): value is string => Boolean(value)) ?? [];

    videoIds.push(...batchIds);

    if (!response.nextPageToken) break;
    pageToken = response.nextPageToken;
  }

  return Array.from(new Set(videoIds));
};

const fetchVideos = async (videoIds: string[], apiKey: string): Promise<BaseVideoSignal[]> => {
  const chunks = [];
  for (let index = 0; index < videoIds.length; index += 25) {
    chunks.push(videoIds.slice(index, index + 25));
  }

  const videos = await Promise.all(
    chunks.map(async (chunk) => {
      const response = await request<VideoItem>('videos', apiKey, {
        part: 'snippet,statistics,contentDetails',
        id: chunk.join(','),
      });

      return (
        response.items?.map((item) => ({
          id: item.id,
          title: item.snippet.title,
          thumbnailUrl:
            item.snippet.thumbnails?.maxres?.url ??
            item.snippet.thumbnails?.high?.url ??
            item.snippet.thumbnails?.medium?.url ??
            '',
          publishedAt: item.snippet.publishedAt,
          duration: toDurationLabel(item.contentDetails?.duration),
          views: Number(item.statistics?.viewCount ?? 0),
          likes: Number(item.statistics?.likeCount ?? 0),
          comments: Number(item.statistics?.commentCount ?? 0),
        })) ?? []
      );
    }),
  );

  return videos.flat();
};

export const fetchYouTubeChannelAnalysis = async (input: string, apiKey: string): Promise<ChannelAnalysis> => {
  const parsed = parseChannelInput(input);
  if (!parsed) throw new Error('Enter a valid YouTube channel URL, handle, or channel ID.');

  const channelItem = await resolveChannelItem(parsed, apiKey);
  const uploadsPlaylistId = channelItem.contentDetails?.relatedPlaylists?.uploads;

  if (!uploadsPlaylistId) {
    throw new Error('This public channel does not expose an uploads playlist.');
  }

  const profile: ChannelProfile = {
    id: channelItem.id,
    title: channelItem.snippet.title,
    handle: channelItem.snippet.customUrl ? `@${channelItem.snippet.customUrl.replace(/^@/, '')}` : `@${channelItem.id.slice(-6).toLowerCase()}`,
    description: channelItem.snippet.description,
    thumbnailUrl:
      channelItem.snippet.thumbnails?.high?.url ??
      channelItem.snippet.thumbnails?.medium?.url ??
      channelItem.snippet.thumbnails?.default?.url ??
      '',
    subscribers: Number(channelItem.statistics?.subscriberCount ?? 0),
    totalViews: Number(channelItem.statistics?.viewCount ?? 0),
    videoCount: Number(channelItem.statistics?.videoCount ?? 0),
    url: parsed.normalizedUrl ?? `https://www.youtube.com/channel/${channelItem.id}`,
  };

  const videoIds = await fetchUploads(uploadsPlaylistId, apiKey);
  const videoSignals = await fetchVideos(videoIds.slice(0, 40), apiKey);

  return {
    channel: profile,
    videos: buildVideoMetrics(videoSignals),
    source: 'youtube',
    sourceLabel: 'Live YouTube data',
    fetchedAt: new Date().toISOString(),
    query: input,
  };
};
