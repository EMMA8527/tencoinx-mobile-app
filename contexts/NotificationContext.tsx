import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import secureStorage from "@/utils/secureStorage";
import createContextHook from "@nkzw/create-context-hook";
import { useApi } from "@/contexts/ApiContext";
import { useAuth } from "@/contexts/AuthContext";

// Well-known alert types (icons/colors/categories are defined for these). Backend
// notification types from getNotifyTypes are used directly, so `type` also accepts
// any other string value.
export type SmartAlertType =
  | "large_withdrawal"
  | "new_device"
  | "price_drop"
  | "price_surge"
  | "failed_login"
  | "suspicious_tx"
  | "kyc_update"
  | "deposit"
  | "withdraw"
  | "security"
  | "promo"
  | "system"
  | "account_frozen"
  | "account_suspended"
  | "maintenance"
  | "app_update"
  | "verification_required";

export interface SmartAlert {
  id: string;
  type: SmartAlertType | (string & {});
  title: string;
  message: string;
  severity: "info" | "warning" | "critical";
  timestamp: number;
  read: boolean;
  actionUrl?: string;
  meta?: Record<string, string>;
  persistent?: boolean;
}

// Notification type option returned by getNotifyTypes
export interface NotifyType {
  value: string;
  label: string;
}

// Category tab shown in the Notifications filter bar (built from getNotifyTypes)
export interface NotifyCategory {
  key: string;
  label: string;
}

// Raw notification shape returned by getUserNotify (getNotificationQuery.data.data)
interface BackendNotification {
  id: string;
  type?: string;
  title?: string;
  body?: string;
  read?: boolean;
  metaData?: Record<string, string>;
  createdAt?: string;
}

// Use the backend `type` (one of getNotifyTypes `value`, e.g. "WITHDRAW") directly
// as the alert type, lowercased so it lines up with the screen's lowercase
// icon/color/category keys ("withdraw", "deposit", …). Unknown values still render
// via the default icon/color fallbacks.
const mapBackendType = (value?: string): SmartAlert["type"] =>
  (value ?? "system").toLowerCase();

// Backend supplies no severity — infer it from the normalized type.
const CRITICAL_TYPES: string[] = [
  "large_withdrawal",
  "failed_login",
  "account_frozen",
  "account_suspended",
];
const WARNING_TYPES: string[] = ["new_device", "suspicious_tx", "withdraw"];

const inferSeverity = (type: string): SmartAlert["severity"] => {
  if (CRITICAL_TYPES.includes(type)) return "critical";
  if (WARNING_TYPES.includes(type)) return "warning";
  return "info";
};

const mapNotification = (raw: BackendNotification): SmartAlert => {
  const type = mapBackendType(raw.type);
  return {
    id: raw.id,
    type,
    title: raw.title ?? "",
    message: raw.body ?? "",
    severity: inferSeverity(type),
    timestamp: raw.createdAt ? new Date(raw.createdAt).getTime() : Date.now(),
    read: raw.read ?? false,
    meta: raw.metaData,
  };
};

const STORAGE_KEY_ALERTS = "tcx_smart_alerts";
const STORAGE_KEY_INJECTED_NEWS = "tcx_injected_news_ids";

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

const PERSISTENT_TYPES: SmartAlert["type"][] = [
  "kyc_update",
  "account_frozen",
  "account_suspended",
  "verification_required",
];

const isAlertPersistent = (alert: SmartAlert): boolean => {
  if (alert.persistent) return true;
  if (PERSISTENT_TYPES.includes(alert.type)) return true;
  return false;
};

// Only news made on the phone expires. Dropping the server's own rows made Home's unread count disagree with the list
const isAlertExpired = (alert: SmartAlert): boolean => {
  if (!alert.id.startsWith("news-")) return false;
  if (isAlertPersistent(alert)) return false;
  return Date.now() - alert.timestamp > TWENTY_FOUR_HOURS_MS;
};

export const [NotificationProvider, useNotifications] = createContextHook(
  () => {
    const {
      getUserNotify,
      getNotifyTypes,
      userNotifyLoading,
      userNotifyRefetch,
      notifyTypesRefetch,
    } = useApi();
    const [alerts, setAlerts] = useState<SmartAlert[]>([]);
    const [isLoaded, setIsLoaded] = useState<boolean>(false);
    const [injectedNewsIds, setInjectedNewsIds] = useState<string[]>([]);
    const injectedNewsIdsRef = useRef<string[]>([]);

    useEffect(() => {
      const load = async () => {
        try {
          const [storedAlerts, storedInjected] = await Promise.all(
            [
              secureStorage.getItem(STORAGE_KEY_ALERTS),
              secureStorage.getItem(STORAGE_KEY_INJECTED_NEWS),
            ],
          );
          if (storedAlerts) {
            const parsed = JSON.parse(storedAlerts) as SmartAlert[];
            const filtered = parsed.filter((a) => !isAlertExpired(a));
            setAlerts(filtered);
            if (filtered.length !== parsed.length) {
              console.log(
                "[Notifications] Auto-expired",
                parsed.length - filtered.length,
                "alerts older than 24h",
              );
              void secureStorage.setItem(
                STORAGE_KEY_ALERTS,
                JSON.stringify(filtered),
              );
            }
          }
          if (storedInjected) {
            const ids = JSON.parse(storedInjected) as string[];
            setInjectedNewsIds(ids);
            injectedNewsIdsRef.current = ids;
          }
        } catch (e) {
          console.log("[Notifications] Failed to load saved alerts:", e);
        } finally {
          setIsLoaded(true);
        }
      };
      void load();
    }, []);

    // Logged out: the next customer on this phone must not see these, not even while their own list is empty
    const { isAuthenticated, isLoading: authLoading } = useAuth();
    useEffect(() => {
      if (authLoading || isAuthenticated) return;
      setAlerts([]);
      void secureStorage.removeItem(STORAGE_KEY_ALERTS);
    }, [authLoading, isAuthenticated]);

    // Replace local alerts with real backend notifications from getUserNotify.
    // Preserves local read state (by id) and locally-injected news alerts across
    // refetches; drops nothing that the backend still returns.
    useEffect(() => {
      const raw = getUserNotify as BackendNotification[];
      if (!raw || raw.length === 0) return;
      const mapped = raw.map(mapNotification);
      setAlerts((prev) => {
        const readIds = new Set(
          prev.filter((a) => a.read).map((a) => a.id),
        );
        const withReadState = mapped.map((a) =>
          readIds.has(a.id) ? { ...a, read: true } : a,
        );
        const backendIds = new Set(mapped.map((a) => a.id));
        // Keep locally-injected news alerts that aren't part of the backend feed.
        const localNews = prev.filter(
          (a) => a.id.startsWith("news-") && !backendIds.has(a.id),
        );
        const next = [...withReadState, ...localNews];
        void secureStorage.setItem(STORAGE_KEY_ALERTS, JSON.stringify(next));
        return next;
      });
    }, [getUserNotify]);

    useEffect(() => {
      const interval = setInterval(() => {
        setAlerts((prev) => {
          const filtered = prev.filter((a) => !isAlertExpired(a));
          if (filtered.length !== prev.length) {
            console.log(
              "[Notifications] Periodic cleanup: removed",
              prev.length - filtered.length,
              "expired alerts",
            );
            void secureStorage.setItem(
              STORAGE_KEY_ALERTS,
              JSON.stringify(filtered),
            );
            return filtered;
          }
          return prev;
        });
      }, 60000);
      return () => clearInterval(interval);
    }, []);

    const markAsRead = useCallback((alertId: string) => {
      setAlerts((prev) => {
        const next = prev.map((a) =>
          a.id === alertId ? { ...a, read: true } : a,
        );
        void secureStorage.setItem(STORAGE_KEY_ALERTS, JSON.stringify(next));
        return next;
      });
    }, []);

    const markAllAsRead = useCallback(() => {
      setAlerts((prev) => {
        const next = prev.map((a) => ({ ...a, read: true }));
        void secureStorage.setItem(STORAGE_KEY_ALERTS, JSON.stringify(next));
        return next;
      });
    }, []);

    const dismissAlert = useCallback((alertId: string) => {
      setAlerts((prev) => {
        const target = prev.find((a) => a.id === alertId);
        if (target && isAlertPersistent(target)) {
          console.log(
            "[Notifications] Cannot dismiss persistent alert:",
            alertId,
          );
          return prev;
        }
        const next = prev.filter((a) => a.id !== alertId);
        void secureStorage.setItem(STORAGE_KEY_ALERTS, JSON.stringify(next));
        return next;
      });
    }, []);

    const clearAll = useCallback(() => {
      setAlerts((prev) => {
        const persistent = prev.filter((a) => isAlertPersistent(a));
        if (persistent.length > 0) {
          console.log(
            "[Notifications] Kept",
            persistent.length,
            "persistent alerts during clear all",
          );
          void secureStorage.setItem(
            STORAGE_KEY_ALERTS,
            JSON.stringify(persistent),
          );
          return persistent;
        }
        void secureStorage.removeItem(STORAGE_KEY_ALERTS);
        return [];
      });
    }, []);

    const addAlert = useCallback((alert: SmartAlert) => {
      setAlerts((prev) => {
        const exists = prev.find((a) => a.id === alert.id);
        if (exists) return prev;
        const next = [alert, ...prev];
        void secureStorage.setItem(STORAGE_KEY_ALERTS, JSON.stringify(next));
        return next;
      });
    }, []);

    const injectNewsAsNotifications = useCallback(
      (
        publishedNews: Array<{
          id: string;
          title: string;
          body: string;
          category: string;
          publishedAt?: string;
          createdAt: string;
        }>,
      ) => {
        const currentIds = injectedNewsIdsRef.current;
        const newNews = publishedNews.filter((n) => !currentIds.includes(n.id));
        if (newNews.length === 0) return;

        const newAlerts: SmartAlert[] = newNews.map((n) => ({
          id: `news-${n.id}`,
          type: "system" as const,
          title: n.title,
          message: n.body,
          severity: "info" as const,
          timestamp: new Date(n.publishedAt ?? n.createdAt).getTime(),
          read: false,
          meta: { category: n.category, source: "admin_news" },
        }));

        setAlerts((prev) => {
          const filtered = newAlerts.filter(
            (na) => !prev.find((a) => a.id === na.id),
          );
          if (filtered.length === 0) return prev;
          const next = [...filtered, ...prev];
          void secureStorage.setItem(STORAGE_KEY_ALERTS, JSON.stringify(next));
          return next;
        });

        const updatedIds = [...currentIds, ...newNews.map((n) => n.id)];
        setInjectedNewsIds(updatedIds);
        injectedNewsIdsRef.current = updatedIds;
        void secureStorage.setItem(
          STORAGE_KEY_INJECTED_NEWS,
          JSON.stringify(updatedIds),
        );
        console.log(
          "[Notifications] Injected",
          newNews.length,
          "news as notifications",
        );
      },
      [],
    );

    const unreadCount = useMemo(
      () => alerts.filter((a) => !a.read).length,
      [alerts],
    );

    const criticalAlerts = useMemo(
      () => alerts.filter((a) => a.severity === "critical" && !a.read),
      [alerts],
    );

    const getAlertsByType = useCallback(
      (type: SmartAlert["type"]) => {
        return alerts.filter((a) => a.type === type);
      },
      [alerts],
    );

    // Category filter is driven by getNotifyTypes: an "All" tab plus one tab per
    // notification type (its `value` lowercased to match the alert `type`).
    const notifyCategories = useMemo<NotifyCategory[]>(
      () => [
        { key: "all", label: "All" },
        ...(getNotifyTypes as NotifyType[]).map((t) => ({
          key: t.value.toLowerCase(),
          label: t.label,
        })),
      ],
      [getNotifyTypes],
    );

    const getAlertsByCategory = useCallback(
      (category: string) => {
        if (category === "all") return alerts;
        return alerts.filter((a) => a.type === category);
      },
      [alerts],
    );

    const canDismissAlert = useCallback(
      (alertId: string): boolean => {
        const target = alerts.find((a) => a.id === alertId);
        if (!target) return false;
        return !isAlertPersistent(target);
      },
      [alerts],
    );

    return useMemo(
      () => ({
        alerts,
        isLoaded,
        userNotifyLoading,
        userNotifyRefetch,
        notifyTypesRefetch,
        unreadCount,
        criticalAlerts,
        markAsRead,
        markAllAsRead,
        dismissAlert,
        clearAll,
        addAlert,
        injectNewsAsNotifications,
        getAlertsByType,
        getAlertsByCategory,
        notifyCategories,
        canDismissAlert,
      }),
      [
        alerts,
        isLoaded,
        userNotifyLoading,
        userNotifyRefetch,
        notifyTypesRefetch,
        unreadCount,
        criticalAlerts,
        markAsRead,
        markAllAsRead,
        dismissAlert,
        clearAll,
        addAlert,
        injectNewsAsNotifications,
        getAlertsByType,
        getAlertsByCategory,
        notifyCategories,
        canDismissAlert,
      ],
    );
  },
);
