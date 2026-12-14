import React, { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Search, SlidersHorizontal } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { FilterChip } from '@/components/ui/FilterChip';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SegmentedControl, type Segment } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { SearchField } from '@/components/market/SearchField';
import { layout, spacing } from '@/constants/layout';
import { FilterSheet } from '@/components/transaction/FilterSheet';
import { HistoryList } from '@/components/transaction/HistoryList';
import { SummaryStrip } from '@/components/transaction/SummaryStrip';
import {
  activeFilterCount,
  describeFilters,
  hasAnyFilter,
  KIND_LABEL,
  kindFromParam,
  NO_FILTERS,
  statusFromParam,
  type Filters,
} from '@/components/transaction/filters';
import { useDebounced, useGoBack } from '@/components/transaction/hooks';
import { detailLink } from '@/components/transaction/links';
import { useHistory } from '@/components/transaction/queries';
import type { TxKind } from '@/components/transaction/types';

const SEGMENTS: readonly Segment<TxKind>[] = [
  { value: 'money', label: KIND_LABEL.money },
  { value: 'crypto', label: KIND_LABEL.crypto },
  { value: 'trade', label: KIND_LABEL.trade },
];

const SEARCH_LABEL: Record<TxKind, string> = {
  money: 'Search by reference or name',
  crypto: 'Search coin, address or hash',
  trade: 'Search coin or reference',
};

const EMPTY_ACTION: Record<TxKind, { label: string; path: string }> = {
  money: { label: 'Add money', path: '/pay/deposit-fiat' },
  crypto: { label: 'Receive crypto', path: '/crypto/receive' },
  trade: { label: 'Buy crypto', path: '/crypto/buy' },
};

const SEARCH_DELAY_MS = 350;

/**
 * Every transaction in one place, split as the server splits it: money (the fiat wallet), crypto (coins on a chain) and
 * trades (buys and sales). Filters and search are sent to the server, so a short list always means "nothing matches".
 * Links: `?category=fiat|crypto|trade` picks the tab, `?status=` filters it (Home's shortcuts).
 */
export default function TransactionsScreen() {
  const router = useRouter();
  const goBack = useGoBack();
  const params = useLocalSearchParams<{ category?: string; status?: string }>();

  const [kind, setKind] = useState<TxKind>(() => kindFromParam(params.category));
  const [filters, setFilters] = useState<Filters>(() => ({
    ...NO_FILTERS,
    status: statusFromParam(kindFromParam(params.category), params.status),
  }));
  const [searchOpen, setSearchOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const search = useDebounced(filters.search, SEARCH_DELAY_MS);
  const feed = useHistory(kind, { ...filters, search });

  // Coming back from a detail, a status may have moved on: look again, but not on the first focus (the list just loaded)
  const firstFocus = useRef(true);
  const { refresh } = feed;
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      void refresh();
    }, [refresh]),
  );

  const changeKind = (next: TxKind): void => {
    if (next === kind) return;
    // Types and statuses differ per tab, so they start again; the date and the search carry over
    setFilters((current) => ({ ...current, type: null, status: null }));
    setKind(next);
  };
  const closeSearch = (): void => {
    setSearchOpen(false);
    setFilters((current) => ({ ...current, search: '' }));
  };
  const clearAll = (): void => {
    setFilters(NO_FILTERS);
    setSearchOpen(false);
  };

  const count = activeFilterCount(filters);
  const summary = describeFilters(kind, filters);
  const empty = EMPTY_ACTION[kind];

  return (
    <Screen
      scroll={false}
      testID="transactions-screen"
      bottomInset={0}
      header={
        <ScreenBar
          title="Transactions"
          onBack={goBack}
          action={{
            icon: Search,
            accessibilityLabel: searchOpen ? 'Close search' : 'Search transactions',
            selected: searchOpen,
            onPress: searchOpen ? closeSearch : () => setSearchOpen(true),
            testID: 'transactions-search',
          }}
        />
      }
    >
      <View style={styles.controls}>
        <SegmentedControl
          kind="tablist"
          accessibilityLabel="Kind of transaction"
          segments={SEGMENTS}
          value={kind}
          onChange={changeKind}
          testID="kind-tabs"
        />
        {searchOpen ? (
          <SearchField
            value={filters.search}
            onChangeText={(text) => setFilters((current) => ({ ...current, search: text }))}
            label={SEARCH_LABEL[kind]}
            autoFocus
            testID="transactions-search-field"
          />
        ) : null}
        <View style={styles.filterRow}>
          <FilterChip
            label={count > 0 ? `Filters · ${count}` : 'Filters'}
            icon={SlidersHorizontal}
            selected={count > 0}
            onPress={() => setSheetOpen(true)}
            accessibilityLabel={count > 0 ? `Filters, ${count} on` : 'Filters'}
            testID="open-filters"
          />
          {summary ? (
            <Text variant="caption" color="textSecondary" numberOfLines={1} style={styles.summary}>
              {summary}
            </Text>
          ) : null}
          {hasAnyFilter(filters) ? <Button label="Clear" variant="text" onPress={clearAll} testID="clear-filters" /> : null}
        </View>
      </View>

      <HistoryList
        kind={kind}
        feed={feed}
        filtered={hasAnyFilter({ ...filters, search })}
        header={feed.summary ? <SummaryStrip summary={feed.summary} period={filters.period} /> : null}
        onOpen={(reference) => router.push(detailLink(kind, reference) as never)}
        onClearFilters={clearAll}
        emptyAction={{ label: empty.label, onPress: () => router.push(empty.path as never) }}
      />

      <FilterSheet visible={sheetOpen} kind={kind} filters={filters} onClose={() => setSheetOpen(false)} onApply={setFilters} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  controls: { gap: spacing.sm, paddingBottom: spacing.sm },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: layout.touchTarget },
  summary: { flex: 1 },
});
