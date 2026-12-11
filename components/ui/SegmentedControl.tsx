import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';
import { GoldWash } from './GoldWash';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export interface Segment<T extends string> {
  value: T;
  /** On screen: lower case for periods ("24h"), sentence case for tabs. */
  label: string;
  /** Screen-reader name when the label is short: "24 hours". Defaults to the label. */
  accessibilityLabel?: string;
  /** Shown dimmed and not selectable. Give `disabledHint` so a screen reader says why. */
  disabled?: boolean;
  disabledHint?: string;
}

export interface SegmentedControlProps<T extends string> {
  segments: readonly Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  /**
   * `radiogroup` re-queries the same list (a period). `tablist` switches to a different list below (Watchlist).
   */
  kind: 'radiogroup' | 'tablist';
  /** Names the group: "Period", "Watchlist views". */
  accessibilityLabel: string;
  testID?: string;
}

/** Two to four peer views. A `surface` track, 32 pt segments hit at 44, the selected one in the gold wash. */
export function SegmentedControl<T extends string>({
  segments,
  value,
  onChange,
  kind,
  accessibilityLabel,
  testID,
}: SegmentedControlProps<T>) {
  const { colors } = useTheme();
  const isTabs = kind === 'tablist';

  return (
    <View
      testID={testID}
      accessibilityRole={kind}
      accessibilityLabel={accessibilityLabel}
      style={[styles.track, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      {segments.map((segment) => {
        const selected = segment.value === value;
        const disabled = segment.disabled === true;
        return (
          <PressableScale
            key={segment.value}
            testID={testID ? `${testID}-${segment.value}` : undefined}
            accessibilityRole={isTabs ? 'tab' : 'radio'}
            accessibilityLabel={segment.accessibilityLabel ?? segment.label}
            accessibilityHint={disabled ? segment.disabledHint : undefined}
            accessibilityState={{ ...(isTabs ? { selected } : { checked: selected }), disabled }}
            // Press does nothing when disabled, but the segment stays focusable so its hint is read
            onPress={disabled ? () => undefined : () => onChange(segment.value)}
            haptic={!disabled}
            hitSlop={{ top: 6, bottom: 6 }}
            style={styles.slot}
            contentStyle={[
              styles.segment,
              selected
                ? { backgroundColor: colors.surface, borderColor: colors.primaryBorder, borderWidth: layout.hairline }
                : null,
              disabled ? styles.disabled : null,
            ]}
          >
            {selected ? <GoldWash /> : null}
            <Text variant="bodyStrong" color={selected ? 'primaryLight' : 'textSecondary'} numberOfLines={1}>
              {segment.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: 2,
    borderRadius: radii.headerButton,
    borderWidth: layout.hairline,
  },
  slot: { flex: 1, minWidth: layout.touchTarget },
  segment: {
    height: layout.chipHeight,
    // The track's radius less its padding, so the selected segment follows the track's curve
    borderRadius: radii.headerButton - 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.4 },
});
