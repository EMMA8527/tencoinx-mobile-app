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
import { useRouter, useLocalSearchParams } from "expo-router";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ChevronLeft,
  KeyRound,
  ShieldCheck,
} from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import NoticeModal from "@/components/NoticeModal";
import { useAuth } from "@/contexts/AuthContext";

export default function ResetPasswordScreen() {
  const { colors } = useTheme();
  const { resetPassword } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();

  const [email, setEmail] = useState(params.email ?? "");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verifyGateVisible, setVerifyGateVisible] = useState(false);
  const [msgRes, setMsgRes] = useState<any | null>(null);
  const [done, setDone] = useState(false);

  const handleReset = useCallback(async () => {
    if (!email.trim()) {
      Alert.alert("Missing Email", "Please enter your email address.");
      return;
    }
    if (code.length !== 6) {
      Alert.alert(
        "Invalid Code",
        "Please enter the 6-digit code sent to your email.",
      );
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert("Weak Password", "Password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      Alert.alert("Password Mismatch", "New passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await resetPassword({
        email,
        code,
        newPassword,
        confirmNewPassword,
      });

      if (result?.success) {
        setDone(true);
      } else {
        setMsgRes({
          success: false,
          message: result?.message,
          title: "Reset Unsuccessful",
        });
        setTimeout(() => setVerifyGateVisible(true), 100);
      }
    } catch (err: any) {
      setMsgRes({
        success: false,
        message: err?.message ?? "Failed to reset password. Please try again.",
        title: "Reset Failed",
      });
      setTimeout(() => setVerifyGateVisible(true), 100);
    } finally {
      setIsSubmitting(false);
    }
  }, [
    email,
    code,
    newPassword,
    confirmNewPassword,
    resetPassword,
  ]);

  if (done) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.doneWrap}>
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: colors.success + "15" },
            ]}
          >
            <ShieldCheck size={42} color={colors.success} />
          </View>
          <Text
            style={[
              styles.title,
              { color: colors.text, textAlign: "center" as const },
            ]}
          >
            Password Reset
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Your password has been updated. You can now sign in with your new
            password.
          </Text>
          <TouchableOpacity
            style={[
              styles.primaryBtn,
              { backgroundColor: colors.primary, width: "100%", marginTop: 25 },
            ]}
            onPress={() => router.replace("/auth/login" as any)}
          >
            <Text style={styles.primaryBtnText}>Go to Login</Text>
          </TouchableOpacity>
        </View>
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
          contentContainerStyle={[styles.scroll, { paddingBottom: 200 }]}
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
              Reset Password
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Enter the code sent to your email and choose a new password.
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
            />
          </View>

          <View
            style={[
              styles.inputGroup,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <ShieldCheck size={20} color={colors.textMuted} />
            <TextInput
              style={[styles.input, { color: colors.text, letterSpacing: 4 }]}
              placeholder="6-Digit Code"
              placeholderTextColor={colors.textMuted}
              value={code}
              onChangeText={(t) => setCode(t.replace(/\D/g, ""))}
              keyboardType="number-pad"
              maxLength={6}
            />
          </View>

          <View
            style={[
              styles.inputGroup,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Lock size={20} color={colors.textMuted} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder="New Password (min 6)"
              placeholderTextColor={colors.textMuted}
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry={!showNewPassword}
            />
            <TouchableOpacity
              onPress={() => setShowNewPassword(!showNewPassword)}
            >
              {showNewPassword ? (
                <EyeOff size={20} color={colors.textMuted} />
              ) : (
                <Eye size={20} color={colors.textMuted} />
              )}
            </TouchableOpacity>
          </View>

          <View
            style={[
              styles.inputGroup,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Lock size={20} color={colors.textMuted} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder="Confirm New Password"
              placeholderTextColor={colors.textMuted}
              value={confirmNewPassword}
              onChangeText={setConfirmNewPassword}
              secureTextEntry={!showConfirmNewPassword}
            />
            <TouchableOpacity
              onPress={() => setShowConfirmNewPassword(!showConfirmNewPassword)}
            >
              {showConfirmNewPassword ? (
                <EyeOff size={20} color={colors.textMuted} />
              ) : (
                <Eye size={20} color={colors.textMuted} />
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[
              styles.primaryBtn,
              {
                backgroundColor: colors.primary,
                opacity: isSubmitting ? 0.6 : 1,
              },
            ]}
            onPress={handleReset}
            disabled={isSubmitting}
          >
            <Text style={styles.primaryBtnText}>
              {isSubmitting ? "Resetting..." : "Reset Password"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            disabled={isSubmitting}
            onPress={() => router.replace("/auth/login" as any)}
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
        variant="danger"
        secondaryLabel="Try again"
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
    paddingVertical: 8,
  },
  switchText: { fontSize: 15, fontWeight: "600" as const },
  doneWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
});
