import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  TouchableOpacity,
  Animated,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import {
  ShieldCheck,
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  AlertTriangle,
  Gift,
  TrendingUp,
  TrendingDown,
  Smartphone,
  ShieldAlert,
  CheckCircle,
  Zap,
  Settings,
  Trash2,
  CheckCheck,
  X,
  ChevronRight,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/contexts/ThemeContext';
import { useNotifications, SmartAlert } from '@/contexts/NotificationContext';
import { Lock } from 'lucide-react-native';

const getIcon = (type: SmartAlert['type']) => {
  switch (type) {
    case 'large_withdrawal': return AlertTriangle;
    case 'new_device': return Smartphone;
    case 'price_drop': return TrendingDown;
    case 'price_surge': return TrendingUp;
    case 'failed_login': return ShieldAlert;
    case 'suspicious_tx': return ShieldAlert;
    case 'kyc_update': return CheckCircle;
    case 'deposit': return ArrowDownLeft;
    case 'withdraw': return ArrowUpRight;
    case 'security': return ShieldCheck;
    case 'promo': return Gift;
    case 'system': return Bell;
    case 'account_frozen': return ShieldAlert;
    case 'account_suspended': return ShieldAlert;
    case 'maintenance': return AlertTriangle;
    case 'app_update': return Zap;
    case 'verification_required': return ShieldCheck;
    default: return Bell;
  }
};

const getSeverityColor = (severity: SmartAlert['severity'], colors: any) => {
  switch (severity) {
    case 'critical': return colors.danger;
    case 'warning': return colors.warning;
    case 'info': return colors.info;
    default: return colors.textSecondary;
  }
};

const getTypeColor = (type: SmartAlert['type'], colors: any) => {
  switch (type) {
    case 'large_withdrawal': return colors.danger;
    case 'new_device': return colors.warning;
    case 'price_drop': return colors.danger;
    case 'price_surge': return colors.success;
    case 'failed_login': return colors.danger;
    case 'suspicious_tx': return colors.warning;
    case 'kyc_update': return colors.success;
    case 'deposit': return colors.success;
    case 'withdraw': return colors.primary;
    case 'security': return colors.info;
    case 'promo': return colors.primary;
    case 'system': return colors.textSecondary;
    case 'account_frozen': return colors.danger;
    case 'account_suspended': return colors.danger;
    case 'maintenance': return colors.warning;
    case 'app_update': return colors.info;
    case 'verification_required': return colors.warning;
    default: return colors.textSecondary;
  }
};

function formatTimeAgo(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

function AlertItem({ alert, colors, onPress, onDismiss, canDismiss }: {
  alert: SmartAlert;
  colors: any;
  onPress: (alert: SmartAlert) => void;
  onDismiss: (id: string) => void;
  canDismiss: boolean;
}) {
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const Icon = getIcon(alert.type);
  const iconColor = getTypeColor(alert.type, colors);
  const severityColor = getSeverityColor(alert.severity, colors);
  const isCritical = alert.severity === 'critical';

  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isCritical && !alert.read) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 0.6, duration: 1000, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    }
  }, [isCritical, alert.read, pulseAnim]);

  const handleDismiss = useCallback(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: -80, duration: 250, useNativeDriver: true }),
    ]).start(() => onDismiss(alert.id));
  }, [alert.id, fadeAnim, slideAnim, onDismiss]);

  return (
    <Animated.View style={[{ opacity: fadeAnim, transform: [{ translateX: slideAnim }] }]}>
      <TouchableOpacity
        style={[
          styles.alertRow,
          {
            backgroundColor: alert.read ? colors.background : colors.surface,
            borderColor: isCritical && !alert.read ? severityColor + '40' : colors.border,
            borderLeftWidth: isCritical ? 3 : 0,
            borderLeftColor: severityColor,
          },
        ]}
        onPress={() => onPress(alert)}
        activeOpacity={0.7}
        testID={`alert-${alert.id}`}
      >
        {!alert.read && (
          <Animated.View
            style={[
              styles.unreadIndicator,
              { backgroundColor: severityColor, opacity: isCritical ? pulseAnim : 1 },
            ]}
          />
        )}
        <View style={[styles.alertIcon, { backgroundColor: iconColor + '15' }]}>
          <Icon size={18} color={iconColor} />
        </View>
        <View style={styles.alertContent}>
          <View style={styles.alertTitleRow}>
            <Text
              style={[
                styles.alertTitle,
                { color: colors.text, fontWeight: alert.read ? '500' as const : '700' as const },
              ]}
              numberOfLines={1}
            >
              {alert.title}
            </Text>
            {isCritical && !alert.read && (
              <View style={[styles.severityBadge, { backgroundColor: severityColor + '20' }]}>
                <Zap size={10} color={severityColor} />
                <Text style={[styles.severityText, { color: severityColor }]}>URGENT</Text>
              </View>
            )}
          </View>
          <Text style={[styles.alertMessage, { color: colors.textSecondary }]} numberOfLines={2}>
            {alert.message}
          </Text>
          <View style={styles.alertFooter}>
            <Text style={[styles.alertTime, { color: colors.textMuted }]}>
              {formatTimeAgo(alert.timestamp)}
            </Text>
            {alert.actionUrl && (
              <View style={styles.actionLink}>
                <Text style={[styles.actionLinkText, { color: colors.primary }]}>View</Text>
                <ChevronRight size={12} color={colors.primary} />
              </View>
            )}
          </View>
        </View>
        {canDismiss ? (
          <TouchableOpacity
            style={styles.dismissBtn}
            onPress={handleDismiss}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <X size={14} color={colors.textMuted} />
          </TouchableOpacity>
        ) : (
          <View style={styles.dismissBtn}>
            <Lock size={12} color={colors.textMuted} />
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function NotificationsScreen() {
  const { colors } = useTheme();
  const {
    alerts,
    unreadCount,
    userNotifyLoading,
    userNotifyRefetch,
    notifyTypesRefetch,
    markAsRead,
    markAllAsRead,
    dismissAlert,
    clearAll,
    getAlertsByCategory,
    notifyCategories,
    canDismissAlert,
  } = useNotifications();
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState<string>('all');

  const activeCategoryLabel = useMemo(
    () => notifyCategories.find(c => c.key === activeCategory)?.label ?? activeCategory,
    [notifyCategories, activeCategory],
  );

  const filteredAlerts = useMemo(() => {
    return getAlertsByCategory(activeCategory);
  }, [getAlertsByCategory, activeCategory]);

  const loadNotifications = useCallback(() => {
    void userNotifyRefetch?.();
    void notifyTypesRefetch?.();
  }, [notifyTypesRefetch, userNotifyRefetch]);

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [loadNotifications]),
  );

  const handleAlertPress = useCallback((alert: SmartAlert) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    markAsRead(alert.id);

    if (alert.actionUrl) {
      router.push(alert.actionUrl as any);
    } else if (alert.type === 'new_device') {
      Alert.alert(
        'New Device Detected',
        `${alert.message}\n\nWas this you?`,
        [
          { text: 'Not Me — Freeze Account', style: 'destructive', onPress: () => Alert.alert('Account Frozen', 'Your account has been temporarily frozen. Contact support to regain access.') },
          { text: 'Yes, It Was Me', style: 'default' },
        ]
      );
    } else if (alert.type === 'large_withdrawal') {
      Alert.alert(
        'Large Withdrawal Alert',
        `${alert.message}\n\nDid you authorize this?`,
        [
          { text: 'No — Cancel & Freeze', style: 'destructive', onPress: () => Alert.alert('Blocked', 'The transaction has been flagged and your account is under review.') },
          { text: 'Yes, I Authorized', style: 'default' },
        ]
      );
    } else if (alert.type === 'failed_login') {
      Alert.alert(
        'Security Alert',
        alert.message,
        [
          { text: 'Change Password', onPress: () => router.push('/settings' as any) },
          { text: 'Dismiss', style: 'cancel' },
        ]
      );
    }
  }, [markAsRead, router]);

  const handleDismiss = useCallback((id: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    dismissAlert(id);
  }, [dismissAlert]);

  const handleClearAll = useCallback(() => {
    Alert.alert(
      'Clear All Notifications',
      'Are you sure you want to remove all notifications?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: () => {
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            clearAll();
          },
        },
      ]
    );
  }, [clearAll]);

  const handleMarkAllRead = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    markAllAsRead();
  }, [markAllAsRead]);

  const handleRefresh = useCallback(() => {
    loadNotifications();
  }, [loadNotifications]);

  const renderItem = useCallback(({ item }: { item: SmartAlert }) => (
    <AlertItem
      alert={item}
      colors={colors}
      onPress={handleAlertPress}
      onDismiss={handleDismiss}
      canDismiss={canDismissAlert(item.id)}
    />
  ), [colors, handleAlertPress, handleDismiss, canDismissAlert]);

  const keyExtractor = useCallback((item: SmartAlert) => item.id, []);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerShown: true,
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.text,
          title: 'Notifications',
          headerRight: () => (
            <View style={styles.headerActions}>
              {unreadCount > 0 && (
                <TouchableOpacity onPress={handleMarkAllRead} style={styles.headerBtn}>
                  <CheckCheck size={20} color={colors.primary} />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={() => router.push('/notification-preferences' as any)}
                style={styles.headerBtn}
              >
                <Settings size={20} color={colors.textSecondary} />
              </TouchableOpacity>
              {alerts.length > 0 && (
                <TouchableOpacity onPress={handleClearAll} style={styles.headerBtn}>
                  <Trash2 size={20} color={colors.danger} />
                </TouchableOpacity>
              )}
            </View>
          ),
        }}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.categoryBar, { borderBottomColor: colors.border }]}
        contentContainerStyle={styles.categoryBarContent}
      >
        {notifyCategories.map(cat => {
          const isActive = activeCategory === cat.key;
          const catAlerts = getAlertsByCategory(cat.key);
          const catUnread = catAlerts.filter(a => !a.read).length;
          return (
            <TouchableOpacity
              key={cat.key}
              style={[
                styles.categoryChip,
                {
                  backgroundColor: isActive ? colors.primary : colors.surfaceLight,
                },
              ]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setActiveCategory(cat.key);
              }}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.categoryLabel,
                  { color: isActive ? '#FFF' : colors.textSecondary },
                ]}
              >
                {cat.label}
              </Text>
              {catUnread > 0 && (
                <View style={[styles.categoryBadge, { backgroundColor: isActive ? '#FFF' : colors.danger }]}>
                  <Text style={[styles.categoryBadgeText, { color: isActive ? colors.primary : '#FFF' }]}>
                    {catUnread}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {unreadCount > 0 && (
        <View style={[styles.unreadBanner, { backgroundColor: colors.primary + '10' }]}>
          <Bell size={14} color={colors.primary} />
          <Text style={[styles.unreadBannerText, { color: colors.primary }]}>
            {unreadCount} unread notification{unreadCount > 1 ? 's' : ''}
          </Text>
        </View>
      )}

      <FlatList
        data={filteredAlerts}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.list,
          filteredAlerts.length === 0 && styles.emptyList,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={userNotifyLoading}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListEmptyComponent={
          userNotifyLoading ? (
            <View style={styles.emptyState}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.emptySub, { color: colors.textSecondary, marginTop: 16 }]}>
                Loading notifications…
              </Text>
            </View>
          ) : (
            <View style={styles.emptyState}>
              <View style={[styles.emptyIcon, { backgroundColor: colors.surfaceLight }]}>
                <Bell size={32} color={colors.textMuted} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No Notifications</Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                {activeCategory === 'all'
                  ? "You're all caught up! Check back later."
                  : `No ${activeCategoryLabel} notifications yet.`}
              </Text>
            </View>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headerBtn: { padding: 6 },
  categoryBar: {
    flexGrow: 0,
    borderBottomWidth: 1,
  },
  categoryBarContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  categoryLabel: { fontSize: 13, fontWeight: '600' as const },
  categoryBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  categoryBadgeText: { fontSize: 10, fontWeight: '800' as const },
  unreadBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  unreadBannerText: { fontSize: 13, fontWeight: '600' as const },
  list: { padding: 16, paddingBottom: 40 },
  emptyList: { flex: 1 },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
    gap: 12,
  },
  unreadIndicator: {
    position: 'absolute',
    top: 16,
    left: 6,
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  alertIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
  },
  alertContent: { flex: 1 },
  alertTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 3,
  },
  alertTitle: { fontSize: 15, flex: 1 },
  severityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  severityText: { fontSize: 9, fontWeight: '800' as const, letterSpacing: 0.5 },
  alertMessage: { fontSize: 13, lineHeight: 18 },
  alertFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  alertTime: { fontSize: 11 },
  actionLink: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  actionLinkText: { fontSize: 12, fontWeight: '600' as const },
  dismissBtn: {
    padding: 4,
    marginTop: 2,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: { fontSize: 18, fontWeight: '700' as const, marginBottom: 8 },
  emptySub: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
});
