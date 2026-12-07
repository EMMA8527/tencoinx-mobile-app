import React, { useState, useCallback, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Animated,
  Modal,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Fingerprint,
  ChevronRight,
  ShieldAlert,
  Smartphone,
  Clock,
  ChevronLeft,
  Phone,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import {
  getBiometricCapability,
  isBiometricEnabled,
  type BiometricCapability,
} from "@/utils/biometric";
import NoticeModal from "@/components/NoticeModal";
import { useApi } from "@/contexts/ApiContext";

type LoginMode = "pin" | "email";

export default function LoginScreen() {
  const { colors } = useTheme();
  const {
    login,
    loginWithPin,
    verifyLogin,
    loginWithBiometric,
    hasLoggedInBefore,
    clearLocalAppData,
  } = useAuth();

  const router = useRouter();

  const [mode, setMode] = useState<LoginMode>(
    hasLoggedInBefore ? "pin" : "email",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pin, setPin] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResendingOtp, setIsResendingOtp] = useState(false);
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [bioCap, setBioCap] = useState<BiometricCapability | null>(null);
  const [bioEnabled, setBioEnabled] = useState<boolean>(false);
  const [verifyGateVisible, setVerifyGateVisible] = useState(false);
  const [msgRes, setMsgRes] = useState<any | null>(null);
  const [signupStep, setSignupStep] = useState<"email" | "phone" | null>(null);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const [emailCode, setEmailCode] = useState("");
  const [loginOtpState, setLoginOtpState] = useState<any>(null);
  const [otpPin, setOtpPin] = useState("");
  const [otpVerifying, setOtpVerifying] = useState(false);

  useEffect(() => {
    (async () => {
      const [cap, enabled] = await Promise.all([
        getBiometricCapability(),
        isBiometricEnabled(),
      ]);
      setBioCap(cap);
      setBioEnabled(enabled);
    })();
  }, []);

  const shake = useCallback(() => {
    Animated.sequence([
      Animated.timing(shakeAnim, {
        toValue: 10,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: -10,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 10,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 0,
        duration: 50,
        useNativeDriver: true,
      }),
    ]).start();
  }, [shakeAnim]);

  const executeLogin = useCallback(
    async (type: "pin" | "email" | "bio", pinValue?: string) => {
      if (type === "pin" && pinValue) {
        setIsSubmitting(true);
        const result = await loginWithPin(pinValue);

        if (result?.success && result?.data) {
          router.replace("/(tabs)" as any);
        } else {
          setMsgRes({
            success: false,
            message: result?.message,
            title: "Login Unsuccessful",
          });
          shake();
          setTimeout(() => {
            setVerifyGateVisible(true);
            setPin("");
          }, 100);
        }
        setIsSubmitting(false);
      } else if (type === "email") {
        setIsSubmitting(true);
        const result = await login(email, password);

        if (result?.success && result?.data) {
          setLoginOtpState(result?.data);
          setEmailCode("");
          setTimeout(() => {
            setSignupStep("email");
          }, 100);
        } else {
          setMsgRes({
            success: false,
            message: result?.message,
            title: "Login Unsuccessful",
          });
          setTimeout(() => {
            setVerifyGateVisible(true);
          }, 100);
        }
        setIsSubmitting(false);
      } else if (type === "bio") {
        const success = await loginWithBiometric();
        if (success) {
          void Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success,
          );
          router.replace("/(tabs)" as any);
        }
      }
    },
    [loginWithPin, login, loginWithBiometric, email, password, shake, router],
  );

  const attemptLoginWithSessionCheck = useCallback(
    async (type: "pin" | "email" | "bio", pinValue?: string) => {
      // const hasSession = await checkActiveSession();
      // if (hasSession) {
      //   setShowSessionModal(true);
      //   void Haptics.notificationAsync(
      //     Haptics.NotificationFeedbackType.Warning,
      //   );
      //   return;
      // }
      await executeLogin(type, pinValue);
    },
    [executeLogin],
  );

  const handleSessionContinue = useCallback(() => {
    setShowSessionModal(false);
    router.push("/device-switch" as any);
  }, [router]);

  const handlePinPress = useCallback(
    async (digit: string) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (pin.length >= 4) return;
      const newPin = pin + digit;
      setPin(newPin);
      if (newPin.length === 4) {
        void attemptLoginWithSessionCheck("pin", newPin);
      }
    },
    [pin, attemptLoginWithSessionCheck],
  );

  const handlePinDelete = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPin((prev) => prev.slice(0, -1));
  }, []);

  const handleEmailLogin = useCallback(
    async (resend: boolean) => {
      if (!email.trim() || !password.trim()) {
        Alert.alert("Missing Fields", "Please enter email and password.");
        return;
      }

      if (resend) {
        setIsResendingOtp(true);
        try {
          const result = await login(email, password);

          if (result?.success && result?.data) {
            Alert.alert(
              "Code Sent",
              "A new verification code has been sent to your email address.",
            );
          } else {
            Alert.alert(
              "Failed to resend",
              result?.message || "Failed to resend OTP code. Please try again.",
            );
          }
        } finally {
          setIsResendingOtp(false);
        }
        return;
      }

      await clearLocalAppData();
      await attemptLoginWithSessionCheck("email");
    },
    [email, password, login, attemptLoginWithSessionCheck, clearLocalAppData],
  );

  const handleSelectEmailLogin = useCallback(async () => {
    await clearLocalAppData();
    setPin("");
    setEmailCode("");
    setOtpPin("");
    setLoginOtpState(null);
    setMode("email");
  }, [clearLocalAppData]);

  const handleBackFromVerification = useCallback(() => {
    setSignupStep(null);
    setLoginOtpState(null);
    setEmailCode("");
  }, []);

  const handleBiometric = useCallback(async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!bioCap?.available) {
      Alert.alert(
        "Not Available",
        "This device does not support biometric authentication.",
      );
      return;
    }
    if (!bioCap.enrolled) {
      Alert.alert(
        `${bioCap.label} Not Set Up`,
        `Please enroll ${bioCap.label} in your device settings to use biometric login.`,
      );
      return;
    }
    await attemptLoginWithSessionCheck("bio");
  }, [attemptLoginWithSessionCheck, bioCap]);

  const handleVerifyLogin = useCallback(async () => {
    setOtpVerifying(true);

    if (emailCode.length !== 6) {
      Alert.alert(
        "Invalid Code",
        "Please enter the 6-digit code sent to your email.",
      );
    }

    if (!loginOtpState?.userId) {
      setSignupStep(null);
      Alert.alert(
        "Invalid Code",
        "The code you entered is incorrect. Please try again.",
      );
      return;
    }

    try {
      const verifyResult = await verifyLogin(loginOtpState?.userId, emailCode.trim());

      if (verifyResult.success && verifyResult.data) {
        router.replace("/(tabs)" as any);
      } else {
        setMsgRes({
          success: false,
          message: verifyResult?.message,
          title: "OTP Verification Failed",
        });
        setTimeout(() => {
          setVerifyGateVisible(true);
        }, 100);
      }
    } catch (error: any) {
      setMsgRes({
        success: false,
        message: error?.message || "Verification failed. Please try again.",
        title: "Invalid code",
      });
      setTimeout(() => {
        setVerifyGateVisible(true);
      }, 100);
    } finally {
      setOtpVerifying(false);
      setEmailCode("");
    }
  }, [emailCode, loginOtpState, verifyLogin, router]);

  const pinDots = [0, 1, 2, 3];
  const padRows = [
    ["1", "2", "3"],
    ["4", "5", "6"],
    ["7", "8", "9"],
    ["bio", "0", "del"],
  ];

  // OTP VERIFICATION SCREEN
  if (signupStep === "email" || signupStep === "phone") {
    const isEmailStep = signupStep === "email";
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <TouchableOpacity
              onPress={handleBackFromVerification}
              style={styles.backBtn}
              accessibilityRole="button"
              accessibilityLabel="Back to sign in"
            >
              <ChevronLeft size={24} color={colors.text} />
            </TouchableOpacity>
            <View style={styles.headerSection}>
              <View
                style={[
                  styles.pinIconCircle,
                  { backgroundColor: colors.primary + "15" },
                ]}
              >
                {isEmailStep ? (
                  <Mail size={40} color={colors.primary} />
                ) : (
                  <Phone size={40} color={colors.primary} />
                )}
              </View>
              <Text style={[styles.title, { color: colors.text }]}>
                {isEmailStep
                  ? "Sign-in Verification"
                  : "Verify Your Phone Number"}
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                {isEmailStep
                  ? "We’ve sent a verification code to your email address. Enter the code below to verify your account."
                  : "We’ve sent an SMS verification code to your mobile number. Enter the code below to continue."}
              </Text>
            </View>
            <View
              style={[
                styles.inputGroup,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <TextInput
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    textAlign: "center" as const,
                    fontSize: 22,
                    letterSpacing: 4,
                  },
                ]}
                placeholder="Enter 6-Digit Code"
                placeholderTextColor={colors.textMuted}
                value={isEmailStep ? emailCode : otpPin}
                onChangeText={(text) =>
                  isEmailStep
                    ? setEmailCode(text.replace(/\D/g, ""))
                    : setOtpPin(text.replace(/\D/g, ""))
                }
                keyboardType="number-pad"
                maxLength={6}
                autoFocus
              />
            </View>
            <TouchableOpacity
              style={[
                styles.signupBtn,
                {
                  backgroundColor: colors.primary,
                  opacity:
                    (isEmailStep ? emailCode.length : otpPin.length) === 6 &&
                      !otpVerifying
                      ? 1
                      : 0.6,
                },
              ]}
              onPress={handleVerifyLogin}
              disabled={
                (isEmailStep ? emailCode.length : otpPin.length) !== 6 ||
                otpVerifying
              }
            >
              <Text style={styles.signupBtnText}>
                {otpVerifying
                  ? "Verifying..."
                  : isEmailStep
                    ? "Verify OTP"
                    : "Verify Phone"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.otpResendBtn}
              onPress={() => {
                void handleEmailLogin(true);
              }}
              disabled={otpVerifying || isResendingOtp}
            >
              {isResendingOtp ? (
                <View style={styles.resendLoading}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={[styles.otpResendText, { color: colors.primary }]}>
                    Sending...
                  </Text>
                </View>
              ) : (
                <Text style={[styles.otpResendText, { color: colors.primary }]}>
                  Resend Code
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brandSection}>
            <Image
              source={require("@/assets/images/logo.png")}
              style={styles.logoCircle}
              contentFit="contain"
            />
            <Text style={[styles.brandName, { color: colors.text }]}>
              TENCOINX
            </Text>
            <Text style={[styles.brandSub, { color: colors.textSecondary }]}>
              {mode === "pin"
                ? "Enter your PIN to continue"
                : "Sign in to your account"}
            </Text>
          </View>

          {mode === "pin" ? (
            <View style={styles.pinSection}>
              <Animated.View
                style={[
                  styles.dotsRow,
                  { transform: [{ translateX: shakeAnim }] },
                ]}
              >
                {pinDots.map((i) => (
                  <View
                    key={i}
                    style={[
                      styles.dot,
                      {
                        backgroundColor:
                          i < pin.length ? colors.primary : "transparent",
                        borderColor:
                          i < pin.length ? colors.primary : colors.border,
                      },
                    ]}
                  />
                ))}
              </Animated.View>

              {isSubmitting && (
                <View style={styles.pinLoaderRow}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text
                    style={[
                      styles.pinLoaderText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Verifying PIN...
                  </Text>
                </View>
              )}

              <View style={styles.padGrid}>
                {padRows.map((row, ri) => (
                  <View key={ri} style={styles.padRow}>
                    {row.map((key) => {
                      if (key === "bio") {
                        return (
                          <TouchableOpacity
                            key={key}
                            style={[
                              styles.padKey,
                              { backgroundColor: "transparent" },
                            ]}
                            onPress={handleBiometric}
                          >
                            <Fingerprint size={28} color={colors.primary} />
                          </TouchableOpacity>
                        );
                      }
                      if (key === "del") {
                        return (
                          <TouchableOpacity
                            key={key}
                            style={[
                              styles.padKey,
                              { backgroundColor: "transparent" },
                            ]}
                            onPress={handlePinDelete}
                          >
                            <Text
                              style={[
                                styles.padDelText,
                                { color: colors.textSecondary },
                              ]}
                            >
                              ⌫
                            </Text>
                          </TouchableOpacity>
                        );
                      }
                      return (
                        <TouchableOpacity
                          key={key}
                          style={[
                            styles.padKey,
                            {
                              backgroundColor: colors.surface,
                              opacity: isSubmitting ? 0.5 : 1,
                            },
                          ]}
                          onPress={() => handlePinPress(key)}
                          activeOpacity={0.6}
                          disabled={isSubmitting}
                        >
                          <Text
                            style={[styles.padKeyText, { color: colors.text }]}
                          >
                            {key}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ))}
              </View>

              <TouchableOpacity
                onPress={() => void handleSelectEmailLogin()}
                style={styles.switchLink}
              >
                <Text style={[styles.switchText, { color: colors.primary }]}>
                  Login with Email
                </Text>
                <ChevronRight size={16} color={colors.primary} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.emailSection}>
              <View
                style={[
                  styles.inputGroup,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Mail size={20} color={colors.textMuted} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="Email address"
                  placeholderTextColor={colors.textMuted}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View
                style={[
                  styles.inputGroup,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Lock size={20} color={colors.textMuted} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="Password"
                  // placeholderTextColor={colors.textMuted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff size={20} color={colors.textMuted} />
                  ) : (
                    <Eye size={20} color={colors.textMuted} />
                  )}
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.forgotRow}
                onPress={() => router.push("/auth/forgot-password" as any)}
              >
                <Text style={[styles.forgotText, { color: colors.primary }]}>
                  Forgot Password?
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.loginBtn,
                  {
                    backgroundColor: colors.primary,
                    opacity: isSubmitting ? 0.6 : 1,
                  },
                ]}
                onPress={() => handleEmailLogin(false)}
                // onPress={() => setVerifyGateVisible(true)}
                disabled={isSubmitting}
              >
                <Text style={styles.loginBtnText}>
                  {isSubmitting ? "Signing In..." : "Sign In"}
                </Text>
              </TouchableOpacity>

              {hasLoggedInBefore && (
                <TouchableOpacity
                  onPress={() => {
                    setMode("pin");
                    setPin("");
                  }}
                  style={styles.switchLink}
                >
                  <Text style={[styles.switchText, { color: colors.primary }]}>
                    Login with PIN
                  </Text>
                  <ChevronRight size={16} color={colors.primary} />
                </TouchableOpacity>
              )}
            </View>
          )}

          <View style={styles.bottomSection}>
            <View style={styles.signupRow}>
              <Text
                style={[styles.signupText, { color: colors.textSecondary }]}
              >
                Don't have an account?{" "}
              </Text>
              <TouchableOpacity onPress={() => router.push("/auth/signup" as any)}>
                <Text style={[styles.signupLink, { color: colors.primary }]}>
                  Sign Up
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <NoticeModal
        visible={verifyGateVisible}
        onClose={() => setVerifyGateVisible(false)}
        title={msgRes?.title}
        message={msgRes?.message}
        variant="danger"
        secondaryLabel="Try again"
        onSecondary={() => setVerifyGateVisible(false)}
        showDismiss={false}
      />

      <Modal visible={showSessionModal} animationType="fade" transparent>
        <View
          style={[styles.sessionOverlay, { backgroundColor: colors.overlay }]}
        >
          <View
            style={[styles.sessionCard, { backgroundColor: colors.background }]}
          >
            <View
              style={[
                styles.sessionIconWrap,
                { backgroundColor: colors.warning + "15" },
              ]}
            >
              <ShieldAlert size={36} color={colors.warning} />
            </View>
            <Text style={[styles.sessionTitle, { color: colors.text }]}>
              Session Already Active
            </Text>
            <Text style={[styles.sessionDesc, { color: colors.textSecondary }]}>
              Your account is currently active on another device. To continue,
              you must securely log out from your existing device.
            </Text>

            <View
              style={[
                styles.sessionDeviceRow,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View
                style={[
                  styles.sessionDeviceIcon,
                  { backgroundColor: colors.info + "15" },
                ]}
              >
                <Smartphone size={18} color={colors.info} />
              </View>
              <View style={styles.sessionDeviceInfo}>
                <Text
                  style={[styles.sessionDeviceName, { color: colors.text }]}
                >
                  iPhone 15 Pro
                </Text>
                <Text
                  style={[
                    styles.sessionDeviceTime,
                    { color: colors.textSecondary },
                  ]}
                >
                  <Clock size={11} color={colors.textSecondary} /> Active now •
                  Lagos, NG
                </Text>
              </View>
            </View>

            <View style={styles.sessionBtns}>
              <TouchableOpacity
                style={[
                  styles.sessionCancelBtn,
                  { borderColor: colors.border },
                ]}
                onPress={() => {
                  setShowSessionModal(false);
                  setPin("");
                }}
              >
                <Text
                  style={[
                    styles.sessionCancelText,
                    { color: colors.textSecondary },
                  ]}
                >
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.sessionContinueBtn,
                  { backgroundColor: colors.primary },
                ]}
                onPress={handleSessionContinue}
              >
                <Text style={styles.sessionContinueText}>
                  Continue Secure Login
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, padding: 24, justifyContent: "center" },
  backBtn: { width: 44, height: 44, justifyContent: "center", marginBottom: 8 },
  headerSection: { alignItems: "center", marginBottom: 24 },
  brandSection: { alignItems: "center", marginBottom: 40 },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  logoText: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "900" as const,
    letterSpacing: 2,
  },
  brandName: { fontSize: 28, fontWeight: "900" as const, letterSpacing: 3 },
  brandSub: { fontSize: 15, marginTop: 8 },
  pinSection: { alignItems: "center" },
  dotsRow: { flexDirection: "row", gap: 20, marginBottom: 40 },
  pinLoaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: -24,
    marginBottom: 24,
  },
  pinLoaderText: { fontSize: 14, fontWeight: "600" as const },
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 2 },
  padGrid: { width: "100%", maxWidth: 300, alignSelf: "center" },
  padRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 24,
    marginBottom: 16,
  },
  padKey: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: "center",
    alignItems: "center",
  },
  padKeyText: { fontSize: 28, fontWeight: "600" as const },
  padDelText: { fontSize: 24 },
  switchLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 24,
    paddingVertical: 8,
  },
  switchText: { fontSize: 15, fontWeight: "600" as const },
  emailSection: { width: "100%" },
  inputGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  input: { flex: 1, fontSize: 16 },
  forgotRow: { alignSelf: "flex-end", marginBottom: 24 },
  forgotText: { fontSize: 14, fontWeight: "600" as const },
  loginBtn: {
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  pinIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  title: { fontSize: 28, fontWeight: "800" as const },
  subtitle: {
    fontSize: 15,
    marginTop: 8,
    lineHeight: 22,
    textAlign: "center" as const,
  },
  signupBtn: {
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  otpResendBtn: { paddingVertical: 14 },
  resendLoading: { flexDirection: "row", alignItems: "center", gap: 8 },
  otpResendText: { fontSize: 15, fontWeight: "600" as const },
  signupBtnText: { color: "#FFFFFF", fontSize: 17, fontWeight: "700" as const },
  loginBtnText: { color: "#FFFFFF", fontSize: 17, fontWeight: "700" as const },
  bottomSection: { marginTop: 32, alignItems: "center" },
  signupRow: { flexDirection: "row", alignItems: "center" },
  signupText: { fontSize: 15 },
  signupLink: { fontSize: 15, fontWeight: "700" as const },
  sessionOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  sessionCard: {
    width: "100%",
    borderRadius: 24,
    padding: 28,
    alignItems: "center",
  },
  sessionIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  sessionTitle: {
    fontSize: 20,
    fontWeight: "700" as const,
    marginBottom: 10,
    textAlign: "center",
  },
  sessionDesc: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  sessionDeviceRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
    marginBottom: 20,
  },
  sessionDeviceIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  sessionDeviceInfo: { flex: 1 },
  sessionDeviceName: { fontSize: 15, fontWeight: "600" as const },
  sessionDeviceTime: { fontSize: 12, marginTop: 3 },
  sessionBtns: { flexDirection: "row", gap: 12, width: "100%" },
  sessionCancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
  },
  sessionCancelText: { fontSize: 15, fontWeight: "600" as const },
  sessionContinueBtn: {
    flex: 1.5,
    height: 48,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  sessionContinueText: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "700" as const,
  },
});
