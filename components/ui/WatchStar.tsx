import React from 'react';
import { StyleSheet } from 'react-native';
import { Star } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout } from '@/constants/layout';
import { PressableScale } from './PressableScale';

export interface WatchStarProps {
  /** Whether the coin is on the watchlist. */
  watched: boolean;
  /** The coin's name, for the label: "Add Bitcoin to watchlist". */
  coinName: string;
  onToggle: () => void;
  /** 18 in table rows (the default), 22 on a coin screen. */
  size?: 18 | 22;
  testID?: string;
}

/**
 * Adds a coin to, or removes it from, the watchlist. An 18 pt star in a 44 x 44 target. Off is an outline in
 * `textSecondary`; on is a filled star in `tint`, the only gold in the row. Never green or red: gold is "mine".
 * The press scale pops are skipped with reduce motion by `PressableScale`.
 */
export function WatchStar({ watched, coinName, onToggle, size = 18, testID }: WatchStarProps) {
  const { colors } = useTheme();
  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={watched ? `Remove ${coinName} from watchlist` : `Add ${coinName} to watchlist`}
      accessibilityState={{ selected: watched }}
      onPress={onToggle}
      style={styles.target}
      contentStyle={styles.center}
    >
      <Star
        size={size}
        color={watched ? colors.tint : colors.textSecondary}
        fill={watched ? colors.tint : 'none'}
        strokeWidth={1.75}
      />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  target: { width: layout.touchTarget, height: layout.touchTarget },
  center: { width: layout.touchTarget, height: layout.touchTarget, alignItems: 'center', justifyContent: 'center' },
});
