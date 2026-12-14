import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Info, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import type { ThemeColorKey } from '@/constants/colors';
import { Text } from './Text';

export type InfoLineTone = 'neutral' | 'warning' | 'danger';

export interface InfoLineProps {
  /** One sentence. Say what and what to do, in sentence case. */
  text: string;
  /** Defaults to the info mark. */
  icon?: LucideIcon;
  /** `neutral` for helper text, `warning` for what to watch, `danger` for an error tied to the content above. */
  tone?: InfoLineTone;
  testID?: string;
}

const TEXT_COLOR: Record<InfoLineTone, ThemeColorKey> = {
  neutral: 'textSecondary',
  warning: 'warning',
  danger: 'danger',
};

/** A small icon and a caption sentence: the "A 1% funding fee applies above $100." line under a field or total. */
export function InfoLine({ text, icon: Icon = Info, tone = 'neutral', testID }: InfoLineProps) {
  const { colors } = useTheme();
  const color = TEXT_COLOR[tone];

  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel={text}
      // An error that appears after an action is announced; helper text is not
      accessibilityRole={tone === 'danger' ? 'alert' : undefined}
      accessibilityLiveRegion={tone === 'danger' ? 'polite' : undefined}
      style={styles.row}
    >
      <View style={styles.icon} importantForAccessibility="no-hide-descendants">
        <Icon size={14} color={colors[color]} strokeWidth={1.75} />
      </View>
      <Text variant="caption" color={color} style={styles.text} importantForAccessibility="no">
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  // Centres the 14 pt icon on the first 14 pt caption line
  icon: { height: 14, justifyContent: 'center' },
  text: { flex: 1 },
});
