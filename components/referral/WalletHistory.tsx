import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowUpFromLine, Coins, History } from 'lucide-react-native';
import { spacing } from '@/constants/layout';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow, type ListRowValueTone } from '@/components/ui/ListRow';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import type { StatusChipProps } from '@/components/ui/StatusChip';
import { Text } from '@/components/ui/Text';
import type { CommissionEntry, CommissionStatus, WithdrawalEntry, WithdrawalStatus } from './api';
import { formatDay, formatDayTime } from './dates';
import { LoadMoreRow, type LoadMoreState } from './LoadMoreRow';
import { HIDDEN_FIGURE, formatCredit, formatMoney } from './money';
import type { PagedList } from './useReferralData';

const COMMISSION_STATUS: Record<CommissionStatus, { chip: StatusChipProps; tone: ListRowValueTone }> = {
  pending: { chip: { label: 'Pending', tone: 'warning' }, tone: 'default' },
  available: { chip: { label: 'Available', tone: 'success' }, tone: 'success' },
  reversed: { chip: { label: 'Reversed', tone: 'danger' }, tone: 'default' },
};

const WITHDRAWAL_STATUS: Record<WithdrawalStatus, StatusChipProps> = {
  successful: { label: 'Successful', tone: 'success' },
  pending: { label: 'Pending', tone: 'warning' },
  failed: { label: 'Failed', tone: 'danger' },
  reversed: { label: 'Reversed', tone: 'danger' },
};

/** What to say under a withdrawal. The server's words win; these only cover a reply with none. */
function withdrawalNote(entry: WithdrawalEntry): string | null {
  switch (entry.status) {
    case 'successful':
      return null;
    case 'pending':
      return entry.message ?? "We're processing it. We'll tell you when it's done.";
    case 'failed':
    case 'reversed':
      return entry.message ?? "This withdrawal didn't go through. Contact support if you need help.";
  }
}

interface ListProps<T> {
  list: PagedList<T>;
  offline: boolean;
  /** The app-wide hide-balances setting. */
  hidden: boolean;
  /** Decimal places of the wallet currency. */
  decimals: number;
}

function loadMoreState(query: PagedList<unknown>['query'], offline: boolean): LoadMoreState {
  if (query.isFetchNextPageError) return 'error';
  if (query.isFetchingNextPage) return 'loading';
  return offline ? 'offline' : 'idle';
}

export interface CommissionListProps extends ListProps<CommissionEntry> {
  /** Commissions per friend, for "Commission 3 of 5". */
  limit: number;
}

export function CommissionList({ list, offline, hidden, decimals, limit }: CommissionListProps) {
  const { query, items } = list;

  if (query.isPending) return <ListSkeleton variant="transaction" rows={4} />;
  if (query.isError && items.length === 0) return <HistoryError offline={offline} onRetry={() => void query.refetch()} />;
  if (items.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={History}
          title="No commissions yet"
          body="A commission shows here when a friend's eligible trade earns you one."
        />
      </Card>
    );
  }

  return (
    <View style={styles.list}>
      {query.isError && !query.isFetchNextPageError && !offline ? <HistoryRefreshError onRetry={() => void query.refetch()} /> : null}
      <ListGroup testID="referral-commissions">
        {items.map((entry) => {
          const status = COMMISSION_STATUS[entry.status];
          const day = formatDay(entry.occurredAt);
          return (
            <ListRow
              key={entry.id}
              icon={Coins}
              title={`Commission from ${entry.friendHandle}`}
              subtitle={`Commission ${entry.eventNumber} of ${limit}${day ? `, ${day}` : ''}`}
              value={
                hidden ? HIDDEN_FIGURE : entry.status === 'available' ? formatCredit(entry.amount, decimals) : formatMoney(entry.amount, decimals)
              }
              valueTone={status.tone}
              status={status.chip}
            />
          );
        })}
        {query.hasNextPage ? (
          <LoadMoreRow state={loadMoreState(query, offline)} noun="commissions" onPress={() => void query.fetchNextPage()} />
        ) : null}
      </ListGroup>
    </View>
  );
}

export function WithdrawalList({ list, offline, hidden, decimals }: ListProps<WithdrawalEntry>) {
  const { query, items } = list;

  if (query.isPending) return <ListSkeleton variant="transaction" rows={4} />;
  if (query.isError && items.length === 0) return <HistoryError offline={offline} onRetry={() => void query.refetch()} />;
  if (items.length === 0) {
    return (
      <Card>
        <EmptyState icon={ArrowUpFromLine} title="No withdrawals yet" body="Your withdrawals show here with their status." />
      </Card>
    );
  }

  return (
    <View style={styles.list}>
      {query.isError && !query.isFetchNextPageError && !offline ? <HistoryRefreshError onRetry={() => void query.refetch()} /> : null}
      <ListGroup testID="referral-withdrawals">
        {items.map((entry) => {
          const note = withdrawalNote(entry);
          return (
            <View key={entry.id}>
              <ListRow
                icon={ArrowUpFromLine}
                title="Withdrawal"
                subtitle={formatDayTime(entry.requestedAt)}
                value={hidden ? HIDDEN_FIGURE : formatMoney(entry.amount, decimals)}
                status={WITHDRAWAL_STATUS[entry.status]}
              />
              {note ? (
                <Text variant="body" color="textSecondary" style={styles.note}>
                  {note}
                </Text>
              ) : null}
            </View>
          );
        })}
        {query.hasNextPage ? (
          <LoadMoreRow state={loadMoreState(query, offline)} noun="withdrawals" onPress={() => void query.fetchNextPage()} />
        ) : null}
      </ListGroup>
    </View>
  );
}

function HistoryError({ offline, onRetry }: { offline: boolean; onRetry: () => void }) {
  return offline ? (
    <Card>
      <EmptyState icon={History} title="Your history isn't available offline" body="It shows here when you're back online." />
    </Card>
  ) : (
    <ErrorBanner message="Your history didn't load. Check your connection, then try again." onRetry={onRetry} />
  );
}

function HistoryRefreshError({ onRetry }: { onRetry: () => void }) {
  return <ErrorBanner message="Your history didn't refresh. Check your connection, then try again." onRetry={onRetry} />;
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  // Lines up with the row's text: 12 padding + 32 well + 12 gap
  note: { paddingLeft: 56, paddingRight: 12, paddingBottom: 12, marginTop: -4 },
});
