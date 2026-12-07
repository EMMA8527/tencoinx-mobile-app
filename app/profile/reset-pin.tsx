import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Keyboard,
} from "react-native";
import { Stack, useRouter } from "expo-router";
import {
  ShieldCheck,
  ChevronLeft,
  Clock,
  CheckCircle2,
  Lock,
  Smartphone,
  AlertTriangle,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { maskEmail } from "@/utils/helper";
import { showMessage } from "react-native-flash-message";

type Step =
  | "start_reset_pin"
  | "confirm_pin"
  | "success";

export default function ResetPinScreen() {
  const { colors } = useTheme();
  const { user, userProfile, forgotPin, resetPin } = useAuth();
  const router = useRouter();

  const userEmail = userProfile?.email || user?.email;

  const [step, setStep] = useState<Step>("start_reset_pin");
  const [otp, setOtp] = useState<string>("");
  const [newPin, setNewPin] = useState<string>("");
  const [confirmPin, setConfirmPin] = useState<string>("");
  const [resendTimer, setResendTimer] = useState<number>(0);
  const [maskedEmail, setMaskedEmail] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const otpRefs = useRef<(TextInput | null)[]>([]);
  const pinRefs = useRef<(TextInput | null)[]>([]);
  const confirmPinRefs = useRef<(TextInput | null)[]>([]);

  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const successScale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (userEmail) {
      const masked = maskEmail(userEmail!);
      setMaskedEmail(masked);
    }
  }, [userEmail]);

  useEffect(() => {
    const stepIndex = {
      start_reset_pin: 0,
      confirm_pin: 1,
      success: 2,
    };
    Animated.timing(progressAnim, {
      toValue: (stepIndex[step] + 1) / 3,
      duration: 400,
      useNativeDriver: false,
    }).start();
  }, [step, progressAnim]);

  useEffect(() => {
    if (resendTimer > 0) {
      const interval = setInterval(() => setResendTimer((t) => t - 1), 1000);
      return () => clearInterval(interval);
    }
  }, [resendTimer]);

  const animateTransition = useCallback(
    (next: Step) => {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: -30,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setStep(next);
        slideAnim.setValue(30);
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 250,
            useNativeDriver: true,
          }),
          Animated.timing(slideAnim, {
            toValue: 0,
            duration: 250,
            useNativeDriver: true,
          }),
        ]).start();
      });
    },
    [fadeAnim, slideAnim],
  );

  const handleSendOtp = useCallback(async () => {
    setIsLoading(true);
    try {

      await forgotPin({
        email: userEmail!,
      });

      setResendTimer(60);
      setTimeout(() => {
        animateTransition("confirm_pin");
      }, 200);

      showMessage({
        message: `A verification code has been sent to your email.`,
        type: "success",
      });

    } catch (error: any) {
      const errorMessage = error?.message || error?.Message;
      showMessage({
        message: errorMessage,
        type: "danger",
      });
    } finally {
      setIsLoading(false);
    }
  }, [
    animateTransition,
    forgotPin,
    userEmail,
  ]);

  const handleResendOtp = useCallback(async () => {
    setIsLoading(true);
    if (resendTimer > 0) return;

    try {

      await forgotPin({
        email: userEmail!,
      });

      setResendTimer(60);
      showMessage({
        message: `A new verification code has been sent to your email.`,
        type: "success",
      });

    } catch (error: any) {
      const errorMessage = error?.message || error?.Message;
      showMessage({
        message: errorMessage,
        // description: "This is our second message",
        type: "danger",
      });
    } finally {
      setIsLoading(false);
    }
  }, [resendTimer, forgotPin, userEmail]);

  const handleConfirmPin = useCallback(async () => {
    setIsLoading(true);
    if (confirmPin.length !== 4) {
      Alert.alert("Error", "Please enter a 4-digit PIN.");
      return;
    }
    if (newPin !== confirmPin) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Mismatch", "PINs do not match. Please try again.");
      setConfirmPin("");
      return;
    }

    Keyboard.dismiss();

    try {

      await resetPin({
        email: userEmail!,
        code: otp,
        pin: newPin,
        confirmPin,
      });

      const secureStorage = (await import("@/utils/secureStorage")).default;
      await secureStorage.setItem(
        "tcx_pin_reset_at",
        new Date().toISOString(),
      );

      animateTransition("success");

      Animated.spring(successScale, {
        toValue: 1,
        friction: 4,
        tension: 60,
        useNativeDriver: true,
        delay: 200,
      }).start();
      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      );

    } catch (error: any) {
      const errorMessage = error?.message || error?.Message;
      showMessage({
        message: errorMessage,
        // description: "This is our second message",
        type: "danger",
      });
    } finally {
      setIsLoading(false);
    }
  }, [
    newPin,
    confirmPin,
    resetPin,
    animateTransition,
    userEmail,
    otp,
    successScale,
  ]);

  const handleOtpChange = useCallback(
    (text: string, index: number) => {
      const newOtp = otp.split("");
      newOtp[index] = text;
      const joined = newOtp.join("").slice(0, 6);
      setOtp(joined);
      if (text && index < 5) {
        otpRefs.current[index + 1]?.focus();
      }
    },
    [otp],
  );

  const handleOtpKeyPress = useCallback(
    (key: string, index: number) => {
      if (key === "Backspace" && !otp[index] && index > 0) {
        otpRefs.current[index - 1]?.focus();
      }
    },
    [otp],
  );

  const handlePinChange = useCallback(
    (text: string, index: number, type: "new" | "confirm") => {
      const current = type === "new" ? newPin : confirmPin;
      const setter = type === "new" ? setNewPin : setConfirmPin;
      const refs = type === "new" ? pinRefs : confirmPinRefs;

      const arr = current.split("");
      arr[index] = text;
      const joined = arr.join("").slice(0, 4);
      setter(joined);
      if (text && index < 3) {
        refs.current[index + 1]?.focus();
      }
    },
    [newPin, confirmPin],
  );

  const handlePinKeyPress = useCallback(
    (key: string, index: number, type: "new" | "confirm") => {
      const current = type === "new" ? newPin : confirmPin;
      const refs = type === "new" ? pinRefs : confirmPinRefs;
      if (key === "Backspace" && !current[index] && index > 0) {
        refs.current[index - 1]?.focus();
      }
    },
    [newPin, confirmPin],
  );

  const renderStartResetPin = () => (
    <View style={styles.stepContent}>
      <View
        style={[styles.iconCircle, { backgroundColor: colors.info + "15" }]}
      >
        <Smartphone size={36} color={colors.info} />
      </View>
      <Text style={[styles.stepTitle, { color: colors.text }]}>
        Verify Your Identity
      </Text>
      <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
        {`We'll send a one-time verification code to your registered email to confirm your identity.`}
      </Text>
      <View
        style={[
          styles.phoneCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Smartphone size={20} color={colors.primary} />
        <View style={styles.phoneInfo}>
          <Text style={[styles.phoneLabel, { color: colors.textSecondary }]}>
            Email
          </Text>
          <Text style={[styles.phoneNumber, { color: colors.text }]}>
            {maskedEmail}
          </Text>
        </View>
      </View>
      <View
        style={[
          styles.warningCard,
          {
            backgroundColor: colors.warning + "10",
            borderColor: colors.warning + "30",
          },
        ]}
      >
        <AlertTriangle size={16} color={colors.warning} />

        <Text style={[styles.warningText, { color: colors.warning }]}>
          You need to verify your phone number for security reason.
        </Text>

      </View>
      <TouchableOpacity
        style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
        onPress={handleSendOtp}
        disabled={isLoading}
        activeOpacity={0.8}
        testID="send-otp-btn"
      >
        {isLoading ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <Text style={styles.primaryBtnText}>Send Verification Code</Text>
        )}
      </TouchableOpacity>
    </View>
  );

  const renderCodeInputs = (
    length: number,
    value: string,
    refs: React.MutableRefObject<(TextInput | null)[]>,
    onChange: (text: string, index: number) => void,
    onKeyPress: (key: string, index: number) => void,
    secure: boolean,
  ) => (
    <View style={styles.codeRow}>
      {Array.from({ length }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.codeCell,
            {
              backgroundColor: colors.surface,
              borderColor: value[i] ? colors.primary : colors.border,
              borderWidth: value[i] ? 2 : 1,
            },
          ]}
        >
          <TextInput
            ref={(ref) => {
              refs.current[i] = ref;
            }}
            style={[styles.codeInput, { color: colors.text }]}
            value={value[i] || ""}
            onChangeText={(text) => onChange(text.replace(/[^0-9]/g, ""), i)}
            onKeyPress={({ nativeEvent }) => onKeyPress(nativeEvent.key, i)}
            keyboardType="number-pad"
            maxLength={1}
            secureTextEntry={secure}
            selectTextOnFocus
            testID={`code-input-${i}`}
          />
        </View>
      ))}
    </View>
  );

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  const renderConfirmPin = () => (
    <View style={styles.stepContent}>
      {/** OTP Input */}
      <View
        style={[styles.iconCircle, { backgroundColor: colors.primary + "15" }]}
      >
        <ShieldCheck size={36} color={colors.primary} />
      </View>
      <Text style={[styles.stepTitle, { color: colors.text }]}>
        Enter OTP Code
      </Text>
      <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
        Enter the 6-digit code sent to {maskedEmail}
      </Text>
      {renderCodeInputs(
        6,
        otp,
        otpRefs,
        handleOtpChange,
        handleOtpKeyPress,
        false,
      )}
      <TouchableOpacity
        onPress={handleResendOtp}
        disabled={resendTimer > 0}
        style={styles.resendRow}
      >
        <Text
          style={[
            styles.resendText,
            { color: resendTimer > 0 ? colors.textMuted : colors.primary },
          ]}
        >
          {resendTimer > 0 ? `Resend code in ${resendTimer}s` : "Resend Code"}
        </Text>
      </TouchableOpacity>
      {/** new pin input */}
      {/** new Pin input */}
      <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
        Enter New PIN
      </Text>
      {renderCodeInputs(
        4,
        newPin,
        pinRefs,
        (t, i) => handlePinChange(t, i, "new"),
        (k, i) => handlePinKeyPress(k, i, "new"),
        true,
      )}
      <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
        Confirm New PIN
      </Text>
      {renderCodeInputs(
        4,
        confirmPin,
        confirmPinRefs,
        (t, i) => handlePinChange(t, i, "confirm"),
        (k, i) => handlePinKeyPress(k, i, "confirm"),
        true,
      )}
      <TouchableOpacity
        style={[
          styles.primaryBtn,
          {
            backgroundColor:
              confirmPin.length === 4 ? colors.success : colors.surfaceLight,
          },
        ]}
        onPress={handleConfirmPin}
        disabled={isLoading || confirmPin.length !== 4}
        activeOpacity={0.8}
        testID="confirm-pin-btn"
      >
        {isLoading ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <Text
            style={[
              styles.primaryBtnText,
              { opacity: confirmPin.length === 4 ? 1 : 0.5 },
            ]}
          >
            Reset PIN
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );

  const renderSuccess = () => (
    <View style={styles.stepContent}>
      <Animated.View
        style={[
          styles.successCircle,
          {
            backgroundColor: colors.success + "15",
            transform: [{ scale: successScale }],
          },
        ]}
      >
        <CheckCircle2 size={56} color={colors.success} />
      </Animated.View>
      <Text style={[styles.stepTitle, { color: colors.text, marginTop: 24 }]}>
        {`PIN Reset Successful`}
      </Text>

      <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
        Your transaction PIN has been updated. You can now use your new PIN
        for transactions.
      </Text>

      <View
        style={[
          styles.cooldownCard,
          {
            backgroundColor: colors.warning + "10",
            borderColor: colors.warning + "30",
          },
        ]}
      >
        <Clock size={24} color={colors.warning} />
        <View style={styles.cooldownInfo}>
          <Text style={[styles.cooldownTitle, { color: colors.warning }]}>
            12-Hour Withdrawal Hold
          </Text>
          <Text
            style={[styles.cooldownDesc, { color: colors.textSecondary }]}
          >
            For your security, withdrawals are disabled for 12 hours after a
            PIN reset. You can still buy, sell, and convert crypto during this
            period.
          </Text>
        </View>
      </View>
      <TouchableOpacity
        style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
        onPress={() => router.back()}
        activeOpacity={0.8}
        testID="done-btn"
      >
        <Text style={styles.primaryBtnText}>Done</Text>
      </TouchableOpacity>
    </View>
  );

  const renderStep = () => {
    switch (step) {
      case "start_reset_pin":
        return renderStartResetPin();
      case "confirm_pin":
        return renderConfirmPin();
      case "success":
        return renderSuccess();
    }
  };

  const handleBack = () => {
    const prev: Record<string, Step> = {
      confirm_pin: "start_reset_pin",
      success: "confirm_pin",
    };
    if (prev[step]) {
      animateTransition(prev[step]);
    } else {
      router.back();
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerShown: true,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          title: `Reset Transaction PIN`,
          headerShadowVisible: false,
          headerLeft: () =>
            <TouchableOpacity onPress={handleBack} style={styles.headerBack}>
              <ChevronLeft size={24} color={colors.text} />
            </TouchableOpacity>
        }}
      />
      <View
        style={[styles.progressBar, { backgroundColor: colors.surfaceLight }]}
      >
        <Animated.View
          style={[
            styles.progressFill,
            { backgroundColor: colors.primary, width: progressWidth },
          ]}
        />
      </View>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={100}
      >
        <Animated.View
          style={[
            styles.flex,
            { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
          ]}
        >
          {renderStep()}
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  headerBack: { padding: 4, marginLeft: -4 },
  progressBar: {
    height: 3,
    marginHorizontal: 20,
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: { height: "100%", borderRadius: 2 },
  stepContent: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 32,
    alignItems: "center",
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  stepTitle: {
    fontSize: 22,
    fontWeight: "700" as const,
    textAlign: "center",
    marginBottom: 10,
  },
  stepDesc: {
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 28,
    paddingHorizontal: 8,
  },
  phoneCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 14,
    width: "100%",
    marginBottom: 16,
  },
  phoneInfo: { flex: 1 },
  phoneLabel: { fontSize: 12, fontWeight: "500" as const },
  phoneNumber: {
    fontSize: 18,
    fontWeight: "700" as const,
    marginTop: 2,
    letterSpacing: 1,
  },
  warningCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
    width: "100%",
    marginBottom: 28,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "500" as const,
  },
  primaryBtn: {
    width: "100%",
    height: 54,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },
  primaryBtnText: { color: "#FFF", fontSize: 17, fontWeight: "700" as const },
  codeRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
    marginBottom: 24,
    width: "100%",
  },
  codeCell: {
    width: 48,
    height: 56,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  codeInput: {
    fontSize: 22,
    fontWeight: "700" as const,
    textAlign: "center",
    width: "100%",
    height: "100%",
  },
  resendRow: { marginBottom: 20, paddingVertical: 8 },
  resendText: { fontSize: 14, fontWeight: "600" as const },
  successCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
  },
  cooldownCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 14,
    width: "100%",
    marginBottom: 28,
    marginTop: 8,
  },
  cooldownInfo: { flex: 1 },
  cooldownTitle: { fontSize: 15, fontWeight: "700" as const, marginBottom: 4 },
  cooldownDesc: { fontSize: 13, lineHeight: 19 },
});
