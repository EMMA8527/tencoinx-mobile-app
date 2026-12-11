import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Check, Search } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, spacing } from '@/constants/layout';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { PressableScale } from '@/components/ui/PressableScale';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import type { FiatCurrenciesInfo } from '@/types/general';

/** Nigeria first (the home market), then A to Z. O(n log n) once per list, not per render. */
export function orderCountries(countries: readonly FiatCurrenciesInfo[]): FiatCurrenciesInfo[] {
  return [...countries].sort((a, b) => {
    if (a.countryCode === 'NG' && b.countryCode !== 'NG') return -1;
    if (b.countryCode === 'NG' && a.countryCode !== 'NG') return 1;
    return a.country.localeCompare(b.country);
  });
}

export interface CountrySheetProps {
  visible: boolean;
  onClose: () => void;
  countries: readonly FiatCurrenciesInfo[];
  selectedId?: string;
  onSelect: (country: FiatCurrenciesInfo) => void;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
}

/** The country picker for the phone code: search, Nigeria first, and every state (loading, failed, no match). */
export function CountrySheet({ visible, onClose, countries, selectedId, onSelect, loading, failed, onRetry }: CountrySheetProps) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');

  const ordered = useMemo(() => orderCountries(countries), [countries]);
  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return ordered;
    return ordered.filter(
      (country) =>
        country.country.toLowerCase().includes(needle) ||
        country.countryCode.toLowerCase().includes(needle) ||
        country.phonePrefix.includes(needle),
    );
  }, [ordered, query]);

  const close = () => {
    setQuery('');
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={close} title="Select country" testID="country-sheet">
      <View style={styles.search}>
        <TextField
          label="Search country"
          hideLabel
          icon={Search}
          placeholder="Search country or code"
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          returnKeyType="search"
        />
      </View>
      {failed && !loading ? (
        <View style={styles.banner}>
          <ErrorBanner message="Couldn't load countries. Check your connection and try again." onRetry={onRetry} />
        </View>
      ) : null}
      {loading && countries.length === 0 ? (
        <View style={styles.skeletons}>
          {[0, 1, 2, 3].map((row) => (
            <Skeleton key={row} height={layout.listRowHeight - 12} />
          ))}
        </View>
      ) : (
        <FlatList
          data={matches}
          keyExtractor={(item) => item.id ?? item.countryCode}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={styles.list}
          ListEmptyComponent={
            failed ? null : (
              <EmptyState
                icon={Search}
                title={query ? 'No countries match your search' : 'No countries available'}
                body={query ? 'Check the spelling, or search by dialling code.' : undefined}
                actionLabel={query ? 'Clear search' : undefined}
                onAction={query ? () => setQuery('') : undefined}
              />
            )
          }
          renderItem={({ item }) => {
            const selected = item.id === selectedId;
            return (
              <PressableScale
                accessibilityRole="radio"
                accessibilityLabel={`${item.country}, ${item.phonePrefix}`}
                accessibilityState={{ checked: selected }}
                onPress={() => {
                  setQuery('');
                  onSelect(item);
                }}
                contentStyle={styles.row}
              >
                <Text style={styles.flag} importantForAccessibility="no">
                  {item.flag}
                </Text>
                <View style={styles.rowText}>
                  <Text variant="bodyStrong" numberOfLines={1}>
                    {item.country}
                  </Text>
                  <Text variant="caption" color="textSecondary" tabular numberOfLines={1}>
                    {item.phonePrefix} · {item.currencyCode}
                  </Text>
                </View>
                {selected ? <Check size={20} color={colors.tint} strokeWidth={2} /> : null}
              </PressableScale>
            );
          }}
        />
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  search: { paddingHorizontal: layout.screenPadding, paddingBottom: spacing.sm },
  banner: { paddingHorizontal: layout.screenPadding, paddingBottom: spacing.sm },
  skeletons: { paddingHorizontal: layout.screenPadding, gap: spacing.sm },
  list: { flexGrow: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.listRowHeight,
    paddingHorizontal: layout.screenPadding,
  },
  flag: { fontSize: 24, lineHeight: 30 },
  rowText: { flex: 1 },
});
