import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '@/constants/layout';
import { Card } from '@/components/ui/Card';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Text } from '@/components/ui/Text';
import { TransactionRow } from '@/components/ui/TransactionRow';
import type { StatusChipProps } from '@/components/ui/StatusChip';
import { formatSignedMoney, formatWhen } from './cardFormat';
import type { CardActivityItem, CardActivityStatus } from './types';

const STATUS: Record<CardActivityStatus, StatusChipProps | undefined> = {
  completed: undefined,
  pending: { label: 'Pending', tone: 'warning' },
  declined: { label: 'Declined', tone: 'danger' },
};

export interface CardActivityProps {
  items: readonly CardActivityItem[] | undefined;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
}

/** The latest movements on the selected card. A declined payment greys its amount: nothing moved. */
export function CardActivity({ items, loading, failed, onRetry }: CardActivityProps) {
  return (
    <View style={styles.wrap}>
      <SectionHeader title="Recent activity" />
      {failed ? (
        <ErrorBanner message="This card's activity didn't load. Check your connection, then try again." onRetry={onRetry} />
      ) : null}
      {loading ? (
        <ListSkeleton rows={3} />
      ) : items === undefined ? null : items.length === 0 ? (
        <Card style={styles.empty}>
          <Text variant="body" color="textSecondary" align="center">
            No activity on this card yet.
          </Text>
        </Card>
      ) : (
        <ListGroup>
          {items.map((item) => (
            <TransactionRow
              key={item.id}
              direction={item.direction}
              title={item.title}
              time={formatWhen(item.occurredAt, true)}
              amount={formatSignedMoney(item.direction, item.amount) ?? '–'}
              status={STATUS[item.status]}
            />
          ))}
        </ListGroup>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  empty: { padding: spacing.lg },
});
