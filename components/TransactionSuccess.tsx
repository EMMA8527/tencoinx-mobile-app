import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
  ScrollView,
} from "react-native";
import {
  CheckCircle,
  ArrowRight,
  Home,
  Copy,
  ShieldCheck,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import { useTheme } from "@/contexts/ThemeContext";

export interface SuccessDetail {
  label: string;
  value: string;
  copyable?: boolean;
  highlight?: boolean;
}

interface TransactionSuccessProps {
  type:
    | "buy"
    | "sell"
    | "convert"
    | "send"
    | "receive"
    | "withdraw"
    | "deposit"
    | "send-fiat"
    | "card-fund";
  title: string;
  subtitle?: string;
  amount: string;
  details: SuccessDetail[];
  onDone: () => void;
  onViewTransaction?: () => void;
  txId?: string;
}

const TYPE_CONFIG: Record<
  string,
  { emoji: string; gradient: [string, string] }
> = {
  buy: { emoji: "🎉", gradient: ["#0ECB81", "#0AAF6E"] },
  sell: { emoji: "💰", gradient: ["#F7931A", "#D4790E"] },
  convert: { emoji: "🔄", gradient: ["#1E90FF", "#1674CC"] },
  send: { emoji: "🚀", gradient: ["#F7931A", "#D4790E"] },
  receive: { emoji: "📥", gradient: ["#0ECB81", "#0AAF6E"] },
  withdraw: { emoji: "🏦", gradient: ["#F6465D", "#D43B4F"] },
  deposit: { emoji: "💳", gradient: ["#0ECB81", "#0AAF6E"] },
  "send-fiat": { emoji: "💸", gradient: ["#1E90FF", "#1674CC"] },
  "card-fund": { emoji: "💳", gradient: ["#0ECB81", "#0AAF6E"] },
};

export default React.memo(function TransactionSuccess({
  type,
  title,
  subtitle,
  amount,
  details,
  onDone,
  onViewTransaction,
  txId,
}: TransactionSuccessProps) {
  const { colors } = useTheme();
  const config = TYPE_CONFIG[type] || TYPE_CONFIG.buy;

  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const checkScale = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    Animated.sequence([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.spring(checkScale, {
          toValue: 1,
          tension: 60,
          friction: 6,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();

    return () => pulse.stop();
  }, []);

  const handleCopy = async (text: string) => {
    await Clipboard.setStringAsync(text);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topSection}>
          <Animated.View
            style={[
              styles.checkCircleOuter,
              {
                backgroundColor: config.gradient[0] + "15",
                transform: [{ scale: pulseAnim }],
              },
            ]}
          >
            <Animated.View
              style={[
                styles.checkCircleInner,
                {
                  backgroundColor: config.gradient[0],
                  transform: [{ scale: scaleAnim }],
                },
              ]}
            >
              <Animated.View style={{ transform: [{ scale: checkScale }] }}>
                <CheckCircle size={44} color="#FFFFFF" strokeWidth={2.5} />
              </Animated.View>
            </Animated.View>
          </Animated.View>

          <Animated.View
            style={[
              styles.textSection,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <View
              style={[
                styles.successBadge,
                { backgroundColor: config.gradient[0] + "15" },
              ]}
            >
              <ShieldCheck size={14} color={config.gradient[0]} />
              <Text
                style={[styles.successBadgeText, { color: config.gradient[0] }]}
              >
                Transaction Successful
              </Text>
            </View>
            <Text style={[styles.emoji]}>{config.emoji}</Text>
            <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
            {subtitle && (
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                {subtitle}
              </Text>
            )}
            <Text
              style={[
                styles.amount,
                { color: config.gradient[0], marginBottom: 10 },
              ]}
            >
              {amount}
            </Text>
            {/* <View
              style={[
                styles.tcxBrandRow,
                { backgroundColor: colors.surfaceLight },
              ]}
            >
              <View
                style={[
                  styles.tcxMiniLogo,
                  { backgroundColor: colors.primary },
                ]}
              >
                <Text style={styles.tcxMiniText}>T</Text>
              </View>
              <Text
                style={[styles.tcxBrandLabel, { color: colors.textSecondary }]}
              >
                Powered by TencoinX
              </Text>
            </View> */}
          </Animated.View>
        </View>

        <Animated.View
          style={[
            styles.detailsSection,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View
            style={[
              styles.detailsCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {details.map((item, index) => (
              <View
                key={index}
                style={[
                  styles.detailRow,
                  index < details.length - 1 && {
                    borderBottomWidth: 0.5,
                    borderBottomColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[styles.detailLabel, { color: colors.textSecondary }]}
                >
                  {item.label}
                </Text>
                <View style={styles.detailValueRow}>
                  <Text
                    style={[
                      styles.detailValue,
                      {
                        color: item.highlight
                          ? config.gradient[0]
                          : colors.text,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {item.value}
                  </Text>
                  {item.copyable && (
                    <TouchableOpacity
                      onPress={() => handleCopy(item.value)}
                      style={styles.copyBtn}
                    >
                      <Copy size={14} color={colors.textMuted} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))}
          </View>

          {txId && (
            <View
              style={[styles.txIdBox, { backgroundColor: colors.surfaceLight }]}
            >
              <Text style={[styles.txIdLabel, { color: colors.textSecondary }]}>
                Transaction ID
              </Text>
              <TouchableOpacity
                onPress={() => handleCopy(txId)}
                style={styles.txIdRow}
              >
                <Text
                  style={[styles.txIdValue, { color: colors.textMuted }]}
                  numberOfLines={1}
                >
                  {txId}
                </Text>
                <Copy size={14} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>

        <Animated.View
          style={[
            styles.footer,
            {
              opacity: fadeAnim,
            },
          ]}
        >
          {onViewTransaction && (
            <TouchableOpacity
              style={[styles.secondaryBtn, { borderColor: colors.border }]}
              onPress={onViewTransaction}
            >
              <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
                View Transactions
              </Text>
              <ArrowRight size={18} color={colors.text} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[
              styles.primaryBtn,
              {
                backgroundColor: config.gradient[0],
                marginTop: 20,
                marginBottom: 50,
              },
            ]}
            onPress={onDone}
          >
            <Home size={20} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Done</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-between",
  },
  topSection: {
    alignItems: "center",
    paddingTop: 48,
    paddingHorizontal: 24,
  },
  checkCircleOuter: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: "center",
    alignItems: "center",
  },
  checkCircleInner: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  textSection: {
    alignItems: "center",
    marginTop: 24,
  },
  successBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 12,
  },
  successBadgeText: {
    fontSize: 13,
    fontWeight: "700" as const,
  },
  emoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  tcxBrandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  content: { paddingHorizontal: 0 },
  tcxMiniLogo: {
    width: 22,
    height: 22,
    borderRadius: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  tcxMiniText: {
    fontSize: 13,
    fontWeight: "900" as const,
    color: "#FFFFFF",
  },
  tcxBrandLabel: {
    fontSize: 12,
    fontWeight: "600" as const,
  },
  title: {
    fontSize: 22,
    fontWeight: "800" as const,
    textAlign: "center" as const,
  },
  subtitle: {
    fontSize: 14,
    marginTop: 6,
    textAlign: "center" as const,
  },
  amount: {
    fontSize: 32,
    fontWeight: "800" as const,
    marginTop: 12,
  },
  detailsSection: {
    paddingHorizontal: 20,
    flex: 1,
    justifyContent: "center",
  },
  detailsCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  detailLabel: {
    fontSize: 14,
  },
  detailValueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    maxWidth: "80%",
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "600" as const,
    textAlign: "right" as const,
  },
  copyBtn: {
    padding: 4,
  },
  txIdBox: {
    marginTop: 12,
    padding: 14,
    borderRadius: 12,
  },
  txIdLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  txIdRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  txIdValue: {
    fontSize: 12,
    flex: 1,
    fontFamily: "monospace",
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 12,
  },
  secondaryBtn: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  secondaryBtnText: {
    fontSize: 16,
    fontWeight: "600" as const,
  },
  primaryBtn: {
    height: 56,
    borderRadius: 16,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700" as const,
  },
});
