import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, BellOff, Settings, WifiOff } from 'lucide-react-native';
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
import { SegmentedControl, type Segment } from '@/components/ui/SegmentedControl';
import { NotificationRow } from '@/components/notifications/NotificationRow';
import { groupByDay } from '@/components/notifications/notificationModel';
import { useNotificationFeed, type FeedItem } from '@/components/notifications/useNotificationFeed';

type Filter = 'all' | 'unread';

/** The server lists the latest 50 and has no way to ask for older ones. */
const SERVER_PAGE_SIZE = 50;

export default function NotificationsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const feed = useNotificationFeed();
  const offline = useOffline(feed.error);
  const [filter, setFilter] = useState<Filter>('all');

  const visible = useMemo(
    () => (filter === 'unread' ? feed.items.filter((item) => !item.read) : feed.items),
    [feed.items, filter],
  );
  // `now` is read when the list changes, so a day label never lags a refresh
  const days = useMemo(() => groupByDay(visible, Date.now()), [visible]);

  const segments = useMemo<readonly Segment<Filter>[]>(
    () => [
      { value: 'all', label: 'All' },
      { value: 'unread', label: 'Unread', accessibilityLabel: feed.unreadCount > 0 ? `Unread, ${feed.unreadCount}` : 'Unread' },
    ],
    [feed.unreadCount],
  );

  const open = useCallback(
    (item: FeedItem) => {
      feed.markRead(item.id);
      if (item.target) router.push(item.target as never);
    },
    [feed, router],
  );

  const hasRows = feed.items.length > 0;
  const failed = feed.error !== null;

  return (
    <Screen
      header={
        <ScreenBar
          title="Notifications"
          onBack={() => router.back()}
          action={{
            icon: Settings,
            accessibilityLabel: 'Notification settings',
            onPress: () => router.push('/notification-preferences' as never),
          }}
        />
      }
      refreshControl={
        <RefreshControl
          refreshing={feed.refreshing}
          onRefresh={() => void feed.refresh()}
          tintColor={colors.tint}
          colors={[colors.tint]}
        />
      }
    >
      <View style={styles.stack}>
        {failed && hasRows ? (
          offline ? (
            <OfflineBanner error={feed.error} message="You're offline. These notifications may be out of date." />
          ) : (
            <ErrorBanner
              message={requestErrorText(feed.error, "Couldn't refresh your notifications. Check your connection, then try again.")}
              onRetry={() => void feed.refresh()}
            />
          )
        ) : null}

        {hasRows ? (
          <View style={styles.controls}>
            <View style={styles.filter}>
              <SegmentedControl
                segments={segments}
                value={filter}
                onChange={setFilter}
                kind="tablist"
                accessibilityLabel="Notifications shown"
              />
            </View>
            {feed.unreadCount > 0 ? (
              <Button label="Mark all as read" variant="text" onPress={feed.markAllRead} />
            ) : null}
          </View>
        ) : null}

        {feed.loading ? <ListSkeleton variant="list" rows={6} /> : null}

        {!feed.loading && !hasRows ? (
          failed ? (
            <EmptyState
              icon={offline ? WifiOff : Bell}
              title={offline ? "You're offline" : "Couldn't load your notifications"}
              body={
                offline
                  ? 'Connect to the internet to see your notifications.'
                  : requestErrorText(feed.error, 'Check your connection, then try again.')
              }
              actionLabel="Try again"
              onAction={() => void feed.refresh()}
            />
          ) : (
            <EmptyState
              icon={BellOff}
              title="No notifications yet"
              body="Deposits, withdrawals, trades and account updates will show up here."
            />
          )
        ) : null}

        {hasRows && visible.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="You're all caught up"
            body="There is nothing unread."
            actionLabel="Show all"
            onAction={() => setFilter('all')}
          />
        ) : null}

        {days.map((day) => (
          <ListGroup key={day.key} header={day.label}>
            {day.items.map((item) => (
              <NotificationRow key={item.id} item={item} onPress={open} />
            ))}
          </ListGroup>
        ))}

        {feed.items.length >= SERVER_PAGE_SIZE ? <InfoLine text={`Showing your latest ${SERVER_PAGE_SIZE} notifications.`} /> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.lg },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  filter: { width: 176 },
});
