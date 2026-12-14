import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronRight, MessageCircle } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { IconWell } from '@/components/ui/IconWell';
import { PressableScale } from '@/components/ui/PressableScale';
import { StatusChip } from '@/components/ui/StatusChip';
import { Text } from '@/components/ui/Text';
import { CATEGORY_LABEL, type TicketRow } from './supportModel';
import { whenText } from './supportFormat';
import { statusView } from './ticketRules';

const DOT = 8;

export interface RequestRowProps {
  row: TicketRow;
  now: number;
  onPress: (row: TicketRow) => void;
}

/**
 * One request in the list. One with an answer not read yet has a gold icon, a bold subject, a dot and the words "New
 * answer", so it is never told apart by colour alone.
 */
export function RequestRow({ row, now, onPress }: RequestRowProps) {
  const { colors } = useTheme();
  const status = statusView(row.status);
  const when = whenText(row.lastMessageAt, now);
  const label = [row.unread ? 'New answer' : null, row.subject, row.number, CATEGORY_LABEL[row.category], status.label, when]
    .filter(Boolean)
    .join('. ');

  return (
    <PressableScale
      accessibilityLabel={label}
      accessibilityHint="Opens the conversation"
      onPress={() => onPress(row)}
      haptic={false}
      contentStyle={styles.row}
      testID={`request-${row.id}`}
    >
      <IconWell icon={MessageCircle} tone={row.unread ? 'gold' : 'neutral'} />
      <View style={styles.main}>
        <View style={styles.titleLine}>
          <Text variant={row.unread ? 'bodyStrong' : 'body'} numberOfLines={2} style={styles.title} importantForAccessibility="no">
            {row.subject}
          </Text>
          {row.unread ? (
            <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[styles.dot, { backgroundColor: colors.tint }]} />
          ) : null}
        </View>
        <Text variant="caption" color="textSecondary" numberOfLines={1} importantForAccessibility="no">
          {row.number}, {CATEGORY_LABEL[row.category]}
        </Text>
        <View style={styles.meta} importantForAccessibility="no-hide-descendants">
          <StatusChip label={status.label} tone={status.tone} />
          {row.unread ? (
            <Text variant="captionStrong" color="primaryLight">
              New answer
            </Text>
          ) : null}
          <Text variant="caption" color="textSecondary" tabular>
            {when}
          </Text>
        </View>
      </View>
      <ChevronRight size={18} color={colors.textSecondary} strokeWidth={1.75} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.listRowHeight,
    paddingVertical: spacing.md,
    paddingHorizontal: layout.cardPadding,
  },
  main: { flex: 1, minWidth: 0, gap: 3 },
  titleLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flexShrink: 1 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.sm, rowGap: 2 },
  dot: { width: DOT, height: DOT, borderRadius: radii.full },
});
