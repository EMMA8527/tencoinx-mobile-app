import React, { useCallback, useMemo, useRef, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Bell, CircleAlert, Clock, Landmark, Lock, Plus, Send, Shield, Upload, Wallet, Wrench, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useApi } from '@/contexts/ApiContext';
import { useNotifications } from '@/contexts/NotificationContext';
import { useRemoteConfig } from '@/contexts/RemoteConfigContext';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { useOffline } from '@/hooks/useOffline';
import { useToast } from '@/hooks/useToast';
import type { PlatformFeature } from '@/types/platform';
import { findCurrency } from '@/constants/currencies';
import { layout } from '@/constants/layout';
import { formatFiatAmount } from '@/utils/portfolio';
import { ActionTile } from '@/components/ui/ActionTile';
import { compareAmounts } from '@/components/ui/amountText';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { findDepositCountry } from '@/components/pay/deposit/depositAccount';
import { useDepositDetails } from '@/components/pay/deposit/useDepositAccount';
import { receiptParams } from '@/components/pay/tab/payActivity';
import { QuickSend } from '@/components/pay/tab/QuickSend';
import { RecentActivity } from '@/components/pay/tab/RecentActivity';
import { usePayActivity } from '@/components/pay/tab/usePayActivity';
import { WalletHero } from '@/components/pay/tab/WalletHero';

/** Space under the content for the raised Pay button, which overhangs the tab bar. */
const BOTTOM_INSET = layout.payButtonRaise + 24;

type ActionKey = 'deposit' | 'send' | 'withdraw';

/** `key` is the server's name for the action (`overview.actions`). */
const ACTIONS: readonly {
  key: ActionKey;
  icon: LucideIcon;
  label: string;
  feature: PlatformFeature;
  path: '/pay/deposit-fiat' | '/pay/send-fiat' | '/pay/withdraw-fiat';
}[] = [
  { key: 'deposit', icon: Plus, label: 'Add money', feature: 'fiatDepositsEnabled', path: '/pay/deposit-fiat' },
  { key: 'send', icon: Send, label: 'Send', feature: 'fiatSendEnabled', path: '/pay/send-fiat' },
  { key: 'withdraw', icon: Upload, label: 'Withdraw', feature: 'fiatWithdrawalsEnabled', path: '/pay/withdraw-fiat' },
];

/** The fiat wallet: what is in it, the three things to do with it, and what happened lately. */
export default function PayScreen() {
  const router = useRouter();
  const { colors, currency, balanceVisible, toggleBalanceVisible, lockedFunds } = useTheme();
  const { userProfile, isVerified, verification } = useAuth();
  const { overview, overviewLoading, overviewError, refetchOverview, fiatCurrencies } = useApi();
  const { platformStatus, isLoaded: settingsLoaded } = useRemoteConfig();
  const { getRestriction } = useFeatureAccess();
  const { unreadCount } = useNotifications();
  const activity = usePayActivity();
  const toast = useToast();

  const offline = useOffline(overviewError);
  const [refreshing, setRefreshing] = useState(false);
  const [askVerify, setAskVerify] = useState(false);
  const verifyAfterClose = useRef(false);
  const hidden = !balanceVisible;
  const underReview = !isVerified && verification.status === 'pending';

  // Asked only when there could be an account to open, so the tab can point to it
  const depositsOpen = getRestriction('fiatDepositsEnabled') === null;
  const deposit = useDepositDetails(isVerified && depositsOpen);
  const profile = userProfile?.profile;
  const country = useMemo(
    () => findDepositCountry(fiatCurrencies, profile?.countryCode, profile?.currencyCode),
    [fiatCurrencies, profile?.countryCode, profile?.currencyCode],
  );
  const needsAccount =
    isVerified && depositsOpen && deposit.data?.bank === null && country?.depositEnabled === true && country.bankTransfer;

  const go = useCallback(
    (href: Href) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push(href);
    },
    [router],
  );

  const refetchActivity = activity.reload;
  const refetchDeposit = deposit.refetch;
  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.allSettled([
        refetchOverview(),
        refetchActivity(),
        ...(isVerified && depositsOpen ? [refetchDeposit()] : []),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [depositsOpen, isVerified, refetchActivity, refetchDeposit, refetchOverview]);

  // ---- Actions ----------------------------------------------------------------------------------------------------

  /** Why an action can't run right now; null when it can. Identity is asked for separately, with a way forward. */
  const blockedReason = (key: ActionKey, feature: PlatformFeature): string | null => {
    if (offline) return "You're offline. Reconnect to use this.";
    const restriction = getRestriction(feature);
    if (restriction) return restriction.message;
    if (key === 'withdraw' && lockedFunds) return 'Your funds are locked. Unlock them in Settings to withdraw.';
    return null;
  };

  const start = (action: (typeof ACTIONS)[number], sendTo?: string) => {
    const reason = blockedReason(action.key, action.feature);
    if (reason) {
      toast(reason);
      return;
    }
    if (underReview) {
      toast('Your verification is under review. This opens as soon as it is approved.');
      return;
    }
    if (!isVerified) {
      setAskVerify(true);
      return;
    }
    const { code, name, symbol, flag, rate } = currency;
    go({ pathname: action.path, params: { code, name, symbol, flag, rate: String(rate), ...(sendTo ? { sendTo } : {}) } });
  };

  const offered = overview ? ACTIONS.filter(({ key }) => overview.actions.includes(key)) : ACTIONS;
  const sendAction = offered.find(({ key }) => key === 'send');

  // ---- Figures, from the server's strings -------------------------------------------------------------------------

  const wallet = overview?.wallet;
  const balance = wallet ? formatFiatAmount(wallet.balance, wallet.symbol) : null;
  const available =
    wallet && compareAmounts(wallet.availableBalance, wallet.balance) !== 0
      ? formatFiatAmount(wallet.availableBalance, wallet.symbol)
      : null;
  const inUsd = wallet?.balanceInUsd ? formatFiatAmount(wallet.balanceInUsd, '$') : null;
  const rate = overview?.exchangeRate?.usdToLocal;
  const usdRate = wallet && rate ? formatFiatAmount(String(rate), wallet.symbol) : null;
  const accountInactive = overview !== null && overview !== undefined && overview.accountStatus.toUpperCase() !== 'ACTIVE';

  return (
    <Screen
      testID="pay-screen"
      bottomInset={BOTTOM_INSET}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]} />
      }
      header={
        <ScreenBar
          title="Pay"
          action={{
            icon: Bell,
            accessibilityLabel: unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications',
            onPress: () => go('/notifications'),
          }}
        />
      }
    >
      <View style={styles.stack}>
        {offline ? <ErrorBanner tone="offline" message="You're offline. Balances may be out of date." /> : null}
        {overviewError && !offline ? (
          <ErrorBanner
            message={
              overview
                ? "Couldn't refresh your balance. Showing the last saved figure."
                : "Couldn't load your balance. Check your connection and try again."
            }
            onRetry={() => void refetchOverview()}
          />
        ) : null}
        {platformStatus.maintenanceMode ? (
          <NoticeCard
            icon={Wrench}
            title="TENCOINX is under maintenance"
            body={platformStatus.maintenanceMessage || 'Some features may be unavailable.'}
          />
        ) : null}

        <WalletHero
          loading={overviewLoading && !overview}
          currencyName={findCurrency(wallet?.currency)?.name ?? wallet?.currency ?? currency.name}
          balance={balance}
          available={available}
          inUsd={inUsd}
          usdRate={usdRate}
          hidden={hidden}
          onToggleHidden={toggleBalanceVisible}
        />

        <View style={styles.tiles}>
          {offered.map((action) => (
            <ActionTile
              key={action.key}
              testID={`pay-${action.key}`}
              icon={action.icon}
              label={action.label}
              disabled={blockedReason(action.key, action.feature) !== null}
              onPress={() => start(action)}
            />
          ))}
        </View>

        {accountInactive ? (
          <NoticeCard
            icon={CircleAlert}
            title="Your account isn't active"
            body="You can't move money right now. Contact support to find out why."
            onPress={() => go('/support/contact-support')}
          />
        ) : null}
        {lockedFunds ? (
          <NoticeCard
            icon={Lock}
            title="Your funds are locked"
            body="Withdrawals are off until you unlock them in Settings."
            onPress={() => go('/settings')}
          />
        ) : null}
        {userProfile && underReview ? (
          <NoticeCard
            icon={Clock}
            title="Verification under review"
            body="You can add, send and withdraw money as soon as it is approved."
          />
        ) : null}
        {userProfile && !isVerified && !underReview ? (
          <NoticeCard
            testID="pay-verify"
            icon={Shield}
            title="Verify your identity to start"
            body="It opens your wallet: your own account number, sending and withdrawing."
            onPress={() => go('/kyc-verification/verification')}
          />
        ) : null}
        {needsAccount ? (
          <NoticeCard
            testID="pay-get-account"
            icon={Landmark}
            title="Get your account number"
            body="Open your own account, then add money by bank transfer."
            onPress={() => start(ACTIONS[0])}
          />
        ) : null}
      </View>

      {sendAction && overview && overview.quickSend.length > 0 ? (
        <View style={styles.section}>
          <QuickSend contacts={overview.quickSend} onSend={(username) => start(sendAction, username)} />
        </View>
      ) : null}

      <View style={styles.section}>
        <RecentActivity
          items={activity.items}
          loading={activity.loading}
          loaded={activity.loaded}
          error={activity.error}
          offline={offline}
          hidden={hidden}
          onOpen={(item) => go({ pathname: '/pay/fiat-receipt', params: receiptParams(item) })}
          onViewAll={() => go('/transaction/transactions?category=fiat')}
          onRetry={() => void refetchActivity()}
        />
      </View>

      <View style={styles.manage}>
        <ListGroup
          footer={
            settingsLoaded && platformStatus.fiatWithdrawFeePercent > 0
              ? `Withdrawals cost ${platformStatus.fiatWithdrawFeePercent}% of the amount.`
              : undefined
          }
        >
          <ListRow
            icon={Wallet}
            title="Payment methods"
            subtitle="Where your withdrawals go"
            onPress={() => go('/pay/payment-methods')}
          />
        </ListGroup>
      </View>

      <ConfirmSheet
        testID="pay-verify-sheet"
        visible={askVerify}
        onClose={() => setAskVerify(false)}
        title="Verify your identity first"
        body="We need to confirm who you are before money can move in or out of your wallet."
        confirmLabel="Verify identity"
        cancelLabel="Not now"
        onConfirm={() => {
          verifyAfterClose.current = true;
          setAskVerify(false);
        }}
        onClosed={() => {
          if (!verifyAfterClose.current) return;
          verifyAfterClose.current = false;
          go('/kyc-verification/verification');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.stackGap },
  tiles: { flexDirection: 'row', gap: layout.rowGap },
  section: { marginTop: layout.sectionGap - 8 },
  manage: { marginTop: layout.sectionGap },
});
