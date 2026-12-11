import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout } from '@/constants/layout';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export interface CheckboxProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** What a screen reader says for the row, as plain text ("I agree to the TENCOINX Terms and Conditions"). */
  accessibilityLabel: string;
  /** The visible label. May hold nested links; wrap those in `Text` with their own `onPress`. */
  children: React.ReactNode;
  /** Names the cause and the fix. Turns the box `danger`. */
  error?: string;
  testID?: string;
}

/**
 * A 20 pt box, radius 6, a 1.5 pt `borderStrong` edge; checked it fills with `tint` and shows the check in `onPrimary`.
 * The whole row is the hit area, at least 44 tall.
 */
export function Checkbox({ checked, onChange, accessibilityLabel, children, error, testID }: CheckboxProps) {
  const { colors } = useTheme();

  return (
    <View>
      <PressableScale
        testID={testID}
        accessibilityRole="checkbox"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ checked }}
        aria-invalid={error ? true : undefined}
        onPress={() => onChange(!checked)}
        haptic={false}
        contentStyle={styles.row}
      >
        <View
          style={[
            styles.box,
            {
              backgroundColor: checked ? colors.tint : colors.inputBg,
              borderColor: error ? colors.danger : checked ? colors.tint : colors.borderStrong,
            },
          ]}
        >
          {checked ? <Check size={14} color={colors.onPrimary} strokeWidth={3} /> : null}
        </View>
        <Text variant="body" style={styles.label}>
          {children}
        </Text>
      </PressableScale>
      {error ? (
        <Text variant="caption" color="danger" accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: layout.touchTarget },
  box: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1 },
  // Lines up under the label, past the 20 pt box and its 10 pt gap
  error: { paddingLeft: 30, marginTop: -6, marginBottom: 4 },
});
