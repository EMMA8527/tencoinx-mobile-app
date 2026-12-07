import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { X, CheckCircle } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { showMessage } from "react-native-flash-message";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";

interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function DeleteAccountModal({ visible, onClose }: Props) {
  const { colors } = useTheme();
  const { deleteAccount, deleteLoading } = useAuth();
  const router = useRouter();

  const [currentPassword, setCurrentPassword] = useState("");
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    setCurrentPassword("");
    setPrivacyAccepted(false);
    onClose();
  };

  const handleDeleteAccount = async () => {
    if (!currentPassword) {
      Alert.alert("Missing Field", "Please fill in all fields.");
      return;
    }
    if (!privacyAccepted) {
      Alert.alert("Oops!", "Please accept the Privacy Policy.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await deleteAccount({
        currentPassword,
        confirmDelete: privacyAccepted,
      });

      if (result?.success) {
        handleClose();
        router.replace("/auth/login" as any);
      }
    } catch (err: any) {
      const errorMessage = err?.message || err?.Message;
      showMessage({
        message: errorMessage,
        type: "danger",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Delete Account</Text>
            <TouchableOpacity onPress={handleClose}>
              <X size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <View style={styles.modalBody}>
            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Current Password</Text>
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
            <TouchableOpacity
              style={styles.privacyCheckRow}
              onPress={() => {
                setPrivacyAccepted(!privacyAccepted);
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.privacyCheckbox,
                  {
                    backgroundColor: privacyAccepted ? colors.primary : "transparent",
                    borderColor: privacyAccepted ? colors.primary : colors.border,
                  },
                ]}
              >
                {privacyAccepted && <CheckCircle size={14} color="#FFF" />}
              </View>
              <Text style={[styles.privacyCheckText, { color: colors.text }]}>
                I agree to KYC data processing and identity verification
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.modalBtn,
                {
                  backgroundColor: colors.primary,
                  opacity: isSubmitting || deleteLoading || !currentPassword.trim() ? 0.6 : 1,
                },
              ]}
              disabled={isSubmitting || deleteLoading || !currentPassword || !privacyAccepted}
              onPress={handleDeleteAccount}
            >
              <Text style={styles.modalBtnText}>
                {isSubmitting || deleteLoading ? "Deleting..." : "Delete Account"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 52,
    fontSize: 15,
  },
  privacyCheckRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 24,
    marginBottom: 24,
  },
  privacyCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
  },
  privacyCheckText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  modalBtn: {
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 30,
  },
  modalBtnText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" as const },
});
