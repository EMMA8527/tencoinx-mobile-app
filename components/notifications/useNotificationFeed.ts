import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import secureStorage from '@/utils/secureStorage';
import { useApi } from '@/contexts/ApiContext';
import { useNotifications } from '@/contexts/NotificationContext';
import { parseNotifications, parseReadIds, rememberRead, type NotificationItem } from './notificationModel';

const READ_IDS_KEY = 'tcx_notification_read_ids';

export interface FeedItem extends NotificationItem {
  read: boolean;
}

export interface NotificationFeed {
  items: readonly FeedItem[];
  unreadCount: number;
  /** First load, with nothing to show yet. */
  loading: boolean;
  /** A reload while the list is already on screen. */
  refreshing: boolean;
  /** The error of the last reload; `null` after a good one. The list keeps its last rows. */
  error: unknown;
  refresh: () => Promise<void>;
  markRead: (id: string) => void;
  markAllRead: () => void;
}

/**
 * The notifications the server holds for this customer, with read and unread.
 *
 * The server stores `read` but has no endpoint that changes it (profile.controller.ts offers only the list), so reading
 * is kept on the phone: a list of ids in secure storage, and the shared NotificationContext so the badge on Home agrees.
 * The list is read from the shared query rather than NotificationContext.alerts, which drops anything older than a day
 * and loses the `metaData` the screen needs to open what a notification is about.
 */
export function useNotificationFeed(): NotificationFeed {
  const { getUserNotify, userNotifyLoading, userNotifyRefetch } = useApi();
  const { alerts, markAsRead, markAllAsRead } = useNotifications();
  const [readIds, setReadIds] = useState<readonly string[]>([]);
  const readIdsRef = useRef<readonly string[]>([]);
  const [error, setError] = useState<unknown>(null);

  const remember = useCallback((ids: readonly string[]) => {
    const next = rememberRead(readIdsRef.current, ids);
    if (next === readIdsRef.current) return;
    readIdsRef.current = next;
    setReadIds(next);
    void secureStorage.setItem(READ_IDS_KEY, JSON.stringify(next));
  }, []);

  useEffect(() => {
    let active = true;
    secureStorage
      .getItem(READ_IDS_KEY)
      .then((stored) => {
        if (!active) return;
        // Anything read while the storage was loading is kept
        const merged = rememberRead(parseReadIds(stored), readIdsRef.current);
        readIdsRef.current = merged;
        setReadIds(merged);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    const result = await userNotifyRefetch();
    setError(result.isError ? result.error : null);
  }, [userNotifyRefetch]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const parsed = useMemo(() => parseNotifications(getUserNotify), [getUserNotify]);

  const items = useMemo<readonly FeedItem[]>(() => {
    const local = new Set(readIds);
    const shared = new Set(alerts.filter((alert) => alert.read).map((alert) => alert.id));
    return parsed.map((item) => ({ ...item, read: item.serverRead || local.has(item.id) || shared.has(item.id) }));
  }, [parsed, readIds, alerts]);

  const unreadCount = useMemo(() => items.filter((item) => !item.read).length, [items]);

  const markRead = useCallback(
    (id: string) => {
      remember([id]);
      markAsRead(id);
    },
    [markAsRead, remember],
  );

  const markAllRead = useCallback(() => {
    remember(items.filter((item) => !item.read).map((item) => item.id));
    markAllAsRead();
  }, [items, markAllAsRead, remember]);

  const hasRows = items.length > 0;
  return {
    items,
    unreadCount,
    loading: userNotifyLoading && !hasRows,
    refreshing: userNotifyLoading && hasRows,
    error,
    refresh,
    markRead,
    markAllRead,
  };
}
