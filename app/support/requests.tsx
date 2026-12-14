import React, { useCallback, useMemo } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { MessageSquare, Plus, WifiOff } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { spacing } from '@/constants/layout';
import { useOffline } from '@/hooks/useOffline';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { InfoLine } from '@/components/ui/InfoLine';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { requestErrorText } from '@/components/ui/requestError';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { RequestRow } from '@/components/support/RequestRow';
import { useRequestList } from '@/components/support/useSupportData';
import type { TicketRow } from '@/components/support/supportModel';

/** Everything the customer has asked us, latest activity first. An answer not read yet is marked in words as well as colour. */
export default function RequestsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const list = useRequestList();
  const offline = useOffline(list.error);

  // Coming back from a conversation: what was read and what arrived is up to date
  const { refresh } = list;
  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  // Read when the list changes, so a day label never lags a refresh
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const now = useMemo(() => Date.now(), [list.rows]);

  const ask = () => router.push('/support/new' as never);
  const open = (row: TicketRow) => router.push({ pathname: '/support/request', params: { id: row.id } } as never);

  const hasRows = list.rows.length > 0;
  const failed = list.error !== null && list.error !== undefined;
  const unread = list.rows.filter((row) => row.unread).length;

  return (
    <Screen
      header={
        <ScreenBar
          title="Your requests"
          subtitle={unread > 0 ? (unread === 1 ? '1 new answer' : `${unread} new answers`) : undefined}
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/support/contact-support' as never))}
          action={{ icon: Plus, accessibilityLabel: 'Ask for help', onPress: ask, testID: 'requests-ask' }}
        />
      }
      refreshControl={
        <RefreshControl
          refreshing={list.isRefreshing}
          onRefresh={() => void list.refresh()}
          tintColor={colors.tint}
          colors={[colors.tint]}
        />
      }
      testID="requests-screen"
    >
      <View style={styles.stack}>
        {failed && hasRows ? (
          offline ? (
            <OfflineBanner error={list.error} message="You're offline. These requests may be out of date." />
          ) : (
            <ErrorBanner
              message={requestErrorText(list.error, "Couldn't refresh your requests. Check your connection, then try again.")}
              onRetry={() => void list.refresh()}
            />
          )
        ) : null}

        {list.isLoading ? <ListSkeleton variant="list" rows={5} testID="requests-skeleton" /> : null}

        {!list.isLoading && !hasRows ? (
          failed ? (
            <EmptyState
              icon={offline ? WifiOff : MessageSquare}
              title={offline ? "You're offline" : "Couldn't load your requests"}
              body={offline ? 'Connect to the internet to see your requests.' : requestErrorText(list.error, 'Check your connection, then try again.')}
              actionLabel="Try again"
              onAction={() => void list.refresh()}
            />
          ) : (
            <EmptyState
              icon={MessageSquare}
              title="No requests yet"
              body="Ask for help and we'll answer here, in the app."
              actionLabel="Ask for help"
              onAction={ask}
            />
          )
        ) : null}

        {hasRows ? (
          <ListGroup testID="requests-list">
            {list.rows.map((row) => (
              <RequestRow key={row.id} row={row} now={now} onPress={open} />
            ))}
          </ListGroup>
        ) : null}

        {list.dropped > 0 ? (
          <InfoLine
            tone="warning"
            text={
              list.dropped === 1
                ? "1 request can't be shown in this version of the app. Update the app, or contact support."
                : `${list.dropped} requests can't be shown in this version of the app. Update the app, or contact support.`
            }
          />
        ) : null}

        {hasRows && list.moreFailed ? (
          <ErrorBanner message="Couldn't load more requests." onRetry={list.loadMore} />
        ) : null}
        {hasRows && list.hasMore ? (
          <Button
            label="Show more"
            variant="secondary"
            onPress={list.loadMore}
            loading={list.isFetchingMore}
            testID="requests-more"
          />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.lg },
});
