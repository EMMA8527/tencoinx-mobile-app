import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Text } from '@/components/ui/Text';
import { TransactionRow } from '@/components/ui/TransactionRow';
import { layout } from '@/constants/layout';
import type { CoinActivity } from './coinData';

export interface ActivitySectionProps {
  symbol: string;
  items: readonly CoinActivity[];
  loading: boolean;
  error: unknown;
  offline: boolean;
  onRetry: () => void;
  onOpen: (item: CoinActivity) => void;
  onViewAll: () => void;
}

/**
 * The latest deposits, receives, sends and withdrawals of the coin, in the server's own words.
 * The heading says "transfers" because buys and sells are listed apart on the server and are not part of this.
 */
export function ActivitySection({ symbol, items, loading, error, offline, onRetry, onOpen, onViewAll }: ActivitySectionProps) {
  const hasError = error !== null && error !== undefined;
  const failed = hasError && !offline;
  return (
    <View testID="coin-activity">
      <SectionHeader title="Recent transfers" onViewAll={onViewAll} viewAllLabel="View all transactions" />
      {loading ? (
        <ListSkeleton rows={3} />
      ) : (
        <View style={styles.stack}>
          {failed ? (
            <ErrorBanner
              message={items.length > 0 ? "Couldn't refresh your transfers. Showing the last ones we got." : "Couldn't load your transfers. Check your connection, then try again."}
              onRetry={onRetry}
            />
          ) : null}
          {items.length > 0 ? (
            <ListGroup>
              {items.map((item) => (
                <TransactionRow
                  key={item.id}
                  testID={`activity-${item.id}`}
                  direction={item.direction}
                  title={item.title}
                  time={item.time}
                  amount={item.amount}
                  status={{ label: item.statusLabel, tone: item.tone }}
                  onPress={() => onOpen(item)}
                />
              ))}
            </ListGroup>
          ) : hasError ? null : (
            <Card style={styles.empty}>
              <Text variant="caption" color="textSecondary">
                {`No deposits, receives, sends or withdrawals of ${symbol} yet.`}
              </Text>
            </Card>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.stackGap },
  empty: { padding: layout.cardPadding },
});
