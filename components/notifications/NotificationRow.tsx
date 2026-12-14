import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Bell, ChevronRight, MessageCircle, ShieldCheck, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { IconWell } from '@/components/ui/IconWell';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { timeOfDay, type NotificationKind } from './notificationModel';
import type { FeedItem } from './useNotificationFeed';

const ICONS: Record<NotificationKind, LucideIcon> = {
  moneyIn: ArrowDownLeft,
  moneyOut: ArrowUpRight,
  trade: ArrowLeftRight,
  identity: ShieldCheck,
  support: MessageCircle,
  general: Bell,
};

const DOT = 8;

export interface NotificationRowProps {
  item: FeedItem;
  onPress: (item: FeedItem) => void;
}

/**
 * One notification: an icon, the title, up to two lines of text and the time. Unread ones have a gold icon well, a gold
 * dot and a bold title, so the difference is never colour alone. A row that opens something shows a chevron.
 */
export function NotificationRow({ item, onPress }: NotificationRowProps) {
  const { colors } = useTheme();
  const time = timeOfDay(item.createdAt);
  const opens = item.target !== null;
  const label = [item.read ? null : 'Unread', item.title, item.body, time].filter(Boolean).join('. ');

  return (
    <PressableScale
      accessibilityLabel={label}
      accessibilityHint={opens ? 'Opens what this is about' : 'Marks it as read'}
      onPress={() => onPress(item)}
      haptic={false}
      contentStyle={styles.row}
      testID={`notification-${item.id}`}
    >
      <IconWell icon={ICONS[item.kind]} tone={item.read ? 'neutral' : 'gold'} />
      <View style={styles.main}>
        <View style={styles.titleLine}>
          <Text variant={item.read ? 'body' : 'bodyStrong'} numberOfLines={2} style={styles.title} importantForAccessibility="no">
            {item.title}
          </Text>
          {item.read ? null : (
            <View
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
              style={[styles.dot, { backgroundColor: colors.tint }]}
            />
          )}
        </View>
        {item.body ? (
          <Text variant="caption" color="textSecondary" numberOfLines={2} importantForAccessibility="no">
            {item.body}
          </Text>
        ) : null}
        <Text variant="caption" color="textSecondary" tabular importantForAccessibility="no">
          {time}
        </Text>
      </View>
      {opens ? (
        <View style={styles.chevron}>
          <ChevronRight size={18} color={colors.textSecondary} strokeWidth={1.75} />
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    minHeight: layout.listRowHeight,
    paddingVertical: spacing.md,
    paddingHorizontal: layout.cardPadding,
  },
  main: { flex: 1, minWidth: 0, gap: 2 },
  titleLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flexShrink: 1 },
  chevron: { alignSelf: 'center' },
  dot: { width: DOT, height: DOT, borderRadius: radii.full },
});
