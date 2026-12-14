import React, { useMemo } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { ArrowLeftRight, Receipt, SearchX, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useOffline } from '@/hooks/useOffline';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { InfoLine } from '@/components/ui/InfoLine';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import { Text } from '@/components/ui/Text';
import { TransactionRow } from '@/components/ui/TransactionRow';
import { layout, spacing } from '@/constants/layout';
import { requestErrorText } from '@/components/ui/requestError';
import { KIND_LABEL } from './filters';
import type { HistoryFeed } from './queries';
import { groupByDay, type DayGroup } from './rows';
import type { TxKind } from './types';

export interface HistoryListProps {
  kind: TxKind;
  feed: HistoryFeed;
  /** Any filter or search is on: an empty list then means "nothing matches", not "nothing yet". */
  filtered: boolean;
  /** Controls above the first day: the summary strip. */
  header?: React.ReactNode;
  onOpen: (reference: string) => void;
  onClearFilters: () => void;
  /** The one action that fills an empty tab: add money, receive crypto, buy crypto. */
  emptyAction: { label: string; onPress: () => void };
}

const EMPTY_COPY: Record<TxKind, { icon: LucideIcon; title: string; body: string }> = {
  money: { icon: Receipt, title: 'No money transactions yet', body: 'Deposits, withdrawals and transfers will show up here.' },
  crypto: { icon: Receipt, title: 'No crypto transactions yet', body: 'Deposits and withdrawals on the blockchain will show up here.' },
  trade: { icon: ArrowLeftRight, title: 'No trades yet', body: 'Your buys and sales will show up here.' },
};

const ERROR_FALLBACK = "Couldn't load your transactions. Check your connection, then try again.";
const SKELETON_ROWS = 7;

/** Day groups of transactions, loading more as the end comes near. Every state of the list is drawn here. */
export function HistoryList({ kind, feed, filtered, header, onOpen, onClearFilters, emptyAction }: HistoryListProps) {
  const { colors } = useTheme();
  const offline = useOffline(feed.error);
  const [pulling, setPulling] = React.useState(false);

  // One pass: rows are formatted once per change of data, not once per render
  const groups = useMemo(() => groupByDay(feed.txs, new Date()), [feed.txs]);
  const hasRows = feed.txs.length > 0;
  const failed = feed.error !== null && feed.error !== undefined;

  const refresh = React.useCallback(async () => {
    setPulling(true);
    try {
      await feed.refresh();
    } finally {
      setPulling(false);
    }
  }, [feed]);

  const banner = failed && !feed.moreFailed ? (
    <View style={styles.banner}>
      {offline ? (
        <ErrorBanner
          tone="offline"
          message={hasRows ? "You're offline. Showing what was loaded." : "You're offline. Reconnect to see your transactions."}
        />
      ) : (
        <ErrorBanner
          message={hasRows ? "Couldn't refresh. Showing what was loaded. Check your connection, then try again." : requestErrorText(feed.error, ERROR_FALLBACK)}
          onRetry={() => void refresh()}
        />
      )}
    </View>
  ) : null;

  let empty: React.ReactElement | null = null;
  if (feed.isLoading) {
    empty = <ListSkeleton rows={SKELETON_ROWS} testID="history-loading" />;
  } else if (!failed && !hasRows) {
    empty = filtered ? (
      <EmptyState
        icon={SearchX}
        title="No transactions match"
        body={`Nothing in ${KIND_LABEL[kind].toLowerCase()} fits these filters. Try a different one.`}
        actionLabel="Clear filters"
        onAction={onClearFilters}
      />
    ) : (
      <EmptyState
        icon={EMPTY_COPY[kind].icon}
        title={EMPTY_COPY[kind].title}
        body={EMPTY_COPY[kind].body}
        actionLabel={emptyAction.label}
        onAction={emptyAction.onPress}
      />
    );
  }

  const footer = (
    <View style={styles.footer}>
      {feed.isFetchingMore ? <ListSkeleton rows={2} testID="history-loading-more" /> : null}
      {feed.moreFailed ? (
        <ErrorBanner message="Couldn't load more. Check your connection, then try again." onRetry={feed.loadMore} />
      ) : null}
      {feed.dropped > 0 ? (
        <InfoLine
          tone="warning"
          text={`${feed.dropped} ${feed.dropped === 1 ? 'transaction' : 'transactions'} couldn't be shown. Pull down to refresh.`}
        />
      ) : null}
      {hasRows && !feed.hasMore && !feed.isFetchingMore && !feed.moreFailed ? (
        <Text variant="caption" color="textSecondary" align="center">
          No more transactions
        </Text>
      ) : null}
    </View>
  );

  return (
    <FlatList<DayGroup>
      testID="history-list"
      data={groups}
      keyExtractor={(group) => group.key}
      renderItem={({ item }) => (
        <View style={styles.day}>
          <Text variant="bodyStrong" color="textSecondary" accessibilityRole="header" style={styles.dayLabel}>
            {item.label}
          </Text>
          <ListGroup>
            {item.rows.map((row) => (
              <TransactionRow
                key={row.key}
                testID={`tx-${row.reference}`}
                direction={row.direction}
                title={row.title}
                time={row.time}
                amount={row.amount}
                status={row.status}
                onPress={() => onOpen(row.reference)}
              />
            ))}
          </ListGroup>
        </View>
      )}
      ListHeaderComponent={
        <View>
          {banner}
          {header}
        </View>
      }
      ListEmptyComponent={empty}
      ListFooterComponent={footer}
      onEndReached={feed.loadMore}
      onEndReachedThreshold={0.6}
      refreshControl={<RefreshControl refreshing={pulling} onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]} />}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.content}
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: spacing.xxxl },
  banner: { paddingBottom: spacing.md },
  day: { paddingBottom: layout.sectionGap },
  dayLabel: { marginBottom: spacing.sm, paddingHorizontal: spacing.xs },
  footer: { gap: spacing.md },
});
