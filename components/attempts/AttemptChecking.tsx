import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { DetailRows, type DetailItem } from '@/components/ui/DetailRows';
import { ResultState } from '@/components/ui/ResultState';
import { spacing } from '@/constants/layout';

const TIME: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' };

export interface AttemptCheckingProps {
  testID: string;
  /** "send", "withdrawal", "transfer" */
  noun: string;
  /** Already formatted, with its currency. */
  amount: string;
  rows: DetailItem[];
  sentAt: number;
  /** What the server said about a later try, or anything else to know before trying again. */
  note?: string;
  /** Asks for the PIN and sends the same attempt, with the same key. */
  onRetry: () => void;
  onViewTransactions: () => void;
  /** Leaves this one open and starts another. */
  onStartAnother: () => void;
}

/**
 * No answer came. Never called failed: the same key finds the movement if it went through, and makes it if it did not.
 * The date matters: after a restart this may be days old, and trying again can still send it.
 */
export function AttemptChecking({ testID, noun, amount, rows, sentAt, note, onRetry, onViewTransactions, onStartAnother }: AttemptCheckingProps) {
  return (
    <ResultState
      testID={testID}
      status="pending"
      title={`We're checking your ${noun}`}
      amount={amount}
      body={`${note ?? "We didn't get an answer, so it may have gone through."} Look in your transactions first. If it isn't there, trying again sends it now. It can't go out twice.`}
      primary={{ label: 'Try again', onPress: onRetry }}
      secondary={{ label: 'View transactions', onPress: onViewTransactions }}
    >
      <View style={styles.details}>
        <DetailRows rows={[...rows, { label: 'Last tried', value: new Date(sentAt).toLocaleString('en-GB', TIME) }]} />
        <Button label={`Start another ${noun}`} variant="text" onPress={onStartAnother} style={styles.another} testID={`${testID}-another`} />
      </View>
    </ResultState>
  );
}

const styles = StyleSheet.create({
  details: { gap: spacing.sm },
  another: { alignSelf: 'center' },
});
