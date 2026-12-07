import React, { useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from "react-native";
import { Stack } from "expo-router";
import {
  Bell,
  Mail,
  TrendingUp,
  Smartphone,
  ShieldAlert,
  Gift,
  Moon,
  Wallet,
  ArrowUpRight,
  CheckCircle,
  DollarSign,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/contexts/ThemeContext";
import {
  useNotifications,
  NotificationPreferences,
} from "@/contexts/NotificationContext";

interface PrefItem {
  icon: any;
  label: string;
  description: string;
  color: string;
  prefKey: keyof NotificationPreferences;
}

export default function NotificationPreferencesScreen() {
  const { colors } = useTheme();
  const { preferences, updatePreferences } = useNotifications();

  const handleToggle = useCallback(
    (key: keyof NotificationPreferences, value: boolean) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      updatePreferences({ [key]: value });
    },
    [updatePreferences],
  );

  const handleThresholdChange = useCallback(
    (
      key: "withdrawalThreshold" | "priceThreshold",
      direction: "up" | "down",
    ) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const current = preferences[key];
      const step = key === "withdrawalThreshold" ? 100 : 1;
      const min = key === "withdrawalThreshold" ? 100 : 1;
      const max = key === "withdrawalThreshold" ? 10000 : 25;
      const next =
        direction === "up"
          ? Math.min(current + step, max)
          : Math.max(current - step, min);
      updatePreferences({ [key]: next });
    },
    [preferences, updatePreferences],
  );

  const sections: { title: string; items: PrefItem[] }[] = [
    {
      title: "CHANNELS",
      items: [
        {
          icon: Bell,
          label: "Push Notifications",
          description: "Receive alerts on your device",
          color: colors.primary,
          prefKey: "pushNotificationEnable",
        },
        {
          icon: Mail,
          label: "Email Digest",
          description: "Summary of account activity",
          color: colors.info,
          prefKey: "emailNotificationEnable",
        },
      ],
    },
    {
      title: "TRANSACTION ALERTS",
      items: [
        {
          icon: Wallet,
          label: "Transaction Updates",
          description: "Deposits, withdrawals, transfers",
          color: colors.success,
          prefKey: "transactionNotificationEnable",
        },
        // {
        //   icon: ArrowUpRight,
        //   label: "Large Withdrawal Alert",
        //   description: `Alert when withdrawal exceeds $${preferences.withdrawalThreshold}`,
        //   color: colors.danger,
        //   prefKey: "largeWithdrawalAlert",
        // },
      ],
    },
    {
      title: "SECURITY ALERTS",
      items: [
        {
          icon: ShieldAlert,
          label: "Security Alerts",
          description: "Failed logins, suspicious activity",
          color: colors.danger,
          prefKey: "loginNotificationEnable", //securityAlerts
        },
        // {
        //   icon: Smartphone,
        //   label: "New Device Login",
        //   description: "Alert when a new device accesses your account",
        //   color: colors.warning,
        //   prefKey: "newDeviceAlert",
        // },
      ],
    },
    // {
    //   title: "ACCOUNT & MARKET",
    //   items: [
    //     {
    //       icon: CheckCircle,
    //       label: "Verification Status",
    //       description: "KYC approval and updates",
    //       color: colors.success,
    //       prefKey: "verificationStatus",
    //     },
    //     {
    //       icon: TrendingUp,
    //       label: "Price Alerts",
    //       description: `Alert when price moves ±${preferences.priceThreshold}%`,
    //       color: colors.info,
    //       prefKey: "priceAlerts",
    //     },
    //     {
    //       icon: Gift,
    //       label: "Promotions",
    //       description: "Special offers and rewards",
    //       color: colors.primary,
    //       prefKey: "promoNotifications",
    //     },
    //   ],
    // },
    // {
    //   title: 'QUIET HOURS',
    //   items: [
    //     { icon: Moon, label: 'Quiet Hours', description: `${preferences.quietHoursStart}:00 – ${preferences.quietHoursEnd}:00 (critical alerts only)`, color: colors.textSecondary, prefKey: 'quietHoursEnabled' },
    //   ],
    // },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerShown: true,
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.text,
          title: "Notification Settings",
        }}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        <View
          style={[styles.topBanner, { backgroundColor: colors.primary + "10" }]}
        >
          <Bell size={20} color={colors.primary} />
          <Text style={[styles.topBannerText, { color: colors.text }]}>
            Customize which alerts you receive. Critical security alerts cannot
            be disabled.
          </Text>
        </View>

        {sections.map((section, si) => (
          <View key={si} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.primary }]}>
              {section.title}
            </Text>
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {section.items.map((item, ii) => {
                const isEnabled = !!preferences[item.prefKey];
                const isCriticalSecurity = item.prefKey === "securityAlerts";
                return (
                  <View
                    key={ii}
                    style={[
                      styles.prefRow,
                      ii < section.items.length - 1 && {
                        borderBottomWidth: 0.5,
                        borderBottomColor: colors.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.prefIcon,
                        { backgroundColor: item.color + "15" },
                      ]}
                    >
                      <item.icon size={18} color={item.color} />
                    </View>
                    <View style={styles.prefInfo}>
                      <Text style={[styles.prefLabel, { color: colors.text }]}>
                        {item.label}
                      </Text>
                      <Text
                        style={[
                          styles.prefDesc,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {item.description}
                      </Text>
                    </View>
                    <Switch
                      value={isEnabled}
                      onValueChange={(v) => {
                        if (isCriticalSecurity && !v) {
                          Alert.alert(
                            "Cannot Disable",
                            "Security alerts are required for your account protection.",
                          );
                          return;
                        }
                        handleToggle(item.prefKey, v);
                      }}
                      trackColor={{
                        false: colors.surfaceLight,
                        true: colors.success,
                      }}
                      thumbColor="#FFFFFF"
                    />
                  </View>
                );
              })}
            </View>
          </View>
        ))}

        <View
          style={[
            styles.infoCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <ShieldAlert size={18} color={colors.info} />
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            Security alerts for failed login attempts and suspicious activity
            are always enabled and cannot be turned off.
          </Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 40 },
  topBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 14,
    marginBottom: 24,
  },
  topBannerText: { flex: 1, fontSize: 13, lineHeight: 18 },
  section: { marginBottom: 20 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700" as const,
    letterSpacing: 1.5,
    marginBottom: 10,
    marginLeft: 4,
  },
  sectionCard: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  prefRow: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12 },
  prefIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  prefInfo: { flex: 1 },
  prefLabel: { fontSize: 15, fontWeight: "500" as const },
  prefDesc: { fontSize: 12, marginTop: 2 },
  thresholdCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginTop: 10,
  },
  thresholdHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  thresholdLabel: { fontSize: 14, fontWeight: "600" as const },
  thresholdControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
  },
  thresholdBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  thresholdBtnText: { fontSize: 22, fontWeight: "600" as const },
  thresholdValue: {
    fontSize: 24,
    fontWeight: "800" as const,
    minWidth: 100,
    textAlign: "center" as const,
  },
  infoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 8,
  },
  infoText: { flex: 1, fontSize: 12, lineHeight: 18 },
});
