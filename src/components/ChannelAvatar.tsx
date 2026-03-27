import { useMemo, useState } from 'react';
import { cn } from '../lib/format';

interface ChannelAvatarProps {
  src: string;
  name: string;
  className?: string;
  fallbackClassName?: string;
}

export const ChannelAvatar = ({ src, name, className, fallbackClassName }: ChannelAvatarProps) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  const initials = useMemo(
    () =>
      name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
    [name],
  );

  const showFallback = !src || hasError;

  return (
    <div className={cn('relative overflow-hidden bg-slate-200/80 dark:bg-slate-800/80', className)}>
      {!showFallback && !isLoaded && <div className="absolute inset-0 animate-pulse bg-slate-200/90 dark:bg-slate-800/90" />}

      {showFallback ? (
        <div
          className={cn(
            'flex h-full w-full items-center justify-center bg-gradient-to-br from-sky-500 to-teal-500 text-sm font-semibold text-white',
            fallbackClassName,
          )}
        >
          {initials}
        </div>
      ) : (
        <img
          src={src}
          alt={name}
          onLoad={() => setIsLoaded(true)}
          onError={() => setHasError(true)}
          className={cn('h-full w-full object-cover transition-opacity duration-300', isLoaded ? 'opacity-100' : 'opacity-0')}
        />
      )}
    </div>
  );
};
