import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { ShieldCheck, X, AlertTriangle } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";

interface ReviewItem {
  label: string;
  value: string;
  highlight?: boolean;
}

interface ReviewModalProps {
  visible: boolean;
  isLoading?: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  items: ReviewItem[];
  warning?: string;
  confirmText?: string;
}

export default React.memo(function ReviewModal({
  visible,
  isLoading,
  onClose,
  onConfirm,
  title,
  items,
  warning,
  confirmText = "Confirm",
}: ReviewModalProps) {
  const { colors } = useTheme();

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <View
          style={[styles.container, { backgroundColor: colors.background }]}
        >
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
            <TouchableOpacity disabled={isLoading} onPress={onClose}>
              <X size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <ScrollView
            style={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.iconRow}>
              <View
                style={[
                  styles.shieldCircle,
                  { backgroundColor: colors.primary + "20" },
                ]}
              >
                <ShieldCheck size={32} color={colors.primary} />
              </View>
              <Text style={[styles.reviewTitle, { color: colors.text }]}>
                Review Transaction
              </Text>
              <Text style={[styles.reviewSub, { color: colors.textSecondary }]}>
                Please verify the details below before confirming.
              </Text>
            </View>
            <View
              style={[
                styles.detailsCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {items.map((item, index) => (
                <View
                  key={index}
                  style={[
                    styles.detailRow,
                    index < items.length - 1 && {
                      borderBottomWidth: 0.5,
                      borderBottomColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {item.label}
                  </Text>
                  <Text
                    style={[
                      styles.detailValue,
                      { color: item.highlight ? colors.primary : colors.text },
                    ]}
                    numberOfLines={1}
                  >
                    {item.value}
                  </Text>
                </View>
              ))}
            </View>
            {warning && (
              <View
                style={[
                  styles.warningBox,
                  {
                    backgroundColor: colors.warning + "15",
                    borderColor: colors.warning + "40",
                  },
                ]}
              >
                <AlertTriangle size={18} color={colors.warning} />
                <Text style={[styles.warningText, { color: colors.warning }]}>
                  {warning}
                </Text>
              </View>
            )}
          </ScrollView>
          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.cancelBtn, { borderColor: colors.border }]}
              onPress={onClose}
              disabled={isLoading}
            >
              <Text
                style={[styles.cancelText, { color: colors.textSecondary }]}
              >
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmBtn, { backgroundColor: colors.primary }]}
              onPress={onConfirm}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Text style={styles.confirmText}>{confirmText}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end" },
  container: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
  },
  title: { fontSize: 18, fontWeight: "700" as const },
  content: { paddingHorizontal: 20 },
  iconRow: { alignItems: "center", paddingVertical: 24 },
  shieldCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  reviewTitle: { fontSize: 18, fontWeight: "700" as const, marginBottom: 4 },
  reviewSub: { fontSize: 14, textAlign: "center" },
  detailsCard: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  detailLabel: { fontSize: 14 },
  detailValue: {
    fontSize: 14,
    fontWeight: "600" as const,
    maxWidth: "55%",
    textAlign: "right" as const,
  },
  warningBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 16,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  warningText: { flex: 1, fontSize: 13, lineHeight: 18 },
  footer: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  cancelBtn: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelText: { fontSize: 16, fontWeight: "600" as const },
  confirmBtn: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  confirmText: { fontSize: 16, fontWeight: "700" as const, color: "#FFFFFF" },
});
