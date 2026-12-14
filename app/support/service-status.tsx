import React, { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  Bitcoin,
  CircleCheck,
  CreditCard,
  Landmark,
  PauseCircle,
  Send,
  WifiOff,
  Wrench,
  type LucideIcon,
} from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useRemoteConfig } from '@/contexts/RemoteConfigContext';
import { spacing } from '@/constants/layout';
import { useOffline } from '@/hooks/useOffline';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { InfoLine } from '@/components/ui/InfoLine';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { serviceLines, summariseServices, type ServiceLine, type ServiceSummary } from '@/components/settings/serviceStatus';

const ICONS: Record<ServiceLine['key'], LucideIcon> = {
  fiatDepositsEnabled: ArrowDownToLine,
  fiatWithdrawalsEnabled: Landmark,
  fiatSendEnabled: Send,
  cryptoDepositsEnabled: Bitcoin,
  cryptoWithdrawalsEnabled: ArrowUpFromLine,
  tradingEnabled: ArrowLeftRight,
  cardsEnabled: CreditCard,
};

function SummaryNotice({ summary }: { summary: ServiceSummary }) {
  switch (summary.state) {
    case 'maintenance':
      return (
        <NoticeCard
          icon={Wrench}
          title="Maintenance in progress"
          body={summary.message || 'Some things may not work until it is finished.'}
        />
      );
    case 'paused':
      return (
        <NoticeCard
          icon={PauseCircle}
          title={summary.count === 1 ? 'One feature is paused' : `${summary.count} features are paused`}
          body="Everything else is switched on."
        />
      );
    case 'clear':
      return <NoticeCard icon={CircleCheck} title="Nothing is paused" body="Every feature is switched on." />;
  }
}

export default function ServiceStatusScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { isLoaded, platformStatus, refetchPlatformStatus } = useRemoteConfig();
  const [error, setError] = useState<unknown>(null);
  const [refreshing, setRefreshing] = useState(false);
  const offline = useOffline(error);

  const refresh = useCallback(async () => {
    const result = await refetchPlatformStatus();
    setError(result.isError ? result.error : null);
  }, [refetchPlatformStatus]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const pullToRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const failed = error !== null;
  const summary = summariseServices(platformStatus);

  return (
    <Screen
      header={<ScreenBar title="Service status" subtitle="What is switched on or paused" onBack={() => router.back()} />}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => void pullToRefresh()} tintColor={colors.tint} colors={[colors.tint]} />
      }
    >
      <View style={styles.stack}>
        {failed && isLoaded ? (
          offline ? (
            <OfflineBanner error={error} message="You're offline. This is from your last check." />
          ) : (
            <ErrorBanner message="Couldn't refresh. This is from your last check." onRetry={() => void refresh()} />
          )
        ) : null}

        {!isLoaded && !failed ? <ListSkeleton variant="list" rows={7} /> : null}

        {!isLoaded && failed ? (
          <EmptyState
            icon={WifiOff}
            title={offline ? "You're offline" : "Couldn't load the status"}
            body="Check your connection, then try again."
            actionLabel="Try again"
            onAction={() => void refresh()}
          />
        ) : null}

        {isLoaded ? (
          <>
            <SummaryNotice summary={summary} />
            <ListGroup header="Features">
              {serviceLines(platformStatus).map((line) => (
                <ListRow
                  key={line.key}
                  icon={ICONS[line.key]}
                  title={line.title}
                  status={line.on ? { label: 'On', tone: 'success' } : { label: 'Paused', tone: 'warning' }}
                  testID={`service-${line.key}`}
                />
              ))}
            </ListGroup>
            <InfoLine text="This shows what TENCOINX has switched on or paused. It can't see problems at banks or other providers. If something isn't working, contact support." />
          </>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.xl },
});
