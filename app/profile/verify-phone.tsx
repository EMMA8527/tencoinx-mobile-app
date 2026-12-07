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
} from "react-native";
import { Stack, useRouter } from "expo-router";
import {
  ShieldCheck,
  Smartphone,
  ChevronLeft,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { useApi } from "@/contexts/ApiContext";
import { showMessage } from "react-native-flash-message";

type Step =
  | "verify_phone"
  | "enter_otp"
  | "success";

export default function ResetPinScreen() {
  const { colors } = useTheme();
  const { user, userProfile, refreshUserProfile } = useAuth();
  const {
    sendPhoneOtp,
    verifyPhoneOtp,
    sendPhoneOtpPending,
    verifyPhoneOtpPending,
  } = useApi();
  const router = useRouter();

  const userPhone = userProfile?.phone || user?.phone;

  const [step, setStep] = useState<Step>("verify_phone");
  const [phoneNumber, setPhoneNumber] = useState(
    userPhone?.replace(/\D/g, "") ?? "",
  );
  const [otp, setOtp] = useState<string>("");
  const [resendTimer, setResendTimer] = useState<number>(0);
  const maskedPhone =
    phoneNumber.length > 8
      ? `${phoneNumber.slice(0, 4)}****${phoneNumber.slice(-4)}`
      : phoneNumber;

  const otpRefs = useRef<(TextInput | null)[]>([]);

  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const successScale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setPhoneNumber(userPhone?.replace(/\D/g, "") ?? "");
  }, [userPhone]);

  useEffect(() => {
    const stepIndex = {
      verify_phone: 0,
      enter_otp: 1,
      new_pin: 2,
      confirm_pin: 3,
      success: 4,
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
    if (!phoneNumber.trim()) {
      showMessage({
        message: "Enter your phone number including its country code.",
        type: "danger",
      });
      return;
    }

    try {
      await sendPhoneOtp({ phoneNumber: phoneNumber.trim() });

      setResendTimer(60);
      setTimeout(() => {
        animateTransition("enter_otp");
      }, 200);

    } catch (error: any) {
      const errorMessage = error?.message || error?.Message;
      showMessage({
        message: errorMessage,
        // description: "This is our second message",
        type: "danger",
      });
    }
  }, [
    animateTransition,
    phoneNumber,
    sendPhoneOtp,
  ]);

  const handleResendOtp = useCallback(async () => {
    if (resendTimer > 0) return;
    if (!phoneNumber.trim()) {
      showMessage({
        message: "Enter your phone number including its country code.",
        type: "danger",
      });
      return;
    }

    try {
      await sendPhoneOtp({ phoneNumber: phoneNumber.trim() });

      setResendTimer(60);
      showMessage({
        message: `A new verification code has been sent to your phone number.`,
        // description: "This is our second message",
        type: "success",
      });

    } catch (error: any) {
      const errorMessage = error?.message || error?.Message;
      showMessage({
        message: errorMessage,
        // description: "This is our second message",
        type: "danger",
      });
    }
  }, [resendTimer, sendPhoneOtp, phoneNumber]);

  const handleVerifyOtp = useCallback(async () => {
    if (otp.length !== 6) {
      Alert.alert("Error", "Please enter the complete 6-digit OTP.");
      return;
    }

    try {

      await verifyPhoneOtp({
        code: otp?.trim(),
      });

      await refreshUserProfile();
      animateTransition("success");

    } catch (error: any) {
      const errorMessage = error?.message || error?.Message;
      showMessage({
        message: errorMessage,
        // description: "This is our second message",
        type: "danger",
      });
    }
  }, [otp, verifyPhoneOtp, refreshUserProfile, animateTransition]);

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

  const renderVerifyPhone = () => (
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
        Enter your full phone number, including the country code. Use digits only.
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
            Phone Number
          </Text>
          <View style={styles.phoneInputRow}>
            <Text style={[styles.phonePrefix, { color: colors.text }]}>+</Text>
            <TextInput
              style={[styles.phoneNumberInput, { color: colors.text }]}
              value={phoneNumber}
              onChangeText={(value) =>
                setPhoneNumber(value.replace(/\D/g, ""))
              }
              placeholder="e.g. 447911123456"
              placeholderTextColor={colors.textMuted}
              keyboardType="phone-pad"
              maxLength={15}
              autoComplete="tel"
              accessibilityLabel="Phone number to verify"
              testID="phone-number-input"
            />
          </View>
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
        disabled={sendPhoneOtpPending}
        activeOpacity={0.8}
        testID="send-otp-btn"
      >
        {sendPhoneOtpPending ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <Text style={styles.primaryBtnText}>Send Verification Code</Text>
        )}
      </TouchableOpacity>
    </View>
  );

  const renderEnterOtp = () => (
    <View style={styles.stepContent}>
      <View
        style={[styles.iconCircle, { backgroundColor: colors.primary + "15" }]}
      >
        <ShieldCheck size={36} color={colors.primary} />
      </View>
      <Text style={[styles.stepTitle, { color: colors.text }]}>
        Enter OTP Code
      </Text>
      <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
        Enter the 6-digit code sent to {maskedPhone}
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
        disabled={resendTimer > 0 || sendPhoneOtpPending}
        style={styles.resendRow}
      >
        {sendPhoneOtpPending ? (
          <View style={styles.resendLoading}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.resendText, { color: colors.primary }]}>
              Sending...
            </Text>
          </View>
        ) : (
          <Text
            style={[
              styles.resendText,
              { color: resendTimer > 0 ? colors.textMuted : colors.primary },
            ]}
          >
            {resendTimer > 0 ? `Resend code in ${resendTimer}s` : "Resend Code"}
          </Text>
        )}
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.primaryBtn,
          {
            backgroundColor:
              otp.length === 6 ? colors.primary : colors.surfaceLight,
          },
        ]}
        onPress={handleVerifyOtp}
        disabled={verifyPhoneOtpPending || otp.length !== 6}
        activeOpacity={0.8}
        testID="verify-otp-btn"
      >
        {verifyPhoneOtpPending ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <Text
            style={[
              styles.primaryBtnText,
              { opacity: otp.length === 6 ? 1 : 0.5 },
            ]}
          >
            Verify Code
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
        {"PhoneNumber Verified  Successfully"}
      </Text>

      <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
        🔐 Phone number verified! Your account is now more secure. Thank you
        for protecting your TENCOINX account.
      </Text>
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
      case "verify_phone":
        return renderVerifyPhone();
      case "enter_otp":
        return renderEnterOtp();
      case "success":
        return renderSuccess();
    }
  };

  const canGoBack = step !== "verify_phone" && step !== "success";
  const handleBack = () => {
    const prev: Record<string, Step> = {
      enter_otp: "verify_phone",
      new_pin: "enter_otp",
    };
    if (prev[step]) {
      animateTransition(prev[step]);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerShown: true,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          title: `${"Verify Phone Number"}`,
          headerShadowVisible: false,
          headerLeft: () =>
            canGoBack ? (
              <TouchableOpacity onPress={handleBack} style={styles.headerBack}>
                <ChevronLeft size={24} color={colors.text} />
              </TouchableOpacity>
            ) : undefined,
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
  phoneInputRow: { flexDirection: "row", alignItems: "center" },
  phonePrefix: { fontSize: 18, fontWeight: "700" as const },
  phoneNumberInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: "700" as const,
    marginTop: 2,
    letterSpacing: 1,
    paddingVertical: 4,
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
  resendLoading: { flexDirection: "row", alignItems: "center", gap: 8 },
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
