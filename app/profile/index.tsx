import React, {
  useState,
  useCallback,
  useRef,
  useEffect,
  useMemo,
} from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Animated,
} from "react-native";
import { Stack, useRouter } from "expo-router";
import {
  User,
  Copy,
  Mail,
  Phone,
  ShieldCheck,
  Settings,
  ChevronRight,
  CheckCircle,
  Crown,
  Zap,
  Award,
  Lock,
  Wallet,
  AtSign,
  Hash,
  Briefcase,
  AlertCircle,
  Shield,
  Fingerprint,
  Smartphone,
  HelpCircle,
  MessageCircle,
  Bell,
  FileText,
  Moon,
  Sun,
  LogOut,
  Globe,
  CreditCard,
  Share2,
  Gift,
  Key,
  Eye,
  PhoneIcon,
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
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import secureStorage from "@/utils/secureStorage";
import { Image as ExpoImage } from "expo-image";
import { useTheme } from "@/contexts/ThemeContext";
import { SUPPORT_LINKS } from "@/constants/links";
import { openExternalLink } from "@/utils/openLink";
import { useAuth } from "@/contexts/AuthContext";
import { formatUserName } from "@/utils";
import { useNotifications } from "@/contexts/NotificationContext";
import { VIP_TIERS } from "@/constants/vip-tiers";
import NoticeModal from "@/components/NoticeModal";
import { showMessage } from "react-native-flash-message";
import ChangePasswordModal from "@/components/profile/ChangePasswordModal";
import ChangePinModal from "@/components/profile/ChangePinModal";
import DeleteAccountModal from "@/components/profile/DeleteAccountModal";
import DeviceManagementModal from "@/components/profile/DeviceManagementModal";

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

export default function ProfileScreen() {
  const {
    colors,
    mode,
    toggleTheme,
    balanceVisible,
    toggleBalanceVisible,
  } = useTheme();
  const {
    userProfile,
    logout,
    logoutLoading,
    vipTier,
    tradingVolume,
    changePassword,
    changePIN,
    deleteLoading,
    deleteAccount,
  } = useAuth();

  const { isLoaded, preferences, updatePreferences, unreadCount } = useNotifications();
  const router = useRouter();

  const displayName = formatUserName(userProfile);
  const username = userProfile?.username!;
  const uid = userProfile?.uid!;
  const userType = userProfile?.userType;
  const userEmail = userProfile?.email;
  const userPhone = userProfile?.phone;
  const userImage = userProfile?.profile?.avatar;
  const adminKycStatus =
    userProfile?.profile?.kycStatus?.toLowerCase() === "verified"
      ? "Verified"
      : userProfile?.profile?.kycStatus?.toLowerCase() === "failed"
        ? "Failed"
        : userProfile?.profile?.kycStatus?.toLowerCase() === "processing"
          ? "Processing"
          : userProfile?.profile?.kycStatus?.toLowerCase() === "pending"
            ? "Pending"
            : (userProfile?.profile?.kycStatus ?? "Pending");
  const kycStatus = adminKycStatus;
  const kycLevel = userProfile?.profile?.kycLevel;
  const accountStatus = userProfile?.accountStatus?.toLowerCase();

  const isVerified = userProfile?.profile?.identityVerified;
  const verification = userProfile?.profile?.kycStatus?.toLowerCase();

  const userDevices = userProfile?.devices || [];
  const phoneVerified = userProfile?.profile?.phoneVerified;

  const currentTierIndex = VIP_TIERS.findIndex(
    (t) => t.level === vipTier.level,
  );
  const nextTier =
    currentTierIndex < VIP_TIERS.length - 1
      ? VIP_TIERS[currentTierIndex + 1]
      : null;
  const isMaxTier = !nextTier;

  const progressPercent = useMemo(() => {
    if (isMaxTier) return 100;
    const currentMin = vipTier.minVolume;
    const nextMin = nextTier!.minVolume;
    const range = nextMin - currentMin;
    if (range <= 0) return 100;
    const progress = ((tradingVolume - currentMin) / range) * 100;
    return Math.max(0, Math.min(progress, 100));
  }, [tradingVolume, vipTier, nextTier, isMaxTier]);

  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progressPercent,
      duration: 1200,
      useNativeDriver: false,
    }).start();
  }, [progressPercent, progressAnim]);

  const [avatarUri, setAvatarUri] = useState<string | null>(userImage || null);

  useEffect(() => {
    (async () => {
      try {
        const stored = await secureStorage.getItem("tcx_avatar_uri");
        if (stored) setAvatarUri(stored);
      } catch (e) {
        console.log("[Profile] Failed to load avatar:", e);
      }
    })();
  }, []);

  const pickAvatar = useCallback(async () => {
    try {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          "Permission Required",
          "Please allow photo library access to set a profile picture.",
        );
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.9,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const manipulated = await ImageManipulator.manipulateAsync(
        result.assets[0].uri,
        [{ resize: { width: 400, height: 400 } }],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG },
      );
      setAvatarUri(manipulated.uri);
      await secureStorage.setItem("tcx_avatar_uri", manipulated.uri);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      console.log("[Profile] Avatar pick failed:", e);
      Alert.alert("Error", "Could not update profile picture.");
    }
  }, []);

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [showAccountDeleteModal, setShowAccountDeleteModal] = useState(false);
  const [showDevicesModal, setShowDevicesModal] = useState(false);

  const [verifyGateVisible, setVerifyGateVisible] = useState(false);
  const [statusModal, setStatusModal] = useState(false);
  const [msgRes, setMsgRes] = useState<any | null>(null);

  const copyUsername = useCallback(async () => {
    await Clipboard.setStringAsync(username);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Copied", "Username copied to clipboard");
  }, [username]);

  const copyUid = useCallback(async () => {
    await Clipboard.setStringAsync(uid);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Copied", "UID copied to clipboard");
  }, [uid]);

  const sections: { title: string; items: SettingItem[] }[] = [
    {
      title: "ACCOUNT",
      items: [
        {
          icon: CheckCircle,
          label: "Verification & KYC",
          sub: isVerified
            ? `Level ${kycLevel} - Verified`
            : verification === "pending"
              ? "Verification in progress"
              : "Not verified - Complete now",
          color: isVerified ? colors.success : colors.warning,
          action: isVerified
            ? () => { }
            : () => router.push("/kyc-verification/verification" as any),
          badge: isVerified
            ? "Verified"
            : verification === "pending"
              ? "Pending"
              : "Required",
        },
        {
          icon: PhoneIcon,
          label: "Verify Phone Number",
          sub: "Verify your phone number",
          color: colors.warning,
          action: !phoneVerified ? () =>
            router.push({
              pathname: "/profile/verify-phone",
              params: {
                isEmail: "phone",
              },
            } as any) : () => { },
          badge: phoneVerified ? "Verified" : "Required"
        },
        {
          icon: CreditCard,
          label: "Payment Methods",
          sub: "Bank accounts & mobile money",
          color: colors.warning,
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
              `Share feature: Your username @${username} can receive crypto and fiat from other TENCOINX users.`,
            ),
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
          action: () =>
            router.push("/profile/reset-pin"),
        },
        {
          icon: Monitor,
          label: "Device Management",
          sub: "View & manage logged-in devices",
          color: colors.info,
          action: () => setShowDevicesModal(true),
        },
        {
          icon: Eye,
          label: "Hide Balances",
          sub: "Hide wallet balances on home screen",
          color: colors.textSecondary,
          toggle: true,
          toggleValue: !balanceVisible,
          onToggle: toggleBalanceVisible,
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
          toggleValue: preferences.pushNotificationEnable,
          onToggle: (v) => updatePreferences({ pushNotificationEnable: v }),
        },
        {
          icon: Mail,
          label: "Email Notifications",
          sub: "Transaction receipts via email",
          color: colors.primary,
          toggle: true,
          toggleValue: preferences.emailNotificationEnable,
          onToggle: (v) => updatePreferences({ emailNotificationEnable: v }),
        },
        {
          icon: AlertTriangle,
          label: "Transaction Alerts",
          sub: "Get notified for every transaction",
          color: colors.warning,
          toggle: true,
          toggleValue: preferences.transactionNotificationEnable,
          onToggle: (v) =>
            updatePreferences({ transactionNotificationEnable: v }),
        },
        {
          icon: ShieldAlert,
          label: "Login Alerts",
          sub: "Notify on new device login",
          color: colors.danger,
          toggle: true,
          toggleValue: preferences.loginNotificationEnable,
          onToggle: (v) => updatePreferences({ loginNotificationEnable: v }),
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
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.text,
          title: "Profile & Settings",
        }}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={[
            styles.profileCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.avatar,
              {
                backgroundColor: colors.primary + "20",
                overflow: "hidden" as const,
              },
            ]}
            onPress={pickAvatar}
            activeOpacity={0.8}
            testID="profile-avatar"
          >
            {avatarUri ? (
              <ExpoImage
                source={{ uri: avatarUri }}
                style={{ width: "100%", height: "100%" }}
                contentFit="cover"
              />
            ) : (
              <User size={40} color={colors.primary} />
            )}
          </TouchableOpacity>
          <Text style={[styles.name, { color: colors.text }]}>
            {displayName}
          </Text>
          <TouchableOpacity
            style={[
              styles.usernameRow,
              { backgroundColor: colors.surfaceLight },
            ]}
            onPress={copyUsername}
          >
            <AtSign size={14} color={colors.primary} />
            <Text style={[styles.username, { color: colors.text }]}>
              {username}
            </Text>
            <Copy size={14} color={colors.textMuted} />
          </TouchableOpacity>
          <View style={styles.usernameNote}>
            <Lock size={10} color={colors.textMuted} />
            <Text
              style={[styles.usernameNoteText, { color: colors.textMuted }]}
            >
              Permanent • Cannot be changed
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.uidRow,
              {
                backgroundColor: colors.primary + "08",
                borderColor: colors.primary + "20",
              },
            ]}
            onPress={copyUid}
          >
            <Hash size={13} color={colors.primary} />
            <Text style={[styles.uidText, { color: colors.primary }]}>
              {uid}
            </Text>
            <Copy size={12} color={colors.primary} />
          </TouchableOpacity>
          <View style={styles.usernameNote}>
            <Lock size={10} color={colors.textMuted} />
            <Text
              style={[styles.usernameNoteText, { color: colors.textMuted }]}
            >
              Auto-generated UID • Not editable
            </Text>
          </View>

          <View
            style={[
              styles.userTypeBadge,
              { backgroundColor: colors.info + "15" },
            ]}
          >
            <Briefcase size={14} color={colors.info} />
            <Text style={[styles.userTypeText, { color: colors.info }]}>
              {userType} Account
            </Text>
          </View>

          <View style={styles.infoGrid}>
            <View
              style={[styles.infoItem, { borderRightColor: colors.border }]}
            >
              <Mail size={16} color={colors.textSecondary} />
              <Text
                style={[styles.infoText, { color: colors.text }]}
                numberOfLines={1}
              >
                {userEmail}
              </Text>
            </View>
            <View style={styles.infoItem}>
              <Phone size={16} color={colors.textSecondary} />
              <Text
                style={[styles.infoText, { color: colors.text }]}
                numberOfLines={1}
              >
                {userPhone}
              </Text>
            </View>
          </View>

          {accountStatus !== "active" && (
            <View
              style={[
                styles.kycBadge,
                { backgroundColor: colors.danger + "15", marginBottom: 8 },
              ]}
            >
              <AlertCircle size={16} color={colors.danger} />
              <Text style={[styles.kycText, { color: colors.danger }]}>
                Account {accountStatus === "frozen" ? "Frozen" : "Suspended"}
              </Text>
            </View>
          )}
          <View
            style={[
              styles.kycBadge,
              {
                backgroundColor:
                  Number(kycLevel) >= 2
                    ? colors.success + "15"
                    : colors.warning + "15",
              },
            ]}
          >
            {Number(kycLevel) >= 2 ? (
              <CheckCircle size={16} color={colors.success} />
            ) : (
              <ShieldCheck size={16} color={colors.warning} />
            )}
            <Text
              style={[
                styles.kycText,
                {
                  color:
                    Number(kycLevel) >= 2 ? colors.success : colors.warning,
                },
              ]}
            >
              KYC {kycStatus} - Level {kycLevel}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.walletInfoCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.walletInfoHeader}>
            <Wallet size={18} color={colors.primary} />
            <Text style={[styles.walletInfoTitle, { color: colors.text }]}>
              Account Info
            </Text>
          </View>
          <View
            style={[styles.walletInfoRow, { borderTopColor: colors.border }]}
          >
            <Text
              style={[styles.walletInfoLabel, { color: colors.textSecondary }]}
            >
              Username
            </Text>
            <Text style={[styles.walletInfoValue, { color: colors.text }]}>
              @{username}
            </Text>
          </View>
          <View
            style={[styles.walletInfoRow, { borderTopColor: colors.border }]}
          >
            <Text
              style={[styles.walletInfoLabel, { color: colors.textSecondary }]}
            >
              UID
            </Text>
            <Text style={[styles.walletInfoValue, { color: colors.primary }]}>
              {uid}
            </Text>
          </View>
          <View
            style={[styles.walletInfoRow, { borderTopColor: colors.border }]}
          >
            <Text
              style={[styles.walletInfoLabel, { color: colors.textSecondary }]}
            >
              User Type
            </Text>
            <Text style={[styles.walletInfoValue, { color: colors.text }]}>
              {userType}
            </Text>
          </View>
          <View
            style={[styles.walletInfoRow, { borderTopColor: colors.border }]}
          >
            <Text
              style={[styles.walletInfoLabel, { color: colors.textSecondary }]}
            >
              Email
            </Text>
            <Text
              style={[styles.walletInfoValue, { color: colors.text }]}
              numberOfLines={1}
            >
              {userEmail}
            </Text>
          </View>
          <View
            style={[styles.walletInfoRow, { borderTopColor: colors.border }]}
          >
            <Text
              style={[styles.walletInfoLabel, { color: colors.textSecondary }]}
            >
              Phone
            </Text>
            <Text style={[styles.walletInfoValue, { color: colors.text }]}>
              {userPhone}
            </Text>
          </View>
          <View
            style={[styles.walletInfoRow, { borderTopColor: colors.border }]}
          >
            <Text
              style={[styles.walletInfoLabel, { color: colors.textSecondary }]}
            >
              Verification
            </Text>
            <Text
              style={[
                styles.walletInfoValue,
                {
                  color:
                    Number(kycLevel) >= 2 ? colors.success : colors.warning,
                },
              ]}
            >
              Level {kycLevel}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.settingsDivider,
            { backgroundColor: colors.primary + "15" },
          ]}
        >
          <Settings size={16} color={colors.primary} />
          <Text style={[styles.settingsDividerText, { color: colors.primary }]}>
            SETTINGS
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
              onPress={() => setShowAccountDeleteModal(true)}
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

      {/* Status  */}
      <NoticeModal
        visible={statusModal}
        onClose={() => setStatusModal(false)}
        title={msgRes?.title}
        message={msgRes?.message}
        variant={msgRes?.success ? "secure" : "danger"}
        secondaryLabel={msgRes?.success ? "ok" : "Cancel"}
        onSecondary={async () => {
          setStatusModal(false);
          // PASSWORD
          if (msgRes?.success && msgRes?.changePass) {
            await logout();
            setStatusModal(false);
            router.replace("/auth/login" as any);
          }
        }}
        showDismiss={false}
      />

      {/* LOGOUT  */}
      <NoticeModal
        visible={verifyGateVisible}
        onClose={() => setVerifyGateVisible(false)}
        title="Log Out"
        message="Are you sure you want to log out?"
        variant="danger"
        primaryLabel="Log Out"
        isLoading={logoutLoading}
        onPrimary={async () => {
          await logout();
          setVerifyGateVisible(false);
          router.replace("/auth/login" as any);
        }}
        // secondaryLabel="Try again"
        // onSecondary={() => setVerifyGateVisible(false)}
        showDismiss={false}
      />

      <ChangePasswordModal
        visible={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        onComplete={(res) => {
          setMsgRes(res);
          setShowPasswordModal(false);
          setTimeout(() => setStatusModal(true), 100);
        }}
      />

      <ChangePinModal
        visible={showPinModal}
        onClose={() => setShowPinModal(false)}
        onComplete={(res) => {
          setMsgRes(res);
          setShowPinModal(false);
          setTimeout(() => setStatusModal(true), 100);
        }}
      />

      <DeleteAccountModal
        visible={showAccountDeleteModal}
        onClose={() => setShowAccountDeleteModal(false)}
      />

      <DeviceManagementModal
        visible={showDevicesModal}
        onClose={() => setShowDevicesModal(false)}
        userDevices={userDevices}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 40 },
  profileCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
    marginBottom: 20,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  name: { fontSize: 22, fontWeight: "800" as const, marginBottom: 8 },
  usernameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 4,
  },
  username: { fontSize: 15, fontWeight: "700" as const, letterSpacing: 0.5 },
  usernameNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 8,
  },
  usernameNoteText: { fontSize: 10, fontWeight: "500" as const },
  uidRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 4,
  },
  uidText: { fontSize: 12, fontWeight: "600" as const, letterSpacing: 0.5 },
  userTypeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 8,
  },
  userTypeText: { fontSize: 13, fontWeight: "600" as const },
  infoGrid: { flexDirection: "row", width: "100%", marginBottom: 16 },
  infoItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    borderRightWidth: 0.5,
  },
  infoText: { fontSize: 12 },
  kycBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  kycText: { fontSize: 13, fontWeight: "600" as const },
  vipCard: { borderRadius: 20, marginBottom: 20, overflow: "hidden" },
  vipCardInner: { padding: 20 },
  vipHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },
  vipBadgeContainer: { flexDirection: "row", alignItems: "center", gap: 12 },
  vipBadgeCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  vipTierLabel: {
    fontSize: 10,
    fontWeight: "600" as const,
    color: "rgba(255,255,255,0.6)",
    letterSpacing: 1.5,
    textTransform: "uppercase" as const,
  },
  vipTierName: {
    fontSize: 18,
    fontWeight: "800" as const,
    color: "#FFF",
    marginTop: 2,
  },
  vipFeeBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  vipFeeText: { fontSize: 13, fontWeight: "700" as const, color: "#FFF" },
  vipStatsRow: { flexDirection: "row", alignItems: "center", marginBottom: 20 },
  vipStatItem: { flex: 1, alignItems: "center", gap: 4 },
  vipStatLabel: {
    fontSize: 10,
    color: "rgba(255,255,255,0.6)",
    fontWeight: "500" as const,
  },
  vipStatValue: { fontSize: 12, color: "#FFF", fontWeight: "700" as const },
  vipStatDivider: { width: 1, height: 30 },
  vipProgressSection: { marginBottom: 16 },
  vipProgressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  vipProgressLabel: {
    fontSize: 12,
    color: "rgba(255,255,255,0.8)",
    fontWeight: "600" as const,
  },
  vipProgressPercent: {
    fontSize: 14,
    color: "#FFF",
    fontWeight: "800" as const,
  },
  vipProgressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.15)",
    overflow: "hidden",
  },
  vipProgressFill: { height: "100%", borderRadius: 4 },
  vipProgressHint: {
    fontSize: 11,
    color: "rgba(255,255,255,0.55)",
    marginTop: 6,
    fontWeight: "500" as const,
  },
  vipTiersRow: { flexDirection: "row", justifyContent: "space-between" },
  vipTierDot: { alignItems: "center", gap: 4 },
  vipDot: { width: 10, height: 10, borderRadius: 5 },
  vipDotLabel: {
    fontSize: 9,
    color: "rgba(255,255,255,0.7)",
    fontWeight: "600" as const,
  },
  walletInfoCard: {
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 20,
    overflow: "hidden",
  },
  walletInfoHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 16,
  },
  walletInfoTitle: { fontSize: 15, fontWeight: "700" as const },
  walletInfoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 0.5,
  },
  walletInfoLabel: { fontSize: 13 },
  walletInfoValue: {
    fontSize: 13,
    fontWeight: "600" as const,
    maxWidth: "60%",
    textAlign: "right" as const,
  },
  settingsDivider: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 20,
  },
  settingsDividerText: {
    fontSize: 13,
    fontWeight: "800" as const,
    letterSpacing: 1.5,
  },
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
  adminDashboardBtn: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 20,
    gap: 12,
  },
  privacyCheckRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    marginVertical: 24,
    paddingHorizontal: 4,
  },
  privacyCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    justifyContent: "center",
    alignItems: "center",
  },
  privacyCheckText: { flex: 1, fontSize: 13, lineHeight: 18 },
});
