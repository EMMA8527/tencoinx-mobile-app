import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { radii, spacing } from '@/constants/layout';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { MessageBubble, OutgoingBubble } from './MessageBubble';
import type { TicketMessage } from './supportModel';
import { groupMessagesByDay } from './supportFormat';
import type { Outgoing } from './ticketRules';

/** How many messages are drawn at first, and how many more each "Show earlier messages" adds. */
export const MESSAGE_WINDOW = 100;

export interface ConversationTimelineProps {
  /** Oldest first. */
  messages: readonly TicketMessage[];
  /** How many of the newest messages to draw. */
  shown: number;
  onShowEarlier: () => void;
  unsent: readonly Outgoing[];
  sending: ReadonlySet<string>;
  onRetry: (key: string) => void;
  onRemove: (key: string) => void;
  now: number;
}

/**
 * The messages, oldest to newest, under a line for each day. The newest `shown` are drawn: a long conversation is not
 * laid out whole. Messages the server has not confirmed follow, each marked as sending or not sent.
 */
export function ConversationTimeline({ messages, shown, onShowEarlier, unsent, sending, onRetry, onRemove, now }: ConversationTimelineProps) {
  const { colors } = useTheme();
  const hidden = Math.max(0, messages.length - shown);
  const days = useMemo(() => groupMessagesByDay(messages.slice(hidden), now), [messages, hidden, now]);
  const last = messages[messages.length - 1];

  return (
    <View style={styles.stack} testID="conversation-timeline">
      {hidden > 0 ? (
        <Button
          label="Show earlier messages"
          variant="secondary"
          onPress={onShowEarlier}
          accessibilityLabel={`Show earlier messages, ${hidden} more`}
          testID="conversation-earlier"
        />
      ) : null}
      {days.map((day) => (
        <View key={day.key} style={styles.day}>
          <View style={[styles.dayLabel, { backgroundColor: colors.surfaceLight }]} accessible accessibilityRole="header" accessibilityLabel={day.label}>
            <Text variant="captionStrong" color="textSecondary" importantForAccessibility="no">
              {day.label}
            </Text>
          </View>
          {day.items.map((message, index) => (
            <MessageBubble
              key={message.id}
              from={message.from}
              text={message.text}
              createdAt={message.createdAt}
              showSender={index === 0 || day.items[index - 1].from !== message.from}
              testID={`message-${message.id}`}
            />
          ))}
        </View>
      ))}
      {unsent.length > 0 ? (
        <View style={styles.day}>
          {unsent.map((item, index) => (
            <OutgoingBubble
              key={item.key}
              text={item.text}
              sending={sending.has(item.key)}
              problem={item.problem}
              showSender={index === 0 && last?.from !== 'CUSTOMER'}
              onRetry={() => onRetry(item.key)}
              onRemove={() => onRemove(item.key)}
              testID={`unsent-${item.key}`}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** The conversation's shape while it loads: the same bubbles, alternating sides. */
export function ConversationSkeleton() {
  return (
    <View style={styles.stack} accessible accessibilityLabel="Loading conversation" accessibilityRole="progressbar" testID="conversation-skeleton">
      <Skeleton width="72%" height={64} radius={radii.card} style={styles.theirs} />
      <Skeleton width="58%" height={44} radius={radii.card} style={styles.mine} />
      <Skeleton width="80%" height={92} radius={radii.card} style={styles.theirs} />
      <Skeleton width="46%" height={44} radius={radii.card} style={styles.mine} />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.lg },
  day: { gap: spacing.md },
  dayLabel: { alignSelf: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radii.full },
  mine: { alignSelf: 'flex-end' },
  theirs: { alignSelf: 'flex-start' },
});
