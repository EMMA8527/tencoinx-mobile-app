import React from 'react';
import {
  Animated,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Banknote, Bitcoin, Search, ArrowLeftRight, X } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import {
  DatePeriod,
  PERIOD_LABELS,
  STATUS_FILTERS,
  TxCategory,
  TxStatusFilter,
} from '@/types/transactions.types';

export interface TransactionFiltersProps {
  category: TxCategory;
  onSelectCategory: (category: TxCategory) => void;
  showSearch: boolean;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  searchAnimWidth: Animated.AnimatedInterpolation<string | number>;
  datePeriod: DatePeriod;
  onSelectDatePeriod: (period: DatePeriod) => void;
  statusFilter: TxStatusFilter;
  onSelectStatusFilter: (status: TxStatusFilter) => void;
  filteredCount: number;
  isLoading: boolean;
  onClearFilters: () => void;
  colors: any;
}

const CATEGORY_TABS: { key: TxCategory; label: string; icon: any }[] = [
  { key: 'crypto', label: 'Crypto', icon: Bitcoin },
  { key: 'fiat', label: 'Fiat', icon: Banknote },
  { key: 'trade', label: 'Trade', icon: ArrowLeftRight },
];

const PERIODS: DatePeriod[] = ['week', 'month', 'year'];

export default function TransactionFilters({
  category,
  onSelectCategory,
  showSearch,
  searchQuery,
  onSearchQueryChange,
  searchAnimWidth,
  datePeriod,
  onSelectDatePeriod,
  statusFilter,
  onSelectStatusFilter,
  filteredCount,
  isLoading,
  onClearFilters,
  colors,
}: TransactionFiltersProps) {
  const hasActiveFilters =
    statusFilter !== 'all' || searchQuery.trim().length > 0;

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryRow}
      >
        {CATEGORY_TABS.map((tab) => {
          const TabIcon = tab.icon;
          const isActive = category === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.categoryTab,
                {
                  backgroundColor: isActive ? colors.primary : colors.surface,
                  borderColor: isActive ? colors.primary : colors.border,
                },
              ]}
              onPress={() => {
                onSelectCategory(tab.key);
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
            >
              <TabIcon
                size={16}
                color={isActive ? '#FFF' : colors.textSecondary}
              />
              <Text
                style={[
                  styles.categoryTabText,
                  { color: isActive ? '#FFF' : colors.textSecondary },
                ]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {showSearch && (
        <Animated.View
          style={[
            styles.searchBox,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              width: searchAnimWidth as any,
            },
          ]}
        >
          <Search size={18} color={colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search transactions..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={onSearchQueryChange}
            autoFocus
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => onSearchQueryChange('')}>
              <X size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </Animated.View>
      )}

      <View style={styles.dateFilterRow}>
        {PERIODS.map((period) => {
          const isActive = datePeriod === period;
          return (
            <TouchableOpacity
              key={period}
              style={[
                styles.dateFilterBtn,
                {
                  backgroundColor: isActive
                    ? colors.primary
                    : colors.surfaceLight,
                  borderColor: isActive ? colors.primary : colors.border,
                },
              ]}
              onPress={() => {
                onSelectDatePeriod(period);
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
            >
              <Text
                style={[
                  styles.dateFilterText,
                  { color: isActive ? '#FFF' : colors.textSecondary },
                ]}
              >
                {PERIOD_LABELS[period]}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.filterScroll}>
        <FlatList
          horizontal
          data={STATUS_FILTERS}
          keyExtractor={(f) => f.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          renderItem={({ item: f }) => (
            <TouchableOpacity
              style={[
                styles.filterBtn,
                {
                  backgroundColor:
                    statusFilter === f.key
                      ? colors.primary
                      : colors.surfaceLight,
                  borderColor:
                    statusFilter === f.key ? colors.primary : colors.border,
                },
              ]}
              onPress={() => {
                onSelectStatusFilter(f.key);
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
            >
              <Text
                style={[
                  styles.filterText,
                  {
                    color:
                      statusFilter === f.key ? '#FFF' : colors.textSecondary,
                  },
                ]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      <View style={styles.resultBar}>
        <Text style={[styles.resultCount, { color: colors.textSecondary }]}>
          {isLoading
            ? 'Loading transactions...'
            : `${filteredCount} transaction${filteredCount !== 1 ? 's' : ''} · ${PERIOD_LABELS[datePeriod]}`}
        </Text>
        <View style={styles.resultActions}>
          {hasActiveFilters && (
            <TouchableOpacity onPress={onClearFilters}>
              <Text style={[styles.clearFilter, { color: colors.primary }]}>
                Clear filters
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  categoryRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    marginBottom: 8,
    paddingRight: 4,
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minWidth: 104,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  categoryTabText: { fontSize: 14, fontWeight: '600' as const },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    marginBottom: 8,
    overflow: 'hidden',
  },
  searchInput: { flex: 1, fontSize: 15 },
  dateFilterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 4,
    marginTop: 4,
  },
  dateFilterBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  dateFilterText: { fontSize: 12, fontWeight: '700' as const },
  filterScroll: { marginBottom: 4 },
  filterRow: { gap: 8, paddingVertical: 8 },
  filterBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterText: { fontSize: 13, fontWeight: '600' as const },
  resultBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  resultCount: { fontSize: 13 },
  resultActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  clearFilter: { fontSize: 13, fontWeight: '600' as const },
});
