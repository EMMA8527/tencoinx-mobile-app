import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
} from "react-native";
import { X, Shield, Smartphone, LogOut } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/contexts/ThemeContext";

interface Device {
  deviceName: string;
  isCurrent: boolean;
  lastSeenAt: string;
  platform: string;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  userDevices: Device[];
}

export default function DeviceManagementModal({ visible, onClose, userDevices }: Props) {
  const { colors } = useTheme();

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
        <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Device Management</Text>
            <TouchableOpacity onPress={onClose}>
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
              <Text style={[styles.deviceSecurityText, { color: colors.info }]}>
                Switching devices triggers a 12-hour withdrawal lock for your protection.
              </Text>
            </View>
            {userDevices.map((device, i) => (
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
                      backgroundColor: device.isCurrent ? colors.success + "20" : colors.surfaceLight,
                    },
                  ]}
                >
                  <Smartphone
                    size={20}
                    color={device.isCurrent ? colors.success : colors.textSecondary}
                  />
                </View>
                <View style={styles.deviceInfo}>
                  <View style={styles.deviceNameRow}>
                    <Text style={[styles.deviceName, { color: colors.text }]}>
                      {device.deviceName}
                    </Text>
                    {device.isCurrent && (
                      <View style={[styles.currentBadge, { backgroundColor: colors.success + "20" }]}>
                        <Text style={[styles.currentText, { color: colors.success }]}>Current</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.deviceLocation, { color: colors.textSecondary }]}>
                    {device.lastSeenAt}
                  </Text>
                  <Text style={[styles.devicePlatform, { color: colors.textMuted }]}>
                    {device?.platform?.charAt(0)?.toUpperCase() + device?.platform?.slice(1)}
                  </Text>
                </View>
                {!device.isCurrent && (
                  <TouchableOpacity
                    onPress={() =>
                      Alert.alert(
                        "Remove Device",
                        `Log out ${device.deviceName} from your account? This device will need to verify identity again to log in.`,
                        [
                          { text: "Cancel", style: "cancel" },
                          {
                            text: "Log Out",
                            style: "destructive",
                            onPress: () => {
                              void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                              Alert.alert("Device Removed", `${device.deviceName} has been logged out.`);
                            },
                          },
                        ],
                      )
                    }
                    style={[styles.revokeBtn, { backgroundColor: colors.danger + "12" }]}
                  >
                    <Text style={[styles.revokeText, { color: colors.danger }]}>Log Out</Text>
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
                        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                        Alert.alert("Success", "All other devices have been logged out.");
                      },
                    },
                  ],
                )
              }
            >
              <LogOut size={16} color={colors.danger} />
              <Text style={[styles.logoutAllText, { color: colors.danger }]}>
                Log Out From All Devices
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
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
  deviceSecurityNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
  },
  deviceSecurityText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500" as const,
  },
  deviceRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  deviceIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  deviceInfo: { flex: 1 },
  deviceNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  deviceName: { fontSize: 15, fontWeight: "700" as const },
  currentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  currentText: { fontSize: 10, fontWeight: "700" as const },
  deviceLocation: { fontSize: 13, marginBottom: 2 },
  devicePlatform: { fontSize: 12 },
  revokeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  revokeText: { fontSize: 12, fontWeight: "700" as const },
  logoutAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 20,
  },
  logoutAllText: { fontSize: 15, fontWeight: "600" as const },
});
