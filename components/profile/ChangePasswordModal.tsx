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
import { X } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";

interface Props {
  visible: boolean;
  onClose: () => void;
  onComplete: (res: any) => void;
}

export default function ChangePasswordModal({ visible, onClose, onComplete }: Props) {
  const { colors } = useTheme();
  const { changePassword } = useAuth();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmNewPassword("");
    onClose();
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmNewPassword) {
      Alert.alert("Missing Field", "Please fill in all fields.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      Alert.alert("Oops!", "New passwords do not match.");
      return;
    }
    if (newPassword.length < 8) {
      Alert.alert("Weak Password", "Password must be at least 8 characters.");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await changePassword({
        currentPassword,
        newPassword,
        confirmNewPassword,
      });

      if (result?.success) {
        onComplete({
          success: result?.success,
          message: result?.message,
          title: "Successful",
          changePass: true,
        });
        handleClose();
      } else {
        onComplete({
          success: result?.success,
          message: result?.message,
          title: "Change Unsuccessful",
        });
        handleClose();
      }
    } catch (err: any) {
      onComplete({
        success: false,
        message: err?.message ?? "Failed to change password. Please try again.",
        title: "Change Failed",
      });
      handleClose();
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
            <Text style={[styles.modalTitle, { color: colors.text }]}>Change Password</Text>
            <TouchableOpacity onPress={handleClose}>
              <X size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <View style={styles.modalBody}>
            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Current Password</Text>
            <TextInput
              style={[
                styles.modalInput,
                { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
              ]}
              placeholder="Enter current password"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              value={currentPassword}
              onChangeText={setCurrentPassword}
            />
            <Text style={[styles.modalLabel, { color: colors.textSecondary, marginTop: 16 }]}>New Password</Text>
            <TextInput
              style={[
                styles.modalInput,
                { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
              ]}
              placeholder="Enter new password"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              value={newPassword}
              onChangeText={setNewPassword}
            />
            <Text style={[styles.modalLabel, { color: colors.textSecondary, marginTop: 16 }]}>Confirm New Password</Text>
            <TextInput
              style={[
                styles.modalInput,
                { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
              ]}
              placeholder="Confirm new password"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              value={confirmNewPassword}
              onChangeText={setConfirmNewPassword}
            />
            <TouchableOpacity
              style={[
                styles.modalBtn,
                {
                  backgroundColor: colors.primary,
                  opacity: isSubmitting || !currentPassword.trim() ? 0.6 : 1,
                },
              ]}
              disabled={isSubmitting}
              onPress={handleChangePassword}
            >
              <Text style={styles.modalBtnText}>{isSubmitting ? "Updating..." : "Update Password"}</Text>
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
  modalBtn: {
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 24,
  },
  modalBtnText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" as const },
});
