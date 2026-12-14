import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { FileQuestion } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';
import { useOffline } from '@/hooks/useOffline';
import { useToast } from '@/hooks/useToast';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { requestErrorText } from '@/components/ui/requestError';
import { layout, radii, spacing } from '@/constants/layout';
import { openExternalLink } from '@/utils/openLink';
import { DetailHero, DetailSections, StatusExplainer, TakenBack, TradeProgress } from './DetailBody';
import { aboutTransaction } from '@/components/support/supportModel';
import { buildDetail } from './detail';
import { useGoBack } from './hooks';
import { isNotFound, useTransaction } from './queries';
import { shareReceipt } from './receipt';
import type { TxKind } from './types';

const LOAD_FALLBACK = "Couldn't load this transaction. Check your connection, then try again.";

export interface DetailScreenProps {
  kind: TxKind;
  reference: string;
}

/**
 * One transaction, whatever its kind: the same hero, status explanation and sections, with the rows that kind needs.
 * Actions are pinned below: the one gold button (share the receipt, or for a buy waiting for payment, go back to its
 * payment details) and "Get help with this", which opens a support request with this transaction filled in.
 */
export function DetailScreen({ kind, reference }: DetailScreenProps) {
  const router = useRouter();
  const goBack = useGoBack();
  const toast = useToast();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const feed = useTransaction(kind, reference);
  const offline = useOffline(feed.error);
  const [sharing, setSharing] = useState(false);
  const [pulling, setPulling] = useState(false);

  const detail = useMemo(() => (feed.tx ? buildDetail(feed.tx) : null), [feed.tx]);
  const failed = feed.error !== null && feed.error !== undefined;
  const notFound = reference.length === 0 || (failed && !detail && isNotFound(feed.error));

  const refresh = useCallback(async () => {
    setPulling(true);
    try {
      await feed.refresh();
    } finally {
      setPulling(false);
    }
  }, [feed]);

  const share = useCallback(async () => {
    if (!detail?.receipt || sharing) return;
    setSharing(true);
    const result = await shareReceipt(detail.receipt);
    setSharing(false);
    if (result === 'unavailable') toast('Sharing is not available on this device.', { tone: 'error' });
    if (result === 'failed') toast("Couldn't make the receipt. Try again.", { tone: 'error' });
  }, [detail, sharing, toast]);

  const txForHelp = feed.tx;
  const getHelp = useCallback(() => {
    if (!txForHelp) return;
    router.push({ pathname: '/support/new', params: aboutTransaction(txForHelp) } as never);
  }, [router, txForHelp]);

  // The Buy screen shows the order's payment details when it is opened with the order's reference
  const openPayment = useCallback(() => {
    router.push({ pathname: '/crypto/buy', params: { reference } } as never);
  }, [router, reference]);

  const header = <ScreenBar title="Transaction" onBack={goBack} />;

  if (notFound) {
    return (
      <Screen header={header} testID="detail-not-found">
        <EmptyState
          icon={FileQuestion}
          title="Transaction not found"
          body="It may have been removed, or the link is out of date. Your history lists everything on your account."
          actionLabel="Back to transactions"
          onAction={() => router.replace('/transaction/transactions' as never)}
        />
      </Screen>
    );
  }

  if (!detail) {
    return (
      <Screen header={header} testID="detail-loading">
        {failed ? (
          <ErrorBanner
            tone={offline ? 'offline' : 'error'}
            message={offline ? "You're offline. Reconnect to see this transaction." : requestErrorText(feed.error, LOAD_FALLBACK)}
            onRetry={offline ? undefined : () => void refresh()}
          />
        ) : (
          <DetailSkeleton />
        )}
      </Screen>
    );
  }

  const primary = detail.awaitingPayment
    ? { label: 'View payment details', onPress: openPayment, loading: false }
    : detail.receipt
      ? { label: 'Share receipt', onPress: () => void share(), loading: sharing }
      : null;

  return (
    <Screen header={header} scroll={false} bottomInset={0} testID="detail-screen">
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]} />}
        contentContainerStyle={styles.content}
      >
        {failed ? (
          <ErrorBanner
            tone={offline ? 'offline' : 'error'}
            message={offline ? "You're offline. Showing the last details we have." : "Couldn't refresh. Showing the last details we have."}
            onRetry={offline ? undefined : () => void refresh()}
          />
        ) : null}
        <DetailHero detail={detail} />
        <StatusExplainer detail={detail} />
        <TakenBack detail={detail} />
        <TradeProgress detail={detail} />
        <DetailSections detail={detail} />
        {detail.explorer ? (
          <Button
            label={`View on ${detail.explorer.name}`}
            variant="secondary"
            onPress={() => void openExternalLink(detail.explorer?.url ?? '')}
            testID="open-explorer"
          />
        ) : null}
      </ScrollView>
      <View
        style={[styles.footer, { backgroundColor: colors.background, borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom, spacing.lg) }]}
      >
        {primary ? <Button label={primary.label} onPress={primary.onPress} loading={primary.loading} testID="detail-primary" /> : null}
        <Button
          label="Get help with this"
          variant={primary ? 'text' : 'secondary'}
          fullWidth
          onPress={getHelp}
          testID="detail-help"
        />
      </View>
    </Screen>
  );
}

function DetailSkeleton() {
  return (
    <View style={styles.skeleton} testID="detail-skeleton" accessibilityLabel="Loading transaction" accessibilityRole="progressbar">
      <Skeleton height={196} radius={radii.hero} />
      <Skeleton height={72} radius={radii.card} />
      <Skeleton height={176} radius={radii.card} />
      <Skeleton height={132} radius={radii.card} />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: layout.sectionGap, paddingBottom: spacing.xl },
  skeleton: { gap: layout.sectionGap },
  // Pinned actions run edge to edge of the screen, past the 16 pt page padding
  footer: {
    marginHorizontal: -layout.screenPadding,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.md,
    gap: spacing.xs,
    borderTopWidth: layout.hairline,
  },
});
