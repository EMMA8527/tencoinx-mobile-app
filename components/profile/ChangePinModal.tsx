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
import { useRouter } from "expo-router";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";

interface Props {
  visible: boolean;
  onClose: () => void;
  onComplete: (res: any) => void;
}

export default function ChangePinModal({ visible, onClose, onComplete }: Props) {
  const { colors } = useTheme();
  const { changePIN } = useAuth();
  const router = useRouter();

  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    setCurrentPin("");
    setNewPin("");
    onClose();
  };

  const handleChangePin = async () => {
    if (!currentPin || !newPin) {
      Alert.alert("Missing Field", "Please fill in all fields.");
      return;
    }
    if (newPin.length !== 4) {
      Alert.alert("Oops!", "PIN must be 4 digits.");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await changePIN({
        currentPin,
        newPin,
        confirmNewPin: newPin,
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
        message: err?.message ?? "Failed to change PIN. Please try again.",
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
            <Text style={[styles.modalTitle, { color: colors.text }]}>Change Transaction PIN</Text>
            <TouchableOpacity onPress={handleClose}>
              <X size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <View style={styles.modalBody}>
            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Current PIN</Text>
            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.text,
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
            <Text style={[styles.modalLabel, { color: colors.textSecondary, marginTop: 16 }]}>New PIN</Text>
            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.text,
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
              style={[
                styles.modalBtn,
                {
                  backgroundColor: colors.primary,
                  opacity: isSubmitting || !newPin.trim() ? 0.6 : 1,
                },
              ]}
              disabled={isSubmitting}
              onPress={handleChangePin}
            >
              <Text style={styles.modalBtnText}>{isSubmitting ? "Updating..." : "Update PIN"}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.forgotPinRow}
              disabled={isSubmitting}
              onPress={() => {
                handleClose();
                router.push("/profile/reset-pin" as any);
              }}
            >
              <Text style={[styles.forgotPinText, { color: colors.primary }]}>Forgot PIN? Reset via OTP</Text>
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
    fontSize: 24,
    letterSpacing: 12,
    textAlign: "center",
  },
  modalBtn: {
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 24,
  },
  modalBtnText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" as const },
  forgotPinRow: {
    alignItems: "center",
    marginTop: 20,
    paddingVertical: 10,
  },
  forgotPinText: {
    fontSize: 14,
    fontWeight: "600" as const,
  },
});
