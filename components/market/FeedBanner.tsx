import React from 'react';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { formatClock } from '@/utils/market';

export interface FeedBannerProps {
  /** The feed's last error; `null` when the last request worked. */
  error: unknown;
  offline: boolean;
  /** Whether last-good rows are on screen under the banner. */
  hasData: boolean;
  /** When the rows on screen were fetched, in epoch milliseconds. */
  updatedAt: number;
  onRetry: () => void;
}

/** What went wrong with the market feed and how to fix it, above the last good rows. Renders nothing when all is well. */
export function FeedBanner({ error, offline, hasData, updatedAt, onRetry }: FeedBannerProps) {
  if (offline) {
    return (
      <ErrorBanner
        tone="offline"
        message={hasData ? "You're offline. Prices may be out of date." : "You're offline. Reconnect to see prices."}
      />
    );
  }
  if (error === null || error === undefined) return null;
  return (
    <ErrorBanner
      message={
        hasData && updatedAt > 0
          ? `Prices didn't refresh. Showing prices from ${formatClock(updatedAt)}. Check your connection, then try again.`
          : "Couldn't load prices. Check your connection, then try again."
      }
      onRetry={onRetry}
    />
  );
}
