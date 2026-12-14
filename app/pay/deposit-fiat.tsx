import React, { useCallback, useEffect, useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { CircleAlert, Clock, MapPinOff, PauseCircle, Shield } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useApi } from '@/contexts/ApiContext';
import { useRemoteConfig } from '@/contexts/RemoteConfigContext';
import { useFeatureAccess, type FeatureRestriction } from '@/hooks/useFeatureAccess';
import { useOffline } from '@/hooks/useOffline';
import { useToast } from '@/hooks/useToast';
import { formatFiatAmount } from '@/utils/portfolio';
import { layout, radii, spacing } from '@/constants/layout';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useCopyFeedback } from '@/components/ui/CopyField';
import { EmptyState, type EmptyStateProps } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FormScreen } from '@/components/ui/FormScreen';
import { HeroCard } from '@/components/ui/HeroCard';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Skeleton } from '@/components/ui/Skeleton';
import { requestErrorText } from '@/components/ui/requestError';
import { CreateAccountPanel } from '@/components/pay/deposit/CreateAccountPanel';
import { DepositAccountPanel } from '@/components/pay/deposit/DepositAccountPanel';
import { DepositHelp } from '@/components/pay/deposit/DepositHelp';
import { MobileMoneyPanel } from '@/components/pay/deposit/MobileMoneyPanel';
import {
  depositView,
  findDepositCountry,
  largestDeposit,
  shareAccountText,
  type BankAccount,
  type DepositView,
} from '@/components/pay/deposit/depositAccount';
import { useCreateDepositAccount, useDepositDetails } from '@/components/pay/deposit/useDepositAccount';

const OFFLINE = "You're offline. Reconnect to load the latest details.";
const PAUSED_TITLE: Record<FeatureRestriction['scope'], string> = {
  maintenance: 'TENCOINX is under maintenance',
  platform: 'Deposits are paused',
  account: 'Deposits are restricted on your account',
};

type Method = 'bank' | 'mobile';

/** Add money: the customer's own bank account to transfer into, or the reason there isn't one and what to do next. */
export default function DepositFiatScreen() {
  const router = useRouter();
  const { currency, balanceVisible } = useTheme();
  const { userProfile, isVerified, verification, refreshUserProfile } = useAuth();
  const { overview, fiatCurrencies, fiatCurrenciesLoading } = useApi();
  const { platformStatus, refetchPlatformStatus } = useRemoteConfig();
  const restriction = useFeatureAccess().getRestriction('fiatDepositsEnabled');

  const profile = userProfile?.profile;
  const country = findDepositCountry(fiatCurrencies, profile?.countryCode, profile?.currencyCode);
  const details = useDepositDetails(isVerified && restriction === null);
  const { state: creation, create, check } = useCreateDepositAccount();
  const offline = useOffline(details.error);
  const [method, setMethod] = useState<Method>('bank');
  const [rechecking, setRechecking] = useState(false);
  const [profileFailed, setProfileFailed] = useState(false);

  // Opened from a link before the profile arrived, or its first request failed: ask once, then say so
  const loadProfile = useCallback(async () => {
    setProfileFailed(false);
    setProfileFailed((await refreshUserProfile()) === null);
  }, [refreshUserProfile]);
  const profileMissing = userProfile === null;
  useEffect(() => {
    if (profileMissing) void loadProfile();
  }, [loadProfile, profileMissing]);

  const view = depositView({
    profileLoaded: !profileMissing,
    profileFailed,
    verified: isVerified,
    underReview: verification.status === 'pending',
    restricted: restriction !== null,
    countryLoaded: !fiatCurrenciesLoading,
    country,
    details: details.data ?? null,
    detailsFailed: details.isError,
  });

  const open = useCallback((href: Href) => router.push(href), [router]);
  const goBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/pay');
  }, [router]);

  const recheck = async (load: () => Promise<unknown>) => {
    if (rechecking) return;
    setRechecking(true);
    try {
      await load();
    } finally {
      setRechecking(false);
    }
  };

  const retry = () => void recheck(() => (profileMissing ? loadProfile() : details.refetch()));

  const symbol = overview?.wallet.symbol ?? country?.symbol ?? currency.symbol;
  const limit = largestDeposit(country?.maxDeposit, platformStatus.fiatDepositMax);
  const largest = limit === null ? null : formatFiatAmount(limit, symbol);
  const balance = overview ? (balanceVisible ? formatFiatAmount(overview.wallet.balance, symbol) : '••••••') : null;
  const currencyName = country?.currencyName ?? currency.name;

  const bank = details.data?.bank ?? null;
  const hasMobile = Boolean(details.data?.mobileMoney) || country?.mobileMoney === true;
  const choosesMethod = hasMobile && (view === 'account' || view === 'create');
  const showsMobile = view === 'mobile-only' || (choosesMethod && method === 'mobile');
  const phoneVerified = profile?.phoneVerified === true;

  const notice = NOTICES[view];

  let footer: React.ReactNode = null;
  if (showsMobile) {
    footer = null;
  } else if (view === 'account' && bank) {
    footer = <AccountActions account={bank} />;
  } else if (view === 'create' && !phoneVerified) {
    footer = <Button label="Verify phone number" onPress={() => open('/profile/verify-phone')} />;
  } else if (view === 'create') {
    const unconfirmed = creation.kind === 'unconfirmed';
    footer = (
      <Button
        label={unconfirmed ? 'Check again' : 'Create my account'}
        loading={creation.kind === 'creating'}
        disabled={offline}
        onPress={() => void (unconfirmed ? check() : create())}
        testID="deposit-create"
      />
    );
  } else if (view === 'unverified') {
    footer = <Button label="Verify identity" onPress={() => router.replace('/kyc-verification/verification')} />;
  } else if (view === 'failed') {
    footer = <Button label="Try again" loading={details.isFetching || rechecking} onPress={retry} />;
  } else if (view === 'paused' && restriction?.scope !== 'account') {
    footer = (
      <Button label="Check again" variant="secondary" loading={rechecking} onPress={() => void recheck(refetchPlatformStatus)} />
    );
  } else if (view === 'paused' || view === 'unavailable') {
    footer = <Button label="Contact support" variant="secondary" onPress={() => open('/support/contact-support')} />;
  }

  return (
    <FormScreen
      testID="deposit-screen"
      header={<ScreenBar title="Add money" onBack={goBack} />}
      footer={footer}
      contentStyle={styles.content}
    >
      {offline ? <ErrorBanner tone="offline" message={OFFLINE} /> : null}
      {!offline && details.isError && details.data ? (
        <ErrorBanner
          message={requestErrorText(details.error, "Couldn't refresh your account details. Showing the last saved ones.")}
          onRetry={() => void details.refetch()}
        />
      ) : null}

      {choosesMethod ? (
        <SegmentedControl<Method>
          kind="tablist"
          accessibilityLabel="Ways to add money"
          value={method}
          onChange={setMethod}
          segments={[
            { value: 'bank', label: 'Bank transfer' },
            { value: 'mobile', label: 'Mobile money' },
          ]}
        />
      ) : null}

      {view === 'loading' ? <DepositSkeleton /> : null}
      {notice ? (
        <Card>
          <EmptyState {...notice} />
        </Card>
      ) : null}
      {view === 'paused' && restriction ? (
        <Card>
          <EmptyState icon={PauseCircle} title={PAUSED_TITLE[restriction.scope]} body={restriction.message} />
        </Card>
      ) : null}
      {view === 'failed' ? (
        <Card>
          <EmptyState
            icon={CircleAlert}
            title="Your account details didn't load"
            body={requestErrorText(details.error, 'Check your connection, then try again.')}
          />
        </Card>
      ) : null}

      {showsMobile ? <MobileMoneyPanel number={details.data?.mobileMoney ?? null} /> : null}
      {view === 'account' && bank && !showsMobile ? (
        <>
          <DepositAccountPanel account={bank} currencyName={currencyName} largest={largest} balance={balance} />
          <View style={styles.help}>
            <DepositHelp
              onOpenHistory={() => open('/transaction/transactions?category=fiat')}
              onOpenSupport={() => open('/support/contact-support')}
            />
          </View>
        </>
      ) : null}
      {view === 'create' && !showsMobile ? (
        <CreateAccountPanel
          state={creation}
          phoneVerified={phoneVerified}
          sharesIdNumber={profile?.countryCode?.toUpperCase() === 'NG'}
        />
      ) : null}
    </FormScreen>
  );
}

/** The states that are one sentence and one action. */
const NOTICES: Partial<Record<DepositView, Pick<EmptyStateProps, 'icon' | 'title' | 'body'>>> = {
  unverified: {
    icon: Shield,
    title: 'Verify your identity first',
    body: 'Your deposit account opens in your verified name, so we need to confirm who you are.',
  },
  reviewing: {
    icon: Clock,
    title: 'Your verification is under review',
    body: 'You can get your account number as soon as it is approved.',
  },
  unavailable: {
    icon: MapPinOff,
    title: "Deposits aren't available in your country yet",
    body: 'You can still receive money from other TENCOINX members.',
  },
};

/** Copy is the one gold action; sharing sits under it. */
function AccountActions({ account }: { account: BankAccount }) {
  const { copied, copy } = useCopyFeedback(account.accountNumber, 'Account number copied');
  const toast = useToast();

  const share = async () => {
    try {
      await Share.share({ message: shareAccountText(account) });
    } catch (error) {
      // Closing the browser's share sheet rejects with AbortError: that is a choice, not a failure
      if (error instanceof Error && error.name === 'AbortError') return;
      toast("Sharing isn't available here. Copy the account number instead.", { tone: 'error' });
    }
  };

  return (
    <>
      <Button
        label={copied ? 'Copied' : 'Copy account number'}
        onPress={() => {
          void copy().then((ok) => {
            if (!ok) toast("Couldn't copy. Try again.", { tone: 'error' });
          });
        }}
        testID="deposit-copy"
      />
      <Button label="Share details" variant="secondary" onPress={() => void share()} testID="deposit-share" />
    </>
  );
}

function DepositSkeleton() {
  return (
    <View style={styles.content} accessible accessibilityLabel="Loading your account details" accessibilityState={{ busy: true }}>
      <HeroCard>
        <View style={styles.skeleton}>
          <View style={styles.skeletonBank}>
            <Skeleton width={32} height={32} radius={radii.full} />
            <View style={styles.skeletonLines}>
              <Skeleton width={120} height={14} />
              <Skeleton width={160} height={11} />
            </View>
          </View>
          <Skeleton width={92} height={11} />
          <Skeleton width={210} height={32} radius={radii.headerButton} />
          <Skeleton width="100%" height={18} />
        </View>
      </HeroCard>
      <ListSkeleton variant="list" rows={3} />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: layout.stackGap },
  help: { marginTop: spacing.sm },
  skeleton: { padding: layout.heroPadding, gap: spacing.md },
  skeletonBank: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  skeletonLines: { flex: 1, gap: spacing.xs },
});
