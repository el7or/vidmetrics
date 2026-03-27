import clsx from 'clsx';

export const cn = (...values: Array<string | false | null | undefined>) => clsx(values);

export const formatCompactNumber = (value: number) =>
  new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: value >= 1000 ? 1 : 0,
  }).format(value);

export const formatInteger = (value: number) => new Intl.NumberFormat('en-US').format(value);

export const formatPercent = (value: number, digits = 1) => `${value.toFixed(digits)}%`;

export const formatDate = (value: string) =>
  new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value));

export const formatDateTime = (value: string) =>
  new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));

export const formatDaysAgo = (days: number) => {
  if (days <= 0) return 'Today';
  if (days === 1) return '1 day ago';
  return `${days} days ago`;
};

export const formatDurationLabel = (duration: string) => duration || 'n/a';
