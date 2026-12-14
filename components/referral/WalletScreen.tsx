import React, { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useOffline } from '@/hooks/useOffline';
import { layout, spacing } from '@/constants/layout';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl, type Segment } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { ReferralBar } from './ReferralBar';
import { WalletBalance } from './WalletBalance';
import { CommissionList, WithdrawalList } from './WalletHistory';
import { WithdrawAction } from './WithdrawAction';
import { WithdrawFlow, type WithdrawOutcome } from './WithdrawFlow';
import { WithdrawResult } from './WithdrawResult';
import { formatMoney } from './money';
import { useReferralNav } from './navigation';
import { useCommissions, useProgrammeFacts, useReferralSummary, useWithdrawals } from './useReferralData';
import { withdrawGate } from './withdrawGate';

type HistoryView = 'commissions' | 'withdrawals';

const SEGMENTS: readonly Segment<HistoryView>[] = [
  { value: 'commissions', label: 'Commissions' },
  { value: 'withdrawals', label: 'Withdrawals' },
];

/** The referral wallet: what can be withdrawn, what has been earned, and the history of both. */
export function WalletScreen() {
  const { colors, balanceVisible, toggleBalanceVisible } = useTheme();
  const nav = useReferralNav();
  const summaryQuery = useReferralSummary();
  const summary = summaryQuery.data;
  const facts = useProgrammeFacts(summary);
  const [view, setView] = useState<HistoryView>('commissions');
  const commissions = useCommissions(view === 'commissions');
  const withdrawals = useWithdrawals(view === 'withdrawals');
  const [withdrawing, setWithdrawing] = useState(false);
  const [outcome, setOutcome] = useState<WithdrawOutcome | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const activeError = summaryQuery.error ?? (view === 'commissions' ? commissions.query.error : withdrawals.query.error);
  const offline = useOffline(activeError);
  const hidden = !balanceVisible;
  const decimals = summary?.amountDecimals ?? 2;

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.allSettled([
        summaryQuery.refetch(),
        view === 'commissions' ? commissions.query.refetch() : withdrawals.query.refetch(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [commissions.query, summaryQuery, view, withdrawals.query]);

  const gate = withdrawGate({
    offline,
    summaryPending: summaryQuery.isPending,
    availability: summary ? summary.withdrawal : null,
  });
  const openNote = summary
    ? `Minimum withdrawal ${formatMoney(summary.minimumWithdrawal, summary.amountDecimals)}. Limits and fees may apply.`
    : null;

  const flow = summary ? (
    <WithdrawFlow
      summary={summary}
      open={withdrawing}
      onCancel={() => setWithdrawing(false)}
      onOutcome={(result) => {
        setWithdrawing(false);
        setOutcome(result);
      }}
    />
  ) : null;

  // The flow stays mounted behind the result: it holds the idempotency key of a withdrawal whose outcome is unknown
  if (outcome) {
    return (
      <>
        <WithdrawResult
          outcome={outcome}
          decimals={decimals}
          onDone={() => setOutcome(null)}
          onViewHistory={() => {
            setView('withdrawals');
            setOutcome(null);
          }}
        />
        {flow}
      </>
    );
  }

  return (
    <>
      <Screen
        header={
          <>
            <ReferralBar title="Referral wallet" nav={nav} />
            <OfflineBanner error={activeError} message="You're offline. Balances may be out of date." style={styles.banner} />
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
        testID="referral-wallet"
      >
        <View style={styles.stack}>
          {summaryQuery.isError && !offline ? (
            <ErrorBanner
              message="Your balance didn't load. Check your connection, then try again."
              onRetry={() => void summaryQuery.refetch()}
            />
          ) : null}

          <WalletBalance
            summary={summary}
            loading={summaryQuery.isPending}
            hidden={hidden}
            onToggleHidden={toggleBalanceVisible}
            stale={summaryQuery.isError && summary !== undefined}
          />

          {gate.kind === 'blocked' && gate.verifyIdentity ? (
            <NoticeCard
              icon={ShieldCheck}
              title="Verify your identity to withdraw"
              body="Finish identity verification to take your earnings out."
              onPress={nav.openVerification}
            />
          ) : null}

          <WithdrawAction gate={gate} openNote={openNote} onWithdraw={() => setWithdrawing(true)} />

          <View style={styles.history}>
            <Text variant="section" accessibilityRole="header">
              History
            </Text>
            <SegmentedControl
              segments={SEGMENTS}
              value={view}
              onChange={setView}
              kind="tablist"
              accessibilityLabel="History"
            />
            {view === 'commissions' ? (
              <CommissionList list={commissions} offline={offline} hidden={hidden} decimals={decimals} limit={facts.perFriend} />
            ) : (
              <WithdrawalList list={withdrawals} offline={offline} hidden={hidden} decimals={decimals} />
            )}
          </View>
        </View>
      </Screen>
      {flow}
    </>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.stackGap + 2, paddingTop: layout.rowGap },
  banner: { paddingHorizontal: layout.screenPadding, paddingBottom: spacing.sm },
  history: { gap: layout.stackGap, marginTop: layout.sectionGap - layout.stackGap - 2 },
});
