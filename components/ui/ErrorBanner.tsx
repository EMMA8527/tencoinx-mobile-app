import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AlertCircle, WifiOff } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { radii } from '@/constants/layout';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export interface ErrorBannerProps {
  /** Name the cause and the fix; never apologise. */
  message: string;
  /** `error`: `dangerSoft` banner with Retry. `offline`: slim, quiet banner, no retry. */
  tone?: 'error' | 'offline';
  onRetry?: () => void;
  retryLabel?: string;
}

/** Sits above the cached data it refers to; the data stays on screen. */
export function ErrorBanner({ message, tone = 'error', onRetry, retryLabel = 'Retry' }: ErrorBannerProps) {
  const { colors } = useTheme();
  const isOffline = tone === 'offline';
  const Icon = isOffline ? WifiOff : AlertCircle;
  const accent = isOffline ? colors.textSecondary : colors.danger;

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[
        styles.banner,
        isOffline
          ? { backgroundColor: colors.surfaceLight, borderColor: colors.border }
          : { backgroundColor: colors.dangerSoft, borderColor: 'transparent' },
      ]}
    >
      <Icon size={18} color={accent} strokeWidth={1.75} />
      <Text variant="caption" style={styles.message} color={isOffline ? 'textSecondary' : 'text'}>
        {message}
      </Text>
      {!isOffline && onRetry ? (
        <PressableScale accessibilityLabel={retryLabel} onPress={onRetry} style={styles.retry}>
          <Text variant="bodyStrong" color="primaryLight">
            {retryLabel}
          </Text>
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 4,
    borderRadius: radii.tile,
    borderWidth: 1,
  },
  message: { flex: 1 },
  retry: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
});
