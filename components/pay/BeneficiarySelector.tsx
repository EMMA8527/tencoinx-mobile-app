import React, { useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
} from "react-native";
import { User, Clock, ArrowRight, UserCheck } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { formatUserName } from "@/utils";

interface RecipientInfo {
  firstName: string;
  lastName: string;
  otherName?: string | null;
  username: string;
  uid: string;
  id: string;
  countryCode: string;
  country: string;
  flag: string;
  currency: any;
  verified: boolean;
  profileInitial: string;
  email?: string;
  phone?: string;
  accountType?: string;
}

interface Props {
  liveSuggestions: RecipientInfo[];
  recentRecipients: string[];
  searchMode: string;
  onSelectRecipient: (r: RecipientInfo) => void;
  onSelectRecent: (username: string) => void;
  isSearching: boolean;
  searchError: string;
  searchQuery: string;
}

export default function BeneficiarySelector({
  liveSuggestions,
  recentRecipients,
  searchMode,
  onSelectRecipient,
  onSelectRecent,
  isSearching,
  searchError,
  searchQuery,
}: Props) {
  const { colors } = useTheme();

  return (
    <ScrollView style={{ ...styles.container, top: 5 }} keyboardShouldPersistTaps="handled">
      {isSearching && (
        <View style={styles.searchingContainer}>
          <Text style={[styles.searchingText, { color: colors.textSecondary }]}>Searching...</Text>
        </View>
      )}

      {searchError ? (
        <View style={[styles.searchErrorBox, { backgroundColor: colors.danger + "15" }]}>
          <Text style={[styles.searchErrorText, { color: colors.danger }]}>{searchError}</Text>
        </View>
      ) : liveSuggestions.length > 0 ? (
        <View style={styles.suggestionsList}>
          {liveSuggestions.map((member) => (
            <TouchableOpacity
              key={member.id}
              style={[styles.suggestionItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => onSelectRecipient(member)}
            >
              <View style={[styles.suggestionAvatar, { backgroundColor: colors.primary + "20" }]}>
                {member.profileInitial ? (
                  <Text style={[styles.suggestionAvatarText, { color: colors.primary }]}>{member.profileInitial}</Text>
                ) : (
                  <User size={20} color={colors.primary} />
                )}
              </View>
              <View style={styles.suggestionInfo}>
                <View style={styles.suggestionNameRow}>
                  <Text style={[styles.suggestionName, { color: colors.text }]}>{formatUserName(member)}</Text>
                  {member.verified && <UserCheck size={14} color={colors.success} style={{ marginLeft: 4 }} />}
                </View>
                <Text style={[styles.suggestionSub, { color: colors.textSecondary }]}>
                  @{member.username} • {member.country} {member.flag}
                </Text>
              </View>
              <ArrowRight size={18} color={colors.textMuted} />
            </TouchableOpacity>
          ))}
        </View>
      ) : searchQuery.length > 2 && !isSearching ? (
        <View style={styles.noResultsBox}>
          <Text style={[styles.noResultsText, { color: colors.textSecondary }]}>
            No members found matching "{searchQuery}"
          </Text>
        </View>
      ) : (
        recentRecipients.length > 0 &&
        !searchQuery && (
          <View style={styles.recentSection}>
            <View style={styles.recentHeader}>
              <Clock size={16} color={colors.textSecondary} />
              <Text style={[styles.recentTitle, { color: colors.textSecondary }]}>Recent Recipients</Text>
            </View>
            {recentRecipients.map((username, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.recentItem, { backgroundColor: colors.surfaceLight }]}
                onPress={() => onSelectRecent(username)}
              >
                <View style={[styles.recentAvatar, { backgroundColor: colors.primary + "15" }]}>
                  <User size={16} color={colors.primary} />
                </View>
                <Text style={[styles.recentName, { color: colors.text }]}>@{username}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchingContainer: { padding: 16, alignItems: "center" },
  searchingText: { fontSize: 14 },
  searchErrorBox: { padding: 16, borderRadius: 12, marginHorizontal: 20, marginBottom: 16 },
  searchErrorText: { fontSize: 14, textAlign: "center", fontWeight: "600" as const },
  suggestionsList: { paddingHorizontal: 10, paddingTop: 10, paddingBottom: 10 },
  suggestionItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  suggestionAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  suggestionAvatarText: { fontSize: 16, fontWeight: "700" as const },
  suggestionInfo: { flex: 1 },
  suggestionNameRow: { flexDirection: "row", alignItems: "center", marginBottom: 2 },
  suggestionName: { fontSize: 15, fontWeight: "700" as const },
  suggestionSub: { fontSize: 13 },
  noResultsBox: { padding: 20, alignItems: "center" },
  noResultsText: { fontSize: 14 },
  recentSection: { paddingHorizontal: 20, paddingBottom: 20 },
  recentHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  recentTitle: { fontSize: 14, fontWeight: "600" as const },
  recentItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  recentAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  recentName: { fontSize: 14, fontWeight: "600" as const },
});
