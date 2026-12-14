import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import type { ThemeColors } from '@/constants/colors';
import { radii } from '@/constants/layout';

export type IconWellTone = 'neutral' | 'gold' | 'success' | 'danger';
export type IconWellSize = 'sm' | 'md' | 'lg';

export interface IconWellProps {
  icon: LucideIcon;
  /** `neutral`: grey icon on `surfaceLight` (the default in lists). `gold`: an action. `success` / `danger`: an outcome, never decoration. */
  tone?: IconWellTone;
  /** `sm` 24, `md` 32 (list rows), `lg` 40. */
  size?: IconWellSize;
  style?: StyleProp<ViewStyle>;
}

const SIZES: Record<IconWellSize, { box: number; icon: number }> = {
  sm: { box: 24, icon: 14 },
  md: { box: 32, icon: 18 },
  lg: { box: 40, icon: 20 },
};

function toneColors(colors: ThemeColors, tone: IconWellTone): { fill: string; icon: string } {
  switch (tone) {
    case 'neutral':
      // `textSecondary`, not `textMuted`: muted fails AA on `surfaceLight` (DESIGN.md 3.1)
      return { fill: colors.surfaceLight, icon: colors.textSecondary };
    case 'gold':
      return { fill: colors.primarySoft, icon: colors.tint };
    case 'success':
      return { fill: colors.successSoft, icon: colors.success };
    case 'danger':
      return { fill: colors.dangerSoft, icon: colors.danger };
  }
}

/** A round well holding one icon. Decorative: whatever it sits in carries the spoken label. */
export function IconWell({ icon: Icon, tone = 'neutral', size = 'md', style }: IconWellProps) {
  const { colors } = useTheme();
  const { box, icon } = SIZES[size];
  const palette = toneColors(colors, tone);

  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[styles.well, { width: box, height: box, backgroundColor: palette.fill }, style]}
    >
      <Icon size={icon} color={palette.icon} strokeWidth={1.75} />
    </View>
  );
}

const styles = StyleSheet.create({
  well: { borderRadius: radii.full, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
});
