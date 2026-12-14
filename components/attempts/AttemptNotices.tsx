import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Clock } from 'lucide-react-native';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { spacing } from '@/constants/layout';
import type { OpenAttempt } from './attemptRules';

export interface AttemptNoticesProps<T extends OpenAttempt> {
  open: readonly T[];
  /** "send", "withdrawal" */
  noun: string;
  /** "10 USDT to TJRa...RTv8" */
  describe: (attempt: T) => string;
  onCheck: (attempt: T) => void;
}

/** Above the form while the customer starts another one: each request that still has no answer, one tap from its check. */
export function AttemptNotices<T extends OpenAttempt>({ open, noun, describe, onCheck }: AttemptNoticesProps<T>) {
  if (open.length === 0) return null;
  return (
    <View style={styles.list}>
      {open.map((attempt) => (
        <NoticeCard
          key={attempt.key}
          testID="open-attempt"
          icon={Clock}
          title={`A ${noun} has no answer yet`}
          body={`${describe(attempt)}. Tap to check it.`}
          onPress={() => onCheck(attempt)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ list: { gap: spacing.sm } });
