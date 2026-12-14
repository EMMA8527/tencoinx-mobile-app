import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Check, Lock } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { ordinal, type ProgrammeFacts } from './programme';

const CIRCLE = 28;

export interface CommissionTrackProps {
  facts: ProgrammeFacts;
  /** "For each friend you refer". */
  caption: string;
  /** The worked example under the track, when there is one. */
  example: string | null;
  /** Spoken as the whole rule. */
  accessibilityLabel: string;
}

/**
 * The commission limit drawn once: one gold step for each commission a friend can earn, then a locked "after that,
 * none". It shows the rule, never a customer's progress (that is the bar on each friend's row).
 */
export function CommissionTrack({ facts, caption, example, accessibilityLabel }: CommissionTrackProps) {
  const { colors } = useTheme();
  const steps = Array.from({ length: Math.max(1, facts.perFriend) }, (_, index) => index + 1);
  const line = { backgroundColor: colors.primaryBorder };

  return (
    <Card style={styles.card}>
      <View accessible accessibilityRole="list" accessibilityLabel={accessibilityLabel}>
        <Text variant="headline" accessibilityRole="header" importantForAccessibility="no">
          Commission example
        </Text>
        <Text variant="caption" color="textSecondary" style={styles.caption} importantForAccessibility="no">
          {caption}
        </Text>
        <View style={styles.track} importantForAccessibility="no-hide-descendants">
          {steps.map((step, index) => (
            <View key={step} style={styles.step}>
              <View style={styles.circleRow}>
                <View style={[styles.line, index > 0 ? line : null]} />
                <View style={[styles.circle, { backgroundColor: colors.tint }]}>
                  <Check size={16} color={colors.onPrimary} strokeWidth={2.25} />
                </View>
                <View style={[styles.line, index < steps.length - 1 ? line : null]} />
              </View>
              <Text variant="bodyStrong" align="center">
                {ordinal(step)}
              </Text>
              <Text variant="caption" color="textSecondary" align="center">
                {`${facts.ratePercent}%`}
              </Text>
            </View>
          ))}
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={[styles.step, styles.locked]}>
            <View style={styles.circleRow}>
              <View style={[styles.circle, styles.lockedCircle, { borderColor: colors.borderStrong }]}>
                <Lock size={14} color={colors.textSecondary} strokeWidth={1.75} />
              </View>
            </View>
            <Text variant="bodyStrong" align="center" numberOfLines={2}>
              {`${ordinal(facts.perFriend + 1)} and after`}
            </Text>
            <Text variant="caption" color="textSecondary" align="center">
              No commission
            </Text>
          </View>
        </View>
        {example ? (
          <Text variant="body" color="textSecondary" style={styles.example} importantForAccessibility="no">
            {example}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: layout.cardPadding },
  caption: { marginTop: 2 },
  track: { flexDirection: 'row', alignItems: 'flex-start', marginTop: spacing.md },
  step: { flex: 1, alignItems: 'center', gap: 2 },
  locked: { flex: 1.8 },
  circleRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', height: CIRCLE, marginBottom: 6 },
  line: { flex: 1, height: 2 },
  circle: { width: CIRCLE, height: CIRCLE, borderRadius: radii.full, alignItems: 'center', justifyContent: 'center' },
  lockedCircle: { borderWidth: 1.5 },
  divider: { width: layout.hairline, alignSelf: 'stretch', marginHorizontal: spacing.xs },
  example: { marginTop: spacing.md },
});
