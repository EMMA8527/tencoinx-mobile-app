import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useOffline } from '@/hooks/useOffline';
import { ErrorBanner } from './ErrorBanner';

export interface OfflineBannerProps {
  /** The error of the screen's main query. On a phone this is the only offline signal, so always pass it. */
  error: unknown;
  /** Says what may be stale. */
  message?: string;
  style?: StyleProp<ViewStyle>;
}

/** The slim offline banner under the header; nothing while online. Disable money actions with the same reason. */
export function OfflineBanner({
  error,
  message = "You're offline. Balances may be out of date.",
  style,
}: OfflineBannerProps) {
  const offline = useOffline(error);
  if (!offline) return null;
  return (
    <View style={style}>
      <ErrorBanner tone="offline" message={message} />
    </View>
  );
}
