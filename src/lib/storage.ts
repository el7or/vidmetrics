export const storageKeys = {
  apiKey: 'vidmetrics.apiKey',
  recentChannels: 'vidmetrics.recentChannels',
  favoriteChannels: 'vidmetrics.favoriteChannels',
  sortOption: 'vidmetrics.sortOption',
  filters: 'vidmetrics.filters',
  darkMode: 'vidmetrics.darkMode',
  viewMode: 'vidmetrics.viewMode',
  lastAnalysis: 'vidmetrics.lastAnalysis',
} as const;

const isBrowser = typeof window !== 'undefined';

export const readStorage = <T>(key: string, fallback: T): T => {
  if (!isBrowser) return fallback;

  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

export const writeStorage = <T>(key: string, value: T) => {
  if (!isBrowser) return;

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore localStorage write failures to keep the UI responsive.
  }
};

export const removeStorage = (key: string) => {
  if (!isBrowser) return;

  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore localStorage write failures to keep the UI responsive.
  }
};
