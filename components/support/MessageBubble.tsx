import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AlertCircle, Clock } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { STAFF_NAME } from './supportModel';
import { timeOfDay } from './supportFormat';

/** What the sender line says. The customer's own side is "You"; staff have no name. */
export const senderName = (from: 'CUSTOMER' | 'STAFF'): string => (from === 'CUSTOMER' ? 'You' : STAFF_NAME);

interface BubbleProps {
  from: 'CUSTOMER' | 'STAFF';
  text: string;
  /** Names the sender above the bubble. Only the first of a run by the same sender does. */
  showSender: boolean;
  /** The line under the bubble: the time, or what is wrong. */
  footer: React.ReactNode;
  /** The whole bubble read in one go: sender, text and what the line under it says. */
  accessibilityLabel: string;
  failed?: boolean;
  dimmed?: boolean;
  children?: React.ReactNode;
  testID?: string;
}

function Bubble({ from, text, showSender, footer, accessibilityLabel, failed = false, dimmed = false, children, testID }: BubbleProps) {
  const { colors } = useTheme();
  const mine = from === 'CUSTOMER';
  return (
    <View style={[styles.line, mine ? styles.mine : styles.theirs, dimmed ? styles.dimmed : null]} testID={testID}>
      {showSender ? (
        <Text variant="captionStrong" color="textSecondary" style={styles.sender} importantForAccessibility="no">
          {senderName(from)}
        </Text>
      ) : null}
      <View
        accessible
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.bubble,
          {
            backgroundColor: mine ? colors.primarySoft : colors.surface,
            borderColor: failed ? colors.danger : mine ? colors.primaryBorder : colors.border,
          },
        ]}
      >
        {/* Selectable so a reference or an address in an answer can be copied */}
        <Text selectable importantForAccessibility="no">
          {text}
        </Text>
      </View>
      <View style={styles.footer}>{footer}</View>
      {children}
    </View>
  );
}

export interface MessageBubbleProps {
  from: 'CUSTOMER' | 'STAFF';
  text: string;
  createdAt: number;
  showSender: boolean;
  testID?: string;
}

/** A message the server holds. Customer on the right with the gold wash, support on the left on a plain card. */
export function MessageBubble({ from, text, createdAt, showSender, testID }: MessageBubbleProps) {
  const time = timeOfDay(createdAt);
  return (
    <Bubble
      from={from}
      text={text}
      showSender={showSender}
      testID={testID}
      accessibilityLabel={`${senderName(from)}, ${time}. ${text}`}
      footer={
        <Text variant="caption" color="textSecondary" tabular importantForAccessibility="no">
          {time}
        </Text>
      }
    />
  );
}

export interface OutgoingBubbleProps {
  text: string;
  sending: boolean;
  /** Why it did not go, in the server's words. Null when no answer came. */
  problem: string | null;
  showSender: boolean;
  onRetry: () => void;
  onRemove: () => void;
  testID?: string;
}

const NO_ANSWER = "We didn't hear back, so it may have gone through. Trying again won't send it twice.";

/** A message of the customer's that the server has not confirmed: sending, or not sent, with its text kept. */
export function OutgoingBubble({ text, sending, problem, showSender, onRetry, onRemove, testID }: OutgoingBubbleProps) {
  const { colors } = useTheme();
  const reason = problem ?? NO_ANSWER;
  const spoken = sending ? 'Sending' : `Not sent. ${reason}`;
  return (
    <Bubble
      from="CUSTOMER"
      text={text}
      showSender={showSender}
      failed={!sending}
      dimmed={sending}
      testID={testID}
      accessibilityLabel={`You. ${text}. ${spoken}`}
      footer={
        sending ? (
          <View style={styles.status}>
            <Clock size={12} color={colors.textSecondary} strokeWidth={1.75} />
            <Text variant="caption" color="textSecondary" importantForAccessibility="no">
              Sending
            </Text>
          </View>
        ) : (
          <View style={styles.status}>
            <AlertCircle size={12} color={colors.danger} strokeWidth={2} />
            <Text variant="caption" color="danger" style={styles.reason} accessibilityRole="alert">
              {`Not sent. ${reason}`}
            </Text>
          </View>
        )
      }
    >
      {sending ? null : (
        <View style={styles.actions}>
          <Button label="Try again" variant="text" onPress={onRetry} accessibilityLabel="Try sending this message again" testID={testID ? `${testID}-retry` : undefined} />
          <Button label="Remove" variant="text" onPress={onRemove} accessibilityLabel="Remove this message" testID={testID ? `${testID}-remove` : undefined} />
        </View>
      )}
    </Bubble>
  );
}

const styles = StyleSheet.create({
  line: { maxWidth: '88%', gap: 4 },
  mine: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  theirs: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  dimmed: { opacity: 0.7 },
  sender: { paddingHorizontal: spacing.xs },
  bubble: {
    borderWidth: layout.hairline,
    borderRadius: radii.card,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: layout.cardPadding,
  },
  footer: { paddingHorizontal: spacing.xs },
  status: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  reason: { flexShrink: 1 },
  actions: { flexDirection: 'row', gap: spacing.xs, marginTop: -spacing.xs },
});
