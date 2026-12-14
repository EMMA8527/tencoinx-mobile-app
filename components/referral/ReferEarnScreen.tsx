import React, { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { Coins, Hourglass, Info, ShieldCheck, Users, UsersRound } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';
import { useOffline } from '@/hooks/useOffline';
import { layout, spacing } from '@/constants/layout';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { ListGroup } from '@/components/ui/ListGroup';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { Screen } from '@/components/ui/Screen';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SegmentedControl, type Segment } from '@/components/ui/SegmentedControl';
import { StatStrip } from '@/components/ui/StatStrip';
import { FriendListSkeleton, FriendRow } from './CommissionProgress';
import { InviteHeadline } from './InviteHeadline';
import { ReferralBar } from './ReferralBar';
import { ReferralCodeCard, type ReferralCodeCardState } from './ReferralCodeCard';
import { ReferralWalletCard, type ReferralWalletCardState } from './ReferralWalletCard';
import { FactsStrip } from './RulesSections';
import { HIDDEN_FIGURE, formatMoneyShort } from './money';
import { useReferralNav } from './navigation';
import { PREVIEW_FRIENDS, useFriends, useProgrammeFacts, useReferralSummary } from './useReferralData';
import type { ReferralSummary } from './api';

type HomeView = 'mine' | 'rules';

const SEGMENTS: readonly Segment<HomeView>[] = [
  { value: 'mine', label: 'My referrals' },
  { value: 'rules', label: 'Rules' },
];

/** Refer & earn, with the programme live: the code, the figures, the first friends and the wallet. */
export function ReferEarnScreen() {
  const { colors, balanceVisible } = useTheme();
  const insets = useSafeAreaInsets();
  const nav = useReferralNav();
  const summaryQuery = useReferralSummary();
  const friends = useFriends('all', PREVIEW_FRIENDS);
  const [refreshing, setRefreshing] = useState(false);

  const summary = summaryQuery.data;
  const facts = useProgrammeFacts(summary);
  const hidden = !balanceVisible;
  const offline = useOffline(summaryQuery.error);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.allSettled([summaryQuery.refetch(), friends.query.refetch()]);
    } finally {
      setRefreshing(false);
    }
  }, [friends.query, summaryQuery]);

  // Choosing Rules opens that screen; coming back leaves "My referrals" selected
  const onSegment = useCallback(
    (view: HomeView) => {
      if (view === 'rules') nav.openRules();
    },
    [nav],
  );

  const codeState: ReferralCodeCardState = summary
    ? { kind: 'ready', invitation: { code: summary.code, link: summary.link } }
    : summaryQuery.isError
      ? { kind: 'error', onRetry: () => void summaryQuery.refetch() }
      : { kind: 'loading' };
  const invitationsBlocked = summary !== undefined && !summary.invitations.allowed;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={styles.fill}>
        <Screen
          header={
            <>
              <ReferralBar title="Refer & earn" nav={nav} />
              <OfflineBanner
                error={summaryQuery.error}
                message="You're offline. Figures may be out of date."
                style={styles.banner}
              />
            </>
          }
          bottomInset={spacing.lg}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh()}
              tintColor={colors.tint}
              colors={[colors.tint]}
              progressBackgroundColor={colors.surface}
            />
          }
          testID="referral-home"
        >
          <View style={styles.stack}>
            <InviteHeadline facts={facts} />
            <FactsStrip facts={facts} loading={summaryQuery.isPending} />
            <SegmentedControl
              segments={SEGMENTS}
              value="mine"
              onChange={onSegment}
              kind="tablist"
              accessibilityLabel="Refer & earn views"
            />
            {summaryQuery.isError && summary && !offline ? (
              <ErrorBanner
                message="Your referrals didn't load. Check your connection, then try again."
                onRetry={() => void summaryQuery.refetch()}
              />
            ) : null}
            <FiguresStrip summary={summary} loading={summaryQuery.isPending} hidden={hidden} />
            {invitationsBlocked && summary && !summary.invitations.allowed ? (
              <NoticeCard icon={Info} title="Invitations are paused" body={summary.invitations.message} />
            ) : null}
            <ReferralCodeCard state={codeState} sharingBlocked={invitationsBlocked} />

            <View style={styles.progress}>
              <SectionHeader
                title="Commission progress"
                onViewAll={friends.items.length > 0 ? nav.openFriends : undefined}
                viewAllLabel="View all friends"
              />
              <ProgressList
                friends={friends}
                limit={facts.perFriend}
                offline={offline}
              />
            </View>
          </View>
        </Screen>
      </View>

      <View
        style={[
          styles.footer,
          { borderTopColor: colors.border, backgroundColor: colors.background, paddingBottom: insets.bottom + spacing.sm },
        ]}
      >
        <ReferralWalletCard state={walletState(summary, summaryQuery.isPending)} hidden={hidden} onPress={nav.openWallet} />
      </View>
    </View>
  );
}

function walletState(summary: ReferralSummary | undefined, pending: boolean): ReferralWalletCardState {
  if (summary) {
    return {
      kind: 'ready',
      available: summary.available,
      decimals: summary.amountDecimals,
      isZero: !/[1-9]/.test(summary.available.amount),
    };
  }
  return pending ? { kind: 'loading' } : { kind: 'unknown' };
}

interface FiguresStripProps {
  summary: ReferralSummary | undefined;
  loading: boolean;
  hidden: boolean;
}

/** Friends invited, active, total earned and pending. A figure that is not known is an en dash, never 0. */
function FiguresStrip({ summary, loading, hidden }: FiguresStripProps) {
  const money = (value: ReferralSummary['totalEarned'] | undefined): string | null => {
    if (!value || !summary) return null;
    return hidden ? HIDDEN_FIGURE : formatMoneyShort(value, summary.amountDecimals);
  };
  return (
    <StatStrip
      loading={loading}
      accessibilityLabel="Your referrals"
      cells={[
        { label: 'Friends invited', value: summary ? String(summary.friendsInvited) : null, icon: Users },
        { label: 'Active referrals', value: summary ? String(summary.activeReferrals) : null, icon: ShieldCheck },
        { label: 'Total earned', value: money(summary?.totalEarned), icon: Coins },
        { label: 'Pending', value: money(summary?.pending), icon: Hourglass },
      ]}
    />
  );
}

interface ProgressListProps {
  friends: ReturnType<typeof useFriends>;
  limit: number;
  offline: boolean;
}

/** The first friends and their progress. This section alone carries its own error, so the rest of the screen stays. */
function ProgressList({ friends, limit, offline }: ProgressListProps) {
  const { query, items, total } = friends;

  if (query.isPending) return <FriendListSkeleton rows={PREVIEW_FRIENDS} />;

  if (query.isError && items.length === 0) {
    return offline ? (
      <Card>
        <EmptyState icon={UsersRound} title="Your friends aren't available offline" body="They show here when you're back online." />
      </Card>
    ) : (
      <ErrorBanner
        message="Your friends didn't load. Check your connection, then try again."
        onRetry={() => void query.refetch()}
      />
    );
  }

  if (total === 0 || items.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={UsersRound}
          title="No friends yet"
          body={`Share your code or link. Friends who sign up with it show up here, with their progress towards ${limit} commissions.`}
        />
      </Card>
    );
  }

  return (
    <View style={styles.list}>
      {query.isError ? (
        <ErrorBanner
          message="Your friends didn't refresh. Check your connection, then try again."
          onRetry={() => void query.refetch()}
        />
      ) : null}
      <ListGroup>
        {items.slice(0, PREVIEW_FRIENDS).map((friend) => (
          <FriendRow key={friend.id} friend={friend} limit={limit} />
        ))}
      </ListGroup>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1 },
  stack: { gap: layout.stackGap + 2, paddingTop: layout.rowGap },
  banner: { paddingHorizontal: layout.screenPadding, paddingBottom: spacing.sm },
  progress: { marginTop: layout.sectionGap - layout.stackGap - 2 },
  list: { gap: spacing.sm },
  footer: { paddingHorizontal: layout.screenPadding, paddingTop: spacing.sm, borderTopWidth: layout.hairline },
});
