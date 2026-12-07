import React from "react";
import { StyleSheet, Text, View, ViewStyle } from "react-native";
import { AlertTriangle, Ban, Wrench } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useFeatureAccess } from "@/hooks/useFeatureAccess";
import { PlatformFeature } from "@/types/platform";

interface FeatureRestrictionNoticeProps {
  feature: PlatformFeature;
  style?: ViewStyle;
}

/** Banner shown when a feature is disabled platform-wide, on the user's account, or during maintenance. */
export default React.memo(function FeatureRestrictionNotice({
  feature,
  style,
}: FeatureRestrictionNoticeProps) {
  const { colors } = useTheme();
  const { getRestriction } = useFeatureAccess();
  const restriction = getRestriction(feature);

  if (!restriction) return null;

  const color = restriction.scope === "account" ? colors.danger : colors.warning;
  const Icon =
    restriction.scope === "maintenance" ? Wrench : restriction.scope === "account" ? Ban : AlertTriangle;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: color + "15", borderColor: color + "30" },
        style,
      ]}
    >
      <Icon size={18} color={color} />
      <View style={styles.info}>
        <Text style={[styles.title, { color }]}>{restriction.title}</Text>
        <Text style={[styles.message, { color: colors.textSecondary }]}>
          {restriction.message}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  info: { flex: 1 },
  title: { fontSize: 14, fontWeight: "700", marginBottom: 3 },
  message: { fontSize: 12, lineHeight: 17 },
});
