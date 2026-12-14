import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, spacing } from '@/constants/layout';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';

export type LoadMoreState = 'idle' | 'loading' | 'error' | 'offline';

export interface LoadMoreRowProps {
  state: LoadMoreState;
  onPress: () => void;
  /** What the rows are, for the spoken label: "friends", "commissions". */
  noun: string;
}

/** The last row of a paged list. A failed page keeps the rows above and offers Retry here; offline says why it waits. */
export function LoadMoreRow({ state, onPress, noun }: LoadMoreRowProps) {
  const { colors } = useTheme();

  if (state === 'offline') {
    return (
      <View accessible accessibilityLabel={`Show more ${noun}, unavailable. You're offline.`} style={styles.row}>
        <Text variant="bodyStrong" color="textSecondary" importantForAccessibility="no">
          Show more
        </Text>
        <Text variant="caption" color="textSecondary" importantForAccessibility="no">
          You&apos;re offline.
        </Text>
      </View>
    );
  }

  const failed = state === 'error';
  const label = failed ? `Couldn't load more ${noun}. Retry` : `Show more ${noun}`;

  return (
    <PressableScale
      accessibilityLabel={state === 'loading' ? `Loading more ${noun}` : label}
      accessibilityState={{ busy: state === 'loading' }}
      disabled={state === 'loading'}
      onPress={onPress}
      contentStyle={styles.row}
    >
      {state === 'loading' ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <>
          <Text variant="bodyStrong" color="primaryLight" importantForAccessibility="no">
            {failed ? "Couldn't load more. Retry" : 'Show more'}
          </Text>
          {failed ? null : <ChevronRight size={18} color={colors.primaryLight} strokeWidth={1.75} />}
        </>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: layout.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.cardPadding,
    gap: spacing.sm,
  },
});
