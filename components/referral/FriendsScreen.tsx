import React, { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { CircleCheck, UserRound, UsersRound, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useOffline } from '@/hooks/useOffline';
import { layout, spacing } from '@/constants/layout';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FilterChip } from '@/components/ui/FilterChip';
import { ListGroup } from '@/components/ui/ListGroup';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { Screen } from '@/components/ui/Screen';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import type { FriendFilter } from './api';
import { FriendListSkeleton, FriendRow } from './CommissionProgress';
import { LoadMoreRow, type LoadMoreState } from './LoadMoreRow';
import { ReferralBar } from './ReferralBar';
import { useReferralNav } from './navigation';
import { useFriends, useProgrammeFacts, useReferralSummary } from './useReferralData';

interface FilterSpec {
  readonly value: FriendFilter;
  readonly label: string;
  /** The filter's name for a screen reader, with what it lists. */
  readonly spoken: string;
}

const FILTERS: readonly FilterSpec[] = [
  { value: 'all', label: 'All', spoken: 'All friends' },
  { value: 'active', label: 'Active', spoken: 'Active friends' },
  { value: 'completed', label: 'Completed', spoken: 'Completed friends' },
];

interface EmptyCopy {
  readonly icon: LucideIcon;
  readonly title: string;
  readonly body: string;
}

function emptyCopy(filter: FriendFilter, perFriend: number): EmptyCopy {
  switch (filter) {
    case 'all':
      return {
        icon: UsersRound,
        title: 'No friends yet',
        body: `Share your code or link. Friends who sign up with it show up here, with their progress towards ${perFriend} commissions.`,
      };
    case 'active':
      return {
        icon: UserRound,
        title: 'No active referrals yet',
        body: 'A friend shows here once they are earning you commission.',
      };
    case 'completed':
      return {
        icon: CircleCheck,
        title: 'No completed referrals yet',
        body: `A friend is completed when you have earned ${perFriend} commissions from them.`,
      };
  }
}

/** My referrals: every friend, filtered and paged, with their commission progress. */
export function FriendsScreen() {
  const { colors } = useTheme();
  const nav = useReferralNav();
  const [filter, setFilter] = useState<FriendFilter>('all');
  const summaryQuery = useReferralSummary();
  const { query, items, total } = useFriends(filter);
  const facts = useProgrammeFacts(summaryQuery.data);
  const [refreshing, setRefreshing] = useState(false);
  const offline = useOffline(query.error);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.allSettled([summaryQuery.refetch(), query.refetch()]);
    } finally {
      setRefreshing(false);
    }
  }, [query, summaryQuery]);

  const invited = summaryQuery.data?.friendsInvited;
  const subtitle = invited === undefined || invited === 0 ? undefined : `${invited} ${invited === 1 ? 'friend' : 'friends'} invited`;
  const loadMore: LoadMoreState = query.isFetchNextPageError
    ? 'error'
    : query.isFetchingNextPage
      ? 'loading'
      : offline
        ? 'offline'
        : 'idle';
  const copy = emptyCopy(filter, facts.perFriend);

  return (
    <Screen
      header={
        <>
          <ReferralBar title="My referrals" subtitle={subtitle} nav={nav} />
          <OfflineBanner
            error={query.error}
            message="You're offline. The list may be out of date."
            style={styles.banner}
          />
        </>
      }
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void refresh()}
          tintColor={colors.tint}
          colors={[colors.tint]}
          progressBackgroundColor={colors.surface}
        />
      }
      testID="referral-friends"
    >
      <View style={styles.stack}>
        <View accessibilityRole="radiogroup" accessibilityLabel="Show friends" style={styles.chips}>
          {FILTERS.map((option) => (
            <FilterChip
              key={option.value}
              label={option.label}
              accessibilityLabel={option.spoken}
              role="radio"
              selected={option.value === filter}
              onPress={() => setFilter(option.value)}
            />
          ))}
        </View>

        {query.isPending ? (
          <View style={styles.list}>
            <Skeleton width={96} height={11} radius={4} style={styles.countSkeleton} />
            <FriendListSkeleton rows={6} />
          </View>
        ) : query.isError && items.length === 0 ? (
          offline ? (
            <Card>
              <EmptyState icon={UsersRound} title="Your friends aren't available offline" body="They show here when you're back online." />
            </Card>
          ) : (
            <ErrorBanner
              message="Your friends didn't load. Check your connection, then try again."
              onRetry={() => void query.refetch()}
            />
          )
        ) : items.length === 0 ? (
          <Card>
            <EmptyState icon={copy.icon} title={copy.title} body={copy.body} />
          </Card>
        ) : (
          <View style={styles.list}>
            {query.isError && !query.isFetchNextPageError && !offline ? (
              <ErrorBanner
                message="Your friends didn't refresh. Check your connection, then try again."
                onRetry={() => void query.refetch()}
              />
            ) : null}
            <Text
              variant="caption"
              color="textSecondary"
              accessibilityLiveRegion="polite"
              style={styles.count}
            >
              {total === null ? '' : `Showing ${items.length} of ${total}`}
            </Text>
            <ListGroup testID="referral-friend-list">
              {items.map((friend) => (
                <FriendRow key={friend.id} friend={friend} limit={facts.perFriend} />
              ))}
              {query.hasNextPage ? (
                <LoadMoreRow state={loadMore} noun="friends" onPress={() => void query.fetchNextPage()} />
              ) : null}
            </ListGroup>
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.rowGap + 4, paddingTop: layout.rowGap },
  banner: { paddingHorizontal: layout.screenPadding, paddingBottom: spacing.sm },
  chips: { flexDirection: 'row', gap: spacing.sm },
  list: { gap: spacing.sm },
  count: { paddingHorizontal: spacing.xs },
  countSkeleton: { marginLeft: spacing.xs, marginVertical: 2 },
});
