import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, useRouter } from "expo-router";
import { Clock, CreditCard, Globe, ShieldCheck, Zap } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";

const HIGHLIGHTS = [
  { icon: Globe, text: "Pay online in USD anywhere VISA and Mastercard are accepted" },
  { icon: Zap, text: "Fund instantly from your TenCoinx wallet" },
  { icon: ShieldCheck, text: "Freeze, unfreeze and set spending limits in one tap" },
];

interface CardsComingSoonProps {
  /** Shown on stacked screens (e.g. card creation) so the user can leave. */
  showBack?: boolean;
}

export default React.memo(function CardsComingSoon({ showBack }: CardsComingSoonProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: showBack ? 0 : insets.top },
      ]}
    >
      {showBack ? (
        <Stack.Screen options={{ title: "Virtual Cards" }} />
      ) : (
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Virtual Cards</Text>
        </View>
      )}

      <View style={styles.content}>
        <View style={[styles.iconWrap, { backgroundColor: colors.primary + "15" }]}>
          <CreditCard size={48} color={colors.primary} />
        </View>

        <View style={[styles.badge, { backgroundColor: colors.primary + "20" }]}>
          <Clock size={12} color={colors.primary} />
          <Text style={[styles.badgeText, { color: colors.primary }]}>COMING SOON</Text>
        </View>

        <Text style={[styles.title, { color: colors.text }]}>Virtual cards are on the way</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          We are finalising our card issuing partnership. Virtual cards will be available here as
          soon as it goes live.
        </Text>

        <View style={[styles.highlights, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {HIGHLIGHTS.map(({ icon: Icon, text }) => (
            <View key={text} style={styles.highlightRow}>
              <Icon size={16} color={colors.primary} />
              <Text style={[styles.highlightText, { color: colors.textSecondary }]}>{text}</Text>
            </View>
          ))}
        </View>

        {showBack && (
          <TouchableOpacity
            style={[styles.backBtn, { backgroundColor: colors.primary }]}
            onPress={() => router.back()}
            activeOpacity={0.8}
          >
            <Text style={styles.backBtnText}>Go Back</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingVertical: 12 },
  headerTitle: { fontSize: 24, fontWeight: "800" },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    paddingBottom: 40,
  },
  iconWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 14,
  },
  badgeText: { fontSize: 11, fontWeight: "800", letterSpacing: 1 },
  title: { fontSize: 22, fontWeight: "800", textAlign: "center", marginBottom: 10 },
  subtitle: { fontSize: 14, lineHeight: 21, textAlign: "center", marginBottom: 24 },
  highlights: {
    alignSelf: "stretch",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
  },
  highlightRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  highlightText: { flex: 1, fontSize: 13, lineHeight: 18 },
  backBtn: {
    alignSelf: "stretch",
    marginTop: 24,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  backBtnText: { color: "#FFF", fontSize: 16, fontWeight: "700" },
});
