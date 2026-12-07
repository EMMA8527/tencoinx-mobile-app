import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Pressable,
  useWindowDimensions,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Info, AlertTriangle, XCircle, X, Shield } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";

export type NoticeVariant = "info" | "warning" | "danger" | "secure";

export interface NoticeModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  message: string;
  variant?: NoticeVariant;
  /** Primary action (e.g. Sign in, Got it) */
  primaryLabel?: string;
  onPrimary?: () => void;
  /** Optional second button on the left (e.g. Cancel) */
  secondaryLabel?: string;
  onSecondary?: () => void;
  /** Show X in header; default true when no secondary */
  showDismiss?: boolean;
  isLoading?: boolean;
}

export default React.memo(function NoticeModal({
  visible,
  onClose,
  title,
  message,
  variant = "info",
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
  showDismiss,
  isLoading,
}: NoticeModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: windowH } = useWindowDimensions();

  const dismiss = showDismiss ?? !secondaryLabel;

  const accent =
    variant === "danger"
      ? colors.danger
      : variant === "warning"
        ? colors.warning
        : colors.primary;

  const Icon =
    variant === "danger"
      ? XCircle
      : variant === "warning"
        ? AlertTriangle
        : variant === "secure"
          ? Shield
          : Info;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      statusBarTranslucent
    >
      <Pressable
        style={[styles.backdrop, { backgroundColor: colors.overlay }]}
        onPress={onClose}
      >
        <Pressable
          style={[
            styles.sheetWrap,
            {
              maxHeight: windowH * 0.88,
              paddingBottom: Math.max(insets.bottom, 12),
              paddingTop: Math.max(insets.top, 12),
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
              },
            ]}
          >
            {dismiss && (
              <TouchableOpacity
                style={[
                  styles.dismissBtn,
                  { backgroundColor: colors.surfaceLight },
                ]}
                onPress={onClose}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
            <View style={[styles.iconRing, { backgroundColor: accent + "18" }]}>
              <Icon size={28} color={accent} strokeWidth={2.25} />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
            <Text style={[styles.message, { color: colors.textSecondary }]}>
              {message}
            </Text>
            <View style={styles.actions}>
              {onPrimary && onSecondary ? (
                <>
                  <TouchableOpacity
                    style={[styles.btnGhost, { borderColor: colors.border }]}
                    onPress={onSecondary}
                    disabled={isLoading}
                    activeOpacity={0.85}
                  >
                    {isLoading ? (
                      <ActivityIndicator color="#FFF" />
                    ) : (
                      <Text
                        style={[
                          styles.btnGhostText,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {secondaryLabel}
                      </Text>
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.btnPrimary,
                      { backgroundColor: colors.primary },
                    ]}
                    onPress={onPrimary}
                    disabled={isLoading}
                    activeOpacity={0.9}
                  >
                    {isLoading ? (
                      <ActivityIndicator color="#FFF" />
                    ) : (
                      <Text style={styles.btnPrimaryText}>{primaryLabel}</Text>
                    )}
                  </TouchableOpacity>
                </>
              ) : onPrimary ? (
                <TouchableOpacity
                  style={[styles.btnFull, { backgroundColor: colors.primary }]}
                  onPress={onPrimary}
                  disabled={isLoading}
                  activeOpacity={0.9}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#FFF" />
                  ) : (
                    <Text style={styles.btnPrimaryText}>{primaryLabel}</Text>
                  )}
                </TouchableOpacity>
              ) : onSecondary ? (
                <TouchableOpacity
                  style={[styles.btnGhost, { borderColor: colors.border }]}
                  onPress={onSecondary}
                  disabled={isLoading}
                  activeOpacity={0.85}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#FFF" />
                  ) : (
                    <Text
                      style={[
                        styles.btnGhostText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {secondaryLabel}
                    </Text>
                  )}
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
});

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  sheetWrap: {
    width: "100%",
    maxWidth: 400,
    alignSelf: "center",
  },
  sheet: {
    width: "100%",
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingTop: 28,
    paddingBottom: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 16,
  },
  dismissBtn: {
    position: "absolute",
    top: 14,
    right: 14,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  iconRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "700" as const,
    textAlign: "center",
    marginBottom: 10,
    paddingHorizontal: 8,
  },
  message: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    marginBottom: 24,
    paddingHorizontal: 4,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
    paddingBottom: 20,
  },
  btnGhost: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  btnGhostText: {
    fontSize: 16,
    fontWeight: "600" as const,
  },
  btnPrimary: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  btnFull: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  btnPrimaryText: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: "#FFFFFF",
  },
});
