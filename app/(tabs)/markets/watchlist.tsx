import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Check, History, Pencil, Plus, Star, Trash2 } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useMarketPrefs } from '@/contexts/MarketPrefsContext';
import { useMarketUniverse } from '@/hooks/useMarketData';
import { useOffline } from '@/hooks/useOffline';
import { useToast } from '@/hooks/useToast';
import { useWatchToggle } from '@/hooks/useWatchToggle';
import { layout, radii } from '@/constants/layout';
import type { MarketCoin } from '@/utils/market';
import { Card } from '@/components/ui/Card';
import { CoinTable, type RankedCoinRowData, type RowTrailing } from '@/components/ui/CoinTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { PressableScale } from '@/components/ui/PressableScale';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SegmentedControl, type Segment } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { CoinPickerSheet } from '@/components/market/CoinPickerSheet';
import { coinPath, toCoinRow } from '@/components/market/coinRow';
import { FeedBanner } from '@/components/market/FeedBanner';

const BOTTOM_INSET = layout.payButtonRaise + 24;

type WatchlistTab = 'mine' | 'recent';
const TABS: readonly Segment<WatchlistTab>[] = [
  { value: 'mine', label: 'My watchlist' },
  { value: 'recent', label: 'Recently viewed' },
];

/** A coin we have a symbol for but no price: shown with en dashes, so it can still be opened or removed. */
const unpriced = (symbol: string): MarketCoin => ({
  symbol,
  name: symbol,
  logo: null,
  rank: null,
  price: 0,
  change1h: null,
  change24h: null,
  change7d: null,
  volume24h: null,
  marketCap: null,
});

export default function WatchlistScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const feed = useMarketUniverse();
  const offline = useOffline(feed.error);
  const toast = useToast();
  const toggleWatch = useWatchToggle();
  const { watched, recent, isWatched, removeWatch, restoreWatch, moveWatch, clearRecent, restoreRecent } =
    useMarketPrefs();

  const [tab, setTab] = useState<WatchlistTab>('mine');
  const [editing, setEditing] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Watchlist coins are priced from the top 100 by market cap. Backend follow-up: a lookup by symbol for the rest.
  const bySymbol = useMemo(() => new Map(feed.data.map((coin) => [coin.symbol, coin] as const)), [feed.data]);
  const priced = useCallback((symbol: string): MarketCoin => bySymbol.get(symbol) ?? unpriced(symbol), [bySymbol]);

  const open = useCallback(
    (symbol: string) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push(coinPath(symbol) as never);
    },
    [router],
  );

  const removeWithUndo = useCallback(
    async (symbol: string, name: string, index: number) => {
      if (!(await removeWatch(symbol))) {
        toast("Couldn't update your watchlist. Try again.");
        return;
      }
      toast(`Removed ${name} from your watchlist. Tap to undo.`, { onPress: () => void restoreWatch(symbol, index) });
    },
    [removeWatch, restoreWatch, toast],
  );

  const watchRows = useMemo<RankedCoinRowData[]>(
    () =>
      watched.map((symbol, index) => {
        const coin = priced(symbol);
        const trailing: RowTrailing = editing
          ? {
              kind: 'edit',
              onMoveUp: index > 0 ? () => void moveWatch(index, index - 1) : null,
              onMoveDown: index < watched.length - 1 ? () => void moveWatch(index, index + 1) : null,
              onRemove: () => void removeWithUndo(symbol, coin.name, index),
            }
          : { kind: 'watch', watched: true, onToggle: () => void toggleWatch(symbol, coin.name) };
        return toCoinRow(coin, { rank: index + 1, onOpen: open, trailing });
      }),
    [watched, priced, editing, moveWatch, removeWithUndo, toggleWatch, open],
  );

  const recentRows = useMemo<RankedCoinRowData[]>(
    () =>
      recent.map((view, index) => {
        const coin = priced(view.symbol);
        return toCoinRow(coin, {
          rank: index + 1,
          onOpen: open,
          trailing: {
            kind: 'watch',
            watched: isWatched(view.symbol),
            onToggle: () => void toggleWatch(view.symbol, coin.name),
          },
        });
      }),
    [recent, priced, isWatched, toggleWatch, open],
  );

  const clearWithUndo = useCallback(async () => {
    const before = recent;
    if (!(await clearRecent())) {
      toast("Couldn't clear your recent views. Try again.");
      return;
    }
    toast('Recent views cleared. Tap to undo.', { onPress: () => void restoreRecent(before) });
  }, [recent, clearRecent, restoreRecent, toast]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await feed.refetch();
    } finally {
      setRefreshing(false);
    }
  }, [feed]);

  const onMine = tab === 'mine';
  const rows = onMine ? watchRows : recentRows;
  const hasRows = rows.length > 0;
  const hasData = feed.data.length > 0;
  // Skeleton rows only while prices load for coins we already know about
  const loading = feed.isLoading && hasRows;
  const canEdit = onMine && watched.length > 0;

  return (
    <Screen
      testID="watchlist-screen"
      bottomInset={BOTTOM_INSET}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
      header={
        <ScreenBar
          title="Watchlist"
          leading={Star}
          onBack={() => router.back()}
          action={
            canEdit
              ? {
                  icon: editing ? Check : Pencil,
                  accessibilityLabel: editing ? 'Done editing watchlist' : 'Edit watchlist',
                  selected: editing,
                  onPress: () => setEditing((on) => !on),
                  testID: 'watchlist-edit',
                }
              : undefined
          }
        />
      }
    >
      <View style={styles.stack}>
        <SegmentedControl
          testID="watchlist-tabs"
          kind="tablist"
          accessibilityLabel="Watchlist views"
          segments={TABS}
          value={tab}
          onChange={(next) => {
            setTab(next);
            setEditing(false);
          }}
        />

        {hasRows ? (
          <FeedBanner
            error={feed.error}
            offline={offline}
            hasData={hasData}
            updatedAt={feed.updatedAt}
            onRetry={() => void refresh()}
          />
        ) : null}

        {hasRows ? (
          <CoinTable
            testID={onMine ? 'watchlist-table' : 'recent-table'}
            trailing={onMine && editing ? 'edit' : 'watch'}
            accessibilityLabel={onMine ? 'Your watchlist' : 'Recently viewed coins'}
            rows={rows}
            loading={loading}
            skeletonRows={Math.min(rows.length, 6)}
          />
        ) : onMine ? (
          <Card>
            <EmptyState
              icon={Star}
              title="No coins on your watchlist yet"
              body="Tap the star on any coin to follow its price here."
              actionLabel="Add coins to watchlist"
              onAction={() => setPickerOpen(true)}
            />
          </Card>
        ) : (
          <Card>
            <EmptyState icon={History} title="Nothing viewed yet" body="Coins you open show up here." />
          </Card>
        )}

        {onMine && hasRows ? (
          <ActionRow
            label="Add coins to watchlist"
            tone="gold"
            icon={Plus}
            onPress={() => setPickerOpen(true)}
            testID="watchlist-add"
          />
        ) : null}
        {!onMine && recent.length > 0 ? (
          <ActionRow
            label="Clear recent views"
            tone="plain"
            leadingIcon={History}
            icon={Trash2}
            onPress={() => void clearWithUndo()}
            testID="recent-clear"
          />
        ) : null}
      </View>

      <CoinPickerSheet visible={pickerOpen} coins={feed.data} onClose={() => setPickerOpen(false)} />
    </Screen>
  );
}

interface ActionRowProps {
  label: string;
  /** `gold` is the screen's one gold action (text on a card); `plain` is the quiet one. */
  tone: 'gold' | 'plain';
  icon: typeof Plus;
  leadingIcon?: typeof Plus;
  onPress: () => void;
  testID?: string;
}

function ActionRow({ label, tone, icon: Icon, leadingIcon: Leading, onPress, testID }: ActionRowProps) {
  const { colors } = useTheme();
  const gold = tone === 'gold';
  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={label}
      onPress={onPress}
      contentStyle={[styles.action, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      {Leading ? <Leading size={18} color={colors.textSecondary} strokeWidth={1.75} /> : null}
      <Text variant="bodyStrong" color={gold ? 'primaryLight' : 'text'} style={styles.actionLabel}>
        {label}
      </Text>
      <Icon size={18} color={gold ? colors.primaryLight : colors.textSecondary} strokeWidth={1.75} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.stackGap },
  action: {
    minHeight: layout.touchTarget + 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: layout.cardPadding + 4,
    borderRadius: radii.card,
    borderWidth: layout.hairline,
  },
  actionLabel: { flex: 1 },
});
