import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Animated,
  Easing,
  Modal,
  TextInput,
} from "react-native";
import { Stack, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import {
  getBiometricCapability,
  isBiometricEnabled,
  setBiometricEnabled,
  authenticateWithBiometrics,
  type BiometricCapability,
} from "@/utils/biometric";
import {
  User,
  Shield,
  Fingerprint,
  Smartphone,
  TrendingUp,
  CheckCircle,
  HelpCircle,
  MessageCircle,
  Bell,
  Lock,
  FileText,
  Wallet,
  ChevronRight,
  Moon,
  Sun,
  LogOut,
  Globe,
  CreditCard,
  Share2,
  Settings,
  Gift,
  Mail,
  Key,
  Eye,
  MapPin,
  PiggyBank,
  ShieldAlert,
  Monitor,
  AlertTriangle,
  X,
  Percent,
  BookOpen,
  HeadphonesIcon,
  Scale,
  Info,
  Landmark,
  Megaphone,
  Activity,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/contexts/ThemeContext";
import { SUPPORT_LINKS } from "@/constants/links";
import { openExternalLink } from "@/utils/openLink";
import { useAuth } from "@/contexts/AuthContext";
import { formatUserName } from "@/utils";
import { useNotifications } from "@/contexts/NotificationContext";
import { useReferral } from "@/contexts/ReferralContext";
import NoticeModal from "@/components/NoticeModal";

interface SettingItem {
  icon: any;
  label: string;
  sub?: string;
  color: string;
  action?: () => void;
  toggle?: boolean;
  toggleValue?: boolean;
  onToggle?: (v: boolean) => void;
  badge?: string;
  danger?: boolean;
}

export default function SettingsScreen() {
  const { colors, mode, toggleTheme, lockedFunds, setLockedFunds, currency } =
    useTheme();
  const {
    logout,
    userProfile,
    isVerified: authIsVerified,
    verification,
  } = useAuth();
  const { preferences, updatePreferences, unreadCount } = useNotifications();
  const {
    stats: referralStats,
    formattedReward,
    formattedBalance,
  } = useReferral();
  const router = useRouter();

  const inviteShine = React.useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.timing(inviteShine, {
        toValue: 1,
        duration: 2400,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ).start();
  }, [inviteShine]);
  const shineTranslate = inviteShine.interpolate({
    inputRange: [0, 1],
    outputRange: [-160, 320],
  });
  const referralRewardLabel =
    referralStats.totalInvited > 0 ? formattedReward.replace("$", "") : "3";
  const referralSummary = {
    rewards: formattedBalance,
    friends: referralStats.totalInvited,
  };

  const isVerified = authIsVerified;
  const effectiveKycLevel = userProfile?.profile?.kycLevel ?? 1;
  const [biometric, setBiometric] = useState(false);
  const [bioCap, setBioCap] = useState<BiometricCapability | null>(null);

  useEffect(() => {
    (async () => {
      const [cap, enabled] = await Promise.all([
        getBiometricCapability(),
        isBiometricEnabled(),
      ]);
      setBioCap(cap);
      setBiometric(enabled && cap.available && cap.enrolled);
    })();
  }, []);

  const handleBiometricToggle = useCallback(
    async (next: boolean) => {
      if (!bioCap?.available) {
        Alert.alert(
          "Not Available",
          "This device does not support biometric authentication.",
        );
        return;
      }
      if (next && !bioCap.enrolled) {
        Alert.alert(
          `${bioCap.label} Not Set Up`,
          `Please enroll ${bioCap.label} in your device settings before enabling biometric login.`,
        );
        return;
      }
      if (next) {
        const ok = await authenticateWithBiometrics(
          `Enable ${bioCap.label} for TENCOINX`,
        );
        if (!ok) {
          Alert.alert(
            "Verification Failed",
            `${bioCap.label} verification was cancelled or failed.`,
          );
          return;
        }
      }
      await setBiometricEnabled(next);
      setBiometric(next);
    },
    [bioCap],
  );
  const [deviceLocation, setDeviceLocation] = useState(true);
  const [hideBalance, setHideBalance] = useState(false);
  const [twoFA, setTwoFA] = useState(false);

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [showDevicesModal, setShowDevicesModal] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");

  const [verifyGateVisible, setVerifyGateVisible] = useState(false);

  const handleChangePassword = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert("Error", "Please fill in all fields.");
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert("Error", "New passwords do not match.");
      return;
    }
    if (newPassword.length < 8) {
      Alert.alert("Error", "Password must be at least 8 characters.");
      return;
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Success", "Password changed successfully.");
    setShowPasswordModal(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleChangePin = () => {
    if (!currentPin || !newPin) {
      Alert.alert("Error", "Please fill in all fields.");
      return;
    }
    if (newPin.length !== 4) {
      Alert.alert("Error", "PIN must be 4 digits.");
      return;
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Success", "Transaction PIN changed successfully.");
    setShowPinModal(false);
    setCurrentPin("");
    setNewPin("");
  };

  const handleToggle2FA = () => {
    if (!twoFA) {
      setShow2FAModal(true);
    } else {
      Alert.alert(
        "Disable 2FA",
        "Are you sure you want to disable two-factor authentication?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Disable",
            style: "destructive",
            onPress: () => {
              setTwoFA(false);
              void Haptics.notificationAsync(
                Haptics.NotificationFeedbackType.Warning,
              );
            },
          },
        ],
      );
    }
  };

  const handleEnable2FA = () => {
    setTwoFA(true);
    setShow2FAModal(false);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert(
      "Enabled",
      "Two-factor authentication is now active. You will receive OTP for every login.",
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      "Delete Account",
      "This action is permanent and cannot be undone. All your data, wallets, and funds will be permanently deleted.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete Account",
          style: "destructive",
          onPress: () =>
            Alert.alert(
              "Demo",
              "Account deletion would be processed in production.",
            ),
        },
      ],
    );
  };

  const sections: { title: string; items: SettingItem[] }[] = [
    {
      title: "ACCOUNT",
      items: [
        {
          icon: User,
          label: "Personal Information",
          sub: "Name, email, phone number",
          color: colors.primary,
          action: () => router.push("/profile" as any),
        },
        {
          icon: CheckCircle,
          label: "Verification & KYC",
          sub: isVerified
            ? `Level ${effectiveKycLevel} - Verified`
            : verification.status === "pending"
              ? "Verification in progress"
              : "Not verified - Complete now",
          color: isVerified ? colors.success : colors.warning,
          action: () => router.push("/kyc-verification/verification" as any),
          badge: isVerified
            ? "Verified"
            : verification.status === "pending"
              ? "Pending"
              : "Required",
        },
        {
          icon: CreditCard,
          label: "Payment Methods",
          sub: "Bank accounts & mobile money",
          color: colors.warning,
          action: () => router.push("/pay/payment-methods" as any),
        },
        {
          icon: Wallet,
          label: "Virtual Account",
          sub: "View virtual bank account details",
          color: colors.info,
          action: () =>
            Alert.alert(
              "Virtual Account",
              "Bank: Providus Bank\nAccount: 9012345678\nName: EMMA PAUL - TCX\n\nUse this account to receive fiat deposits.",
            ),
        },
        {
          icon: Landmark,
          label: "Linked Banks",
          sub: "Manage linked bank accounts",
          color: colors.primary,
          action: () => router.push("/pay/payment-methods" as any),
        },
        {
          icon: Share2,
          label: "Share Account",
          sub: "Share your TENCOINX details",
          color: colors.textSecondary,
          action: () =>
            Alert.alert(
              "Share",
              "Share feature: Your username @emma_paul can receive crypto and fiat from other TENCOINX users.",
            ),
        },
      ],
    },
    {
      title: "FUNDS & SAVINGS",
      items: [
        {
          icon: Lock,
          label: "Lock Funds",
          sub: lockedFunds
            ? "Funds are currently locked"
            : "Lock funds to prevent withdrawals",
          color: lockedFunds ? colors.danger : colors.primary,
          toggle: true,
          toggleValue: lockedFunds,
          onToggle: (v) => {
            if (v) {
              Alert.alert(
                "Lock Funds",
                "Locking your funds will prevent all withdrawals and transfers until unlocked. Are you sure?",
                [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Lock",
                    style: "destructive",
                    onPress: () => {
                      setLockedFunds(true);
                      void Haptics.notificationAsync(
                        Haptics.NotificationFeedbackType.Warning,
                      );
                    },
                  },
                ],
              );
            } else {
              Alert.alert(
                "Unlock Funds",
                "Enter your transaction PIN to unlock funds.",
                [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Unlock",
                    onPress: () => {
                      setLockedFunds(false);
                      void Haptics.notificationAsync(
                        Haptics.NotificationFeedbackType.Success,
                      );
                    },
                  },
                ],
              );
            }
          },
        },
        {
          icon: Gift,
          label: "Refer Friends & Earn Rewards",
          sub: "Invite friends to TENCOINX and earn rewards",
          color: colors.warning,
          action: () => router.push("/invite" as any),
        },
      ],
    },
    {
      title: "SECURITY",
      items: [
        {
          icon: Key,
          label: "Change Password",
          sub: "Update your login password",
          color: colors.primary,
          action: () => setShowPasswordModal(true),
        },
        {
          icon: Lock,
          label: "Transaction PIN",
          sub: "Change your 4-digit transaction PIN",
          color: colors.warning,
          action: () => setShowPinModal(true),
        },
        {
          icon: Key,
          label: "Reset PIN",
          sub: "Forgot PIN? Verify via OTP to reset",
          color: colors.danger,
          action: () => router.push("/auth/reset-pin" as any),
        },
        {
          icon: Fingerprint,
          label: bioCap?.label ? `${bioCap.label} Login` : "Biometric Login",
          sub: !bioCap?.available
            ? "Not supported on this device"
            : !bioCap.enrolled
              ? `Enroll ${bioCap.label} in device settings first`
              : `Use ${bioCap.label} to sign in quickly`,
          color: colors.success,
          toggle: true,
          toggleValue: biometric,
          onToggle: handleBiometricToggle,
        },
        {
          icon: Shield,
          label: "Two-Factor Auth (2FA)",
          sub: twoFA
            ? "Enabled - OTP on every login"
            : "Add extra security layer",
          color: twoFA ? colors.success : colors.primary,
          action: handleToggle2FA,
          badge: twoFA ? "ON" : "OFF",
        },
        {
          icon: Monitor,
          label: "Device Management",
          sub: "View & manage logged-in devices",
          color: colors.info,
          action: () => setShowDevicesModal(true),
        },
        {
          icon: MapPin,
          label: "Login Location Monitoring",
          sub: deviceLocation
            ? "Get alerts for new locations"
            : "Location monitoring is off",
          color: colors.primary,
          toggle: true,
          toggleValue: deviceLocation,
          onToggle: setDeviceLocation,
        },
        {
          icon: Eye,
          label: "Hide Balances",
          sub: "Hide wallet balances on home screen",
          color: colors.textSecondary,
          toggle: true,
          toggleValue: hideBalance,
          onToggle: setHideBalance,
        },
      ],
    },
    {
      title: "APPEARANCE & NOTIFICATIONS",
      items: [
        {
          icon: mode === "dark" ? Moon : Sun,
          label: "App Theme",
          sub: mode === "dark" ? "Dark Mode" : "Light Mode",
          color: colors.primary,
          action: () => {
            toggleTheme();
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          },
        },
        {
          icon: Bell,
          label: "Push Notifications",
          sub: "Receive push notifications",
          color: colors.info,
          toggle: true,
          toggleValue: preferences.pushEnabled,
          onToggle: (v) => updatePreferences({ pushEnabled: v }),
        },
        {
          icon: Mail,
          label: "Email Notifications",
          sub: "Transaction receipts via email",
          color: colors.primary,
          toggle: true,
          toggleValue: preferences.emailDigest,
          onToggle: (v) => updatePreferences({ emailDigest: v }),
        },
        {
          icon: AlertTriangle,
          label: "Transaction Alerts",
          sub: "Get notified for every transaction",
          color: colors.warning,
          toggle: true,
          toggleValue: preferences.transactionUpdates,
          onToggle: (v) => updatePreferences({ transactionUpdates: v }),
        },
        {
          icon: TrendingUp,
          label: "Price Alerts",
          sub: "Get alerts for price movements",
          color: colors.success,
          toggle: true,
          toggleValue: preferences.priceAlerts,
          onToggle: (v) => updatePreferences({ priceAlerts: v }),
        },
        {
          icon: ShieldAlert,
          label: "Login Alerts",
          sub: "Notify on new device login",
          color: colors.danger,
          toggle: true,
          toggleValue: preferences.newDeviceAlert,
          onToggle: (v) => updatePreferences({ newDeviceAlert: v }),
        },
        {
          icon: Settings,
          label: "Notification Preferences",
          sub: `${unreadCount} unread • Customize smart alerts`,
          color: colors.primary,
          action: () => router.push("/notification-preferences" as any),
          badge: unreadCount > 0 ? `${unreadCount}` : undefined,
        },
      ],
    },
    {
      title: "SUPPORT & LEGAL",
      items: [
        {
          icon: Megaphone,
          label: "News & Announcements",
          sub: "Latest updates and news",
          color: colors.primary,
          action: () => openExternalLink(SUPPORT_LINKS.news),
        },
        {
          icon: Activity,
          label: "Service Status",
          sub: "Platform health & maintenance",
          color: colors.success,
          action: () => router.push("/support/service-status" as any),
        },
        {
          icon: HelpCircle,
          label: "Help Center",
          sub: "FAQs and support articles",
          color: colors.info,
          action: () => openExternalLink(SUPPORT_LINKS.helpCenter),
        },
        {
          icon: HeadphonesIcon,
          label: "Contact Support",
          sub: "Chat, email, or call us",
          color: colors.success,
          action: () => router.push("/support/contact-support" as any),
        },
        {
          icon: MessageCircle,
          label: "Report a Problem",
          sub: "Report bugs or issues",
          color: colors.warning,
          action: () => router.push("/support/contact-support" as any),
        },
        {
          icon: BookOpen,
          label: "Learn Crypto",
          sub: "Educational resources",
          color: colors.primary,
          action: () => openExternalLink(SUPPORT_LINKS.learn),
        },
        {
          icon: FileText,
          label: "Terms of Service",
          sub: "Read our terms",
          color: colors.textSecondary,
          action: () => openExternalLink(SUPPORT_LINKS.terms),
        },
        {
          icon: Scale,
          label: "Privacy Policy",
          sub: "How we handle your data",
          color: colors.textSecondary,
          action: () => openExternalLink(SUPPORT_LINKS.privacy),
        },
        {
          icon: Info,
          label: "Compliance Info",
          sub: "Regulatory & compliance details",
          color: colors.textSecondary,
          action: () => openExternalLink(SUPPORT_LINKS.compliance),
        },
      ],
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          title: "Settings",
        }}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        <TouchableOpacity
          activeOpacity={0.82}
          onPress={() => router.push("/profile" as any)}
          style={[
            styles.profileCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View
            style={[
              styles.profileAvatar,
              { backgroundColor: colors.primary + "18" },
            ]}
          >
            <User size={24} color={colors.primary} />
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.profileName, { color: colors.text }]}>
              {formatUserName(userProfile) ||
                userProfile?.username ||
                "TENCOINX User"}
            </Text>
            <Text style={[styles.profileSub, { color: colors.textSecondary }]}>
              {isVerified
                ? "Verified account"
                : "Complete account verification"}
            </Text>
          </View>
          <ChevronRight size={18} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push("/invite" as any);
          }}
          style={[styles.inviteCard, { shadowColor: colors.primary }]}
        >
          <LinearGradient
            colors={
              mode === "dark"
                ? ["#082B66", "#0E63D8", "#14A3FF"]
                : ["#EAF4FF", "#D6EAFF", "#F8FCFF"]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.inviteGradient}
          >
            <Animated.View
              pointerEvents="none"
              style={[
                styles.inviteShine,
                {
                  transform: [
                    { translateX: shineTranslate },
                    { rotate: "20deg" },
                  ],
                },
              ]}
            />
            <View style={styles.inviteGlowOne} />
            <View style={styles.inviteGlowTwo} />
            <View style={styles.inviteTopRow}>
              <View style={styles.inviteCardLeft}>
                <View style={styles.inviteIconWrap}>
                  <Text style={styles.inviteGiftEmoji}>🎁</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.inviteCardTitle,
                      { color: mode === "dark" ? "#FFFFFF" : "#062B5F" },
                    ]}
                  >
                    Refer Friends & Earn Rewards
                  </Text>
                  <Text
                    style={[
                      styles.inviteCardSub,
                      {
                        color:
                          mode === "dark" ? "rgba(255,255,255,0.9)" : "#315B8D",
                      },
                    ]}
                    numberOfLines={2}
                  >
                    Invite friends to TENCOINX and earn $${referralRewardLabel}{" "}
                    for every qualified referral.
                  </Text>
                </View>
              </View>
              <ChevronRight
                size={20}
                color={mode === "dark" ? "#FFFFFF" : colors.primary}
              />
            </View>

            <View style={styles.inviteMetaRow}>
              <View
                style={[
                  styles.inviteRewardBadge,
                  {
                    backgroundColor:
                      mode === "dark" ? "rgba(255,255,255,0.18)" : "#FFFFFF",
                  },
                ]}
              >
                <Gift
                  size={13}
                  color={mode === "dark" ? "#FFFFFF" : colors.primary}
                />
                <Text
                  style={[
                    styles.inviteRewardBadgeText,
                    { color: mode === "dark" ? "#FFFFFF" : colors.primary },
                  ]}
                >
                  Earn Unlimited Rewards
                </Text>
              </View>
              <View
                style={[
                  styles.inviteSummaryPill,
                  {
                    backgroundColor:
                      mode === "dark"
                        ? "rgba(1, 16, 38, 0.35)"
                        : "rgba(255,255,255,0.76)",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.inviteSummaryText,
                    { color: mode === "dark" ? "#DFF0FF" : "#315B8D" },
                  ]}
                >
                  Referral Rewards: {referralSummary.rewards}
                </Text>
                <Text
                  style={[
                    styles.inviteSummaryDot,
                    { color: mode === "dark" ? "#DFF0FF" : "#6A8CB4" },
                  ]}
                >
                  •
                </Text>
                <Text
                  style={[
                    styles.inviteSummaryText,
                    { color: mode === "dark" ? "#DFF0FF" : "#315B8D" },
                  ]}
                >
                  {referralSummary.friends} invited
                </Text>
              </View>
            </View>

            <View style={styles.inviteActionRow}>
              <View
                style={[
                  styles.inviteEarnPill,
                  {
                    backgroundColor:
                      mode === "dark" ? "rgba(255,255,255,0.16)" : "#E8F5FF",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.inviteEarnText,
                    { color: mode === "dark" ? "#FFFFFF" : "#0B68D8" },
                  ]}
                >
                  💰 Earn $${referralRewardLabel} Per Friend
                </Text>
              </View>
              <View
                style={[
                  styles.inviteButton,
                  {
                    backgroundColor:
                      mode === "dark" ? "#FFFFFF" : colors.primary,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.inviteButtonText,
                    { color: mode === "dark" ? colors.primary : "#FFFFFF" },
                  ]}
                >
                  Invite Now →
                </Text>
              </View>
            </View>
          </LinearGradient>
        </TouchableOpacity>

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
              {section.items.map((item, ii) => (
                <TouchableOpacity
                  key={ii}
                  style={[
                    styles.settingRow,
                    ii < section.items.length - 1 && {
                      borderBottomWidth: 0.5,
                      borderBottomColor: colors.border,
                    },
                  ]}
                  onPress={item.action}
                  activeOpacity={item.toggle ? 1 : 0.7}
                  disabled={item.toggle && !item.action}
                >
                  <View
                    style={[
                      styles.settingIcon,
                      { backgroundColor: item.color + "20" },
                    ]}
                  >
                    <item.icon size={18} color={item.color} />
                  </View>
                  <View style={styles.settingInfo}>
                    <Text
                      style={[
                        styles.settingLabel,
                        { color: item.danger ? colors.danger : colors.text },
                      ]}
                    >
                      {item.label}
                    </Text>
                    {item.sub && (
                      <Text
                        style={[
                          styles.settingSub,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {item.sub}
                      </Text>
                    )}
                  </View>
                  {item.toggle && item.onToggle ? (
                    <Switch
                      value={item.toggleValue}
                      onValueChange={item.onToggle}
                      trackColor={{
                        false: colors.surfaceLight,
                        true: colors.success,
                      }}
                      thumbColor={"#FFFFFF"}
                    />
                  ) : item.badge ? (
                    <View
                      style={[
                        styles.badge,
                        {
                          backgroundColor:
                            item.badge === "Verified" || item.badge === "ON"
                              ? colors.success + "20"
                              : colors.warning + "20",
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeText,
                          {
                            color:
                              item.badge === "Verified" || item.badge === "ON"
                                ? colors.success
                                : colors.warning,
                          },
                        ]}
                      >
                        {item.badge}
                      </Text>
                    </View>
                  ) : (
                    <ChevronRight size={18} color={colors.textMuted} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.danger }]}>
            DANGER ZONE
          </Text>
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <TouchableOpacity
              style={styles.settingRow}
              onPress={handleDeleteAccount}
            >
              <View
                style={[
                  styles.settingIcon,
                  { backgroundColor: colors.danger + "20" },
                ]}
              >
                <AlertTriangle size={18} color={colors.danger} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingLabel, { color: colors.danger }]}>
                  Delete Account
                </Text>
                <Text
                  style={[styles.settingSub, { color: colors.textSecondary }]}
                >
                  Permanently delete your account
                </Text>
              </View>
              <ChevronRight size={18} color={colors.danger} />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.logoutBtn, { backgroundColor: colors.danger + "15" }]}
          onPress={() => setVerifyGateVisible(true)}
        >
          <LogOut size={18} color={colors.danger} />
          <Text style={[styles.logoutText, { color: colors.danger }]}>
            Log Out
          </Text>
        </TouchableOpacity>

        <Text style={[styles.version, { color: colors.textMuted }]}>
          TENCOINX v1.0.0
        </Text>
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* LOGOUT  */}
      <NoticeModal
        visible={verifyGateVisible}
        onClose={() => setVerifyGateVisible(false)}
        title="Log Out"
        message="Are you sure you want to log out?"
        variant="danger"
        primaryLabel="Log Out"
        onPrimary={async () => {
          await logout();
          setVerifyGateVisible(false);
          router.replace("/auth/login" as any);
        }}
        // secondaryLabel="Try again"
        // onSecondary={() => setVerifyGateVisible(false)}
        showDismiss={false}
      />

      {showPasswordModal && (
        <Modal visible={showPasswordModal} animationType="slide" transparent>
          <View
            style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}
          >
            <View
              style={[
                styles.modalContent,
                { backgroundColor: colors.background },
              ]}
            >
              <View
                style={[
                  styles.modalHeader,
                  { borderBottomColor: colors.border },
                ]}
              >
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  Change Password
                </Text>
                <TouchableOpacity onPress={() => setShowPasswordModal(false)}>
                  <X size={24} color={colors.text} />
                </TouchableOpacity>
              </View>
              <View style={styles.modalBody}>
                <Text
                  style={[styles.modalLabel, { color: colors.textSecondary }]}
                >
                  Current Password
                </Text>
                <TextInput
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  placeholder="Enter current password"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                />
                <Text
                  style={[
                    styles.modalLabel,
                    { color: colors.textSecondary, marginTop: 16 },
                  ]}
                >
                  New Password
                </Text>
                <TextInput
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  placeholder="Enter new password"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                  value={newPassword}
                  onChangeText={setNewPassword}
                />
                <Text
                  style={[
                    styles.modalLabel,
                    { color: colors.textSecondary, marginTop: 16 },
                  ]}
                >
                  Confirm New Password
                </Text>
                <TextInput
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  placeholder="Confirm new password"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                />
                <TouchableOpacity
                  style={[styles.modalBtn, { backgroundColor: colors.primary }]}
                  onPress={handleChangePassword}
                >
                  <Text style={styles.modalBtnText}>Update Password</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {showPinModal && (
        <Modal visible={showPinModal} animationType="slide" transparent>
          <View
            style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}
          >
            <View
              style={[
                styles.modalContent,
                { backgroundColor: colors.background },
              ]}
            >
              <View
                style={[
                  styles.modalHeader,
                  { borderBottomColor: colors.border },
                ]}
              >
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  Change Transaction PIN
                </Text>
                <TouchableOpacity onPress={() => setShowPinModal(false)}>
                  <X size={24} color={colors.text} />
                </TouchableOpacity>
              </View>
              <View style={styles.modalBody}>
                <Text
                  style={[styles.modalLabel, { color: colors.textSecondary }]}
                >
                  Current PIN
                </Text>
                <TextInput
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      color: colors.text,
                      textAlign: "center",
                      fontSize: 24,
                      letterSpacing: 12,
                    },
                  ]}
                  placeholder="• • • •"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                  keyboardType="number-pad"
                  maxLength={4}
                  value={currentPin}
                  onChangeText={setCurrentPin}
                />
                <Text
                  style={[
                    styles.modalLabel,
                    { color: colors.textSecondary, marginTop: 16 },
                  ]}
                >
                  New PIN
                </Text>
                <TextInput
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      color: colors.text,
                      textAlign: "center",
                      fontSize: 24,
                      letterSpacing: 12,
                    },
                  ]}
                  placeholder="• • • •"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                  keyboardType="number-pad"
                  maxLength={4}
                  value={newPin}
                  onChangeText={setNewPin}
                />
                <TouchableOpacity
                  style={[styles.modalBtn, { backgroundColor: colors.primary }]}
                  onPress={handleChangePin}
                >
                  <Text style={styles.modalBtnText}>Update PIN</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.forgotPinRow}
                  onPress={() => {
                    setShowPinModal(false);
                    setCurrentPin("");
                    setNewPin("");
                    router.push("/auth/reset-pin" as any);
                  }}
                >
                  <Text
                    style={[styles.forgotPinText, { color: colors.primary }]}
                  >
                    Forgot PIN? Reset via OTP
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {show2FAModal && (
        <Modal visible={show2FAModal} animationType="slide" transparent>
          <View
            style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}
          >
            <View
              style={[
                styles.modalContent,
                { backgroundColor: colors.background },
              ]}
            >
              <View
                style={[
                  styles.modalHeader,
                  { borderBottomColor: colors.border },
                ]}
              >
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  Enable 2FA
                </Text>
                <TouchableOpacity onPress={() => setShow2FAModal(false)}>
                  <X size={24} color={colors.text} />
                </TouchableOpacity>
              </View>
              <View style={styles.modalBody}>
                <View
                  style={[
                    styles.twoFAInfo,
                    { backgroundColor: colors.primary + "10" },
                  ]}
                >
                  <Shield size={32} color={colors.primary} />
                  <Text style={[styles.twoFATitle, { color: colors.text }]}>
                    Two-Factor Authentication
                  </Text>
                  <Text
                    style={[styles.twoFASub, { color: colors.textSecondary }]}
                  >
                    When enabled, you will receive an OTP via SMS every time you
                    log in or perform sensitive transactions.
                  </Text>
                </View>
                <View
                  style={[
                    styles.twoFABenefits,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.benefitRow}>
                    <CheckCircle size={16} color={colors.success} />
                    <Text style={[styles.benefitText, { color: colors.text }]}>
                      Protects against unauthorized access
                    </Text>
                  </View>
                  <View style={styles.benefitRow}>
                    <CheckCircle size={16} color={colors.success} />
                    <Text style={[styles.benefitText, { color: colors.text }]}>
                      OTP sent via SMS (Termii)
                    </Text>
                  </View>
                  <View style={styles.benefitRow}>
                    <CheckCircle size={16} color={colors.success} />
                    <Text style={[styles.benefitText, { color: colors.text }]}>
                      Required for large transactions
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={[styles.modalBtn, { backgroundColor: colors.success }]}
                  onPress={handleEnable2FA}
                >
                  <Text style={styles.modalBtnText}>Enable 2FA</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {showDevicesModal && (
        <Modal visible={showDevicesModal} animationType="slide" transparent>
          <View
            style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}
          >
            <View
              style={[
                styles.modalContent,
                { backgroundColor: colors.background },
              ]}
            >
              <View
                style={[
                  styles.modalHeader,
                  { borderBottomColor: colors.border },
                ]}
              >
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  Device Management
                </Text>
                <TouchableOpacity onPress={() => setShowDevicesModal(false)}>
                  <X size={24} color={colors.text} />
                </TouchableOpacity>
              </View>
              <View style={styles.modalBody}>
                <View
                  style={[
                    styles.deviceSecurityNote,
                    {
                      backgroundColor: colors.info + "10",
                      borderColor: colors.info + "25",
                    },
                  ]}
                >
                  <Shield size={16} color={colors.info} />
                  <Text
                    style={[styles.deviceSecurityText, { color: colors.info }]}
                  >
                    Switching devices triggers a 24-hour withdrawal lock for
                    your protection.
                  </Text>
                </View>
                {[
                  {
                    id: "dev_1",
                    name: "iPhone 15 Pro",
                    location: "Lagos, Nigeria",
                    time: "Active now",
                    current: true,
                    platform: "ios",
                  },
                  {
                    id: "dev_2",
                    name: "MacBook Pro",
                    location: "Lagos, Nigeria",
                    time: "2 hours ago",
                    current: false,
                    platform: "web",
                  },
                  {
                    id: "dev_3",
                    name: "Samsung Galaxy S24",
                    location: "Abuja, Nigeria",
                    time: "3 days ago",
                    current: false,
                    platform: "android",
                  },
                ].map((device, i) => (
                  <View
                    key={i}
                    style={[
                      styles.deviceRow,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.deviceIcon,
                        {
                          backgroundColor: device.current
                            ? colors.success + "20"
                            : colors.surfaceLight,
                        },
                      ]}
                    >
                      <Smartphone
                        size={20}
                        color={
                          device.current ? colors.success : colors.textSecondary
                        }
                      />
                    </View>
                    <View style={styles.deviceInfo}>
                      <View style={styles.deviceNameRow}>
                        <Text
                          style={[styles.deviceName, { color: colors.text }]}
                        >
                          {device.name}
                        </Text>
                        {device.current && (
                          <View
                            style={[
                              styles.currentBadge,
                              { backgroundColor: colors.success + "20" },
                            ]}
                          >
                            <Text
                              style={[
                                styles.currentText,
                                { color: colors.success },
                              ]}
                            >
                              Current
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text
                        style={[
                          styles.deviceLocation,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {device.location} • {device.time}
                      </Text>
                      <Text
                        style={[
                          styles.devicePlatform,
                          { color: colors.textMuted },
                        ]}
                      >
                        {device.platform === "ios"
                          ? "iOS"
                          : device.platform === "android"
                            ? "Android"
                            : "Web"}
                      </Text>
                    </View>
                    {!device.current && (
                      <TouchableOpacity
                        onPress={() =>
                          Alert.alert(
                            "Remove Device",
                            `Log out ${device.name} from your account? This device will need to verify identity again to log in.`,
                            [
                              { text: "Cancel", style: "cancel" },
                              {
                                text: "Log Out",
                                style: "destructive",
                                onPress: () => {
                                  void Haptics.notificationAsync(
                                    Haptics.NotificationFeedbackType.Success,
                                  );
                                  Alert.alert(
                                    "Device Removed",
                                    `${device.name} has been logged out.`,
                                  );
                                },
                              },
                            ],
                          )
                        }
                        style={[
                          styles.revokeBtn,
                          { backgroundColor: colors.danger + "12" },
                        ]}
                      >
                        <Text
                          style={[styles.revokeText, { color: colors.danger }]}
                        >
                          Log Out
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ))}

                <TouchableOpacity
                  style={[
                    styles.logoutAllBtn,
                    {
                      backgroundColor: colors.danger + "12",
                      borderColor: colors.danger + "25",
                    },
                  ]}
                  onPress={() =>
                    Alert.alert(
                      "Log Out All Devices",
                      "This will log out all devices except the current one. Other devices will need to re-verify.",
                      [
                        { text: "Cancel", style: "cancel" },
                        {
                          text: "Log Out All",
                          style: "destructive",
                          onPress: () => {
                            void Haptics.notificationAsync(
                              Haptics.NotificationFeedbackType.Warning,
                            );
                            Alert.alert(
                              "Success",
                              "All other devices have been logged out.",
                            );
                          },
                        },
                      ],
                    )
                  }
                >
                  <LogOut size={16} color={colors.danger} />
                  <Text
                    style={[styles.logoutAllText, { color: colors.danger }]}
                  >
                    Log Out From All Devices
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 40 },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
    gap: 12,
  },
  profileAvatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 16, fontWeight: "800" as const },
  profileSub: { fontSize: 12, marginTop: 3, fontWeight: "500" as const },
  section: { marginBottom: 24 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700" as const,
    letterSpacing: 1.5,
    marginBottom: 10,
    marginLeft: 4,
  },
  sectionCard: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  settingInfo: { flex: 1 },
  settingLabel: { fontSize: 15, fontWeight: "500" as const },
  settingSub: { fontSize: 12, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 11, fontWeight: "700" as const },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 14,
    marginTop: 8,
  },
  logoutText: { fontSize: 16, fontWeight: "600" as const },
  version: { textAlign: "center", fontSize: 12, marginTop: 20 },
  inviteCard: {
    borderRadius: 20,
    marginBottom: 24,
    overflow: "hidden",
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 7,
  },
  inviteGradient: { padding: 16, borderRadius: 20, overflow: "hidden" },
  inviteShine: {
    position: "absolute",
    top: -58,
    left: 0,
    width: 76,
    height: 230,
    backgroundColor: "rgba(255,255,255,0.22)",
  },
  inviteGlowOne: {
    position: "absolute",
    right: -26,
    top: -34,
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  inviteGlowTwo: {
    position: "absolute",
    left: -24,
    bottom: -34,
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "rgba(20,163,255,0.16)",
  },
  inviteTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  inviteCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    flex: 1,
  },
  inviteIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.36)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.44)",
  },
  inviteGiftEmoji: { fontSize: 26 },
  inviteCardTitle: {
    fontSize: 17,
    fontWeight: "800" as const,
    letterSpacing: 0.1,
  },
  inviteCardSub: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
    fontWeight: "500" as const,
  },
  inviteMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 14,
  },
  inviteRewardBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
  },
  inviteRewardBadgeText: { fontSize: 11, fontWeight: "800" as const },
  inviteSummaryPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
  },
  inviteSummaryText: { fontSize: 11, fontWeight: "700" as const },
  inviteSummaryDot: { fontSize: 12, fontWeight: "800" as const },
  inviteActionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 14,
  },
  inviteEarnPill: {
    flex: 1,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderRadius: 13,
  },
  inviteEarnText: { fontSize: 12, fontWeight: "800" as const },
  inviteButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 13,
  },
  inviteButtonText: { fontSize: 13, fontWeight: "800" as const },
  modalOverlay: { flex: 1, justifyContent: "flex-end" },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "85%",
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 18, fontWeight: "700" as const },
  modalBody: { padding: 20 },
  modalLabel: { fontSize: 13, fontWeight: "600" as const, marginBottom: 8 },
  modalInput: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  modalBtn: {
    height: 52,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 24,
  },
  modalBtnText: { color: "#FFF", fontSize: 16, fontWeight: "700" as const },
  twoFAInfo: {
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    marginBottom: 16,
  },
  twoFATitle: { fontSize: 18, fontWeight: "700" as const, marginTop: 12 },
  twoFASub: { fontSize: 14, textAlign: "center", marginTop: 8, lineHeight: 20 },
  twoFABenefits: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 12 },
  benefitRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  benefitText: { fontSize: 14 },
  deviceRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
    gap: 12,
  },
  deviceIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  deviceInfo: { flex: 1 },
  deviceNameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  deviceName: { fontSize: 15, fontWeight: "600" as const },
  currentBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  currentText: { fontSize: 10, fontWeight: "700" as const },
  deviceLocation: { fontSize: 12, marginTop: 3 },
  forgotPinRow: { alignItems: "center", marginTop: 16, paddingVertical: 8 },
  forgotPinText: { fontSize: 14, fontWeight: "600" as const },
  deviceSecurityNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
    marginBottom: 14,
  },
  deviceSecurityText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "500" as const,
  },
  devicePlatform: { fontSize: 11, marginTop: 2 },
  revokeBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  revokeText: { fontSize: 12, fontWeight: "600" as const },
  logoutAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 6,
  },
  logoutAllText: { fontSize: 14, fontWeight: "600" as const },
});
