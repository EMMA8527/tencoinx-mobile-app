import React, { useState, useCallback } from "react";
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
} from "react-native";
import { useRouter } from "expo-router";
import { Mail, ChevronLeft, KeyRound } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import NoticeModal from "@/components/NoticeModal";
import { useAuth } from "@/contexts/AuthContext";

export default function ForgotPasswordScreen() {
  const { colors } = useTheme();
  const { forgotPassword } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verifyGateVisible, setVerifyGateVisible] = useState(false);
  const [msgRes, setMsgRes] = useState<any | null>(null);

  const handleSendCode = useCallback(async () => {
    if (!email.trim()) {
      Alert.alert("Missing Email", "Please enter your registered email.");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await forgotPassword(email);

      if (result?.success) {
        router.push({
          pathname: "/auth/reset-password" as any,
          params: { email: email.trim() },
        });
      }

      if (result?.success && result?.message) {
        setMsgRes({
          success: result?.success,
          message: result?.message,
          title: "Successful",
        });
        setTimeout(() => setVerifyGateVisible(true), 100);
      }
    } catch (err: any) {
      setMsgRes({
        success: false,
        message: err?.message ?? "Failed to send reset code. Please try again.",
        title: "Request Failed",
      });
      setTimeout(() => setVerifyGateVisible(true), 100);
    } finally {
      setIsSubmitting(false);
    }
  }, [email, forgotPassword, router]);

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
            onPress={() => router.back()}
            style={styles.backBtn}
          >
            <ChevronLeft size={24} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.headerSection}>
            <View
              style={[
                styles.iconCircle,
                { backgroundColor: colors.primary + "15" },
              ]}
            >
              <KeyRound size={40} color={colors.primary} />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>
              Forgot Password
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Enter the email address associated with your account and we’ll
              send you a code to reset your password.
            </Text>
          </View>

          <View
            style={[
              styles.inputGroup,
              { backgroundColor: colors.surface, borderColor: colors.border },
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
              autoFocus
            />
          </View>

          <TouchableOpacity
            style={[
              styles.primaryBtn,
              {
                backgroundColor: colors.primary,
                opacity: isSubmitting || !email.trim() ? 0.6 : 1,
              },
            ]}
            onPress={handleSendCode}
            disabled={isSubmitting || !email.trim()}
          >
            <Text style={styles.primaryBtnText}>
              {isSubmitting ? "Sending..." : "Send Reset Code"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.replace("/auth/login" as any)}
            disabled={isSubmitting}
            style={styles.switchLink}
          >
            <Text style={[styles.switchText, { color: colors.primary }]}>
              Back to Login
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <NoticeModal
        visible={verifyGateVisible}
        onClose={() => setVerifyGateVisible(false)}
        title={msgRes?.title}
        message={msgRes?.message}
        variant={msgRes?.success ? "info" : "danger"}
        secondaryLabel={msgRes?.success ? "Cancel" : "Try again"}
        onSecondary={() => setVerifyGateVisible(false)}
        showDismiss={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, padding: 24, paddingTop: 60 },
  backBtn: { width: 44, height: 44, justifyContent: "center", marginBottom: 8 },
  headerSection: { alignItems: "center", marginBottom: 24 },
  iconCircle: {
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
  primaryBtn: {
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 6,
    marginBottom: 16,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700" as const,
  },
  switchLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    marginTop: 8,
    paddingVertical: 8,
  },
  switchText: { fontSize: 15, fontWeight: "600" as const },
});
