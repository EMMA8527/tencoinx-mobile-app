import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { SearchX } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';
import { useMarketPrefs } from '@/contexts/MarketPrefsContext';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useWatchToggle } from '@/hooks/useWatchToggle';
import { layout, radii } from '@/constants/layout';
import { CryptoLogo } from '@/utils/crypto';
import { matchesQuery, type MarketCoin } from '@/utils/market';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ModalWindow } from '@/components/ui/ModalWindow';
import { Text } from '@/components/ui/Text';
import { WatchStar } from '@/components/ui/WatchStar';
import { SearchField } from './SearchField';

export interface CoinPickerSheetProps {
  visible: boolean;
  /** The coins to pick from (the top 100 by market cap). */
  coins: readonly MarketCoin[];
  onClose: () => void;
}

/** A bottom sheet: search the coins and tap a star to add or remove one. `surface`, top radius 24, a 36 x 4 grabber. */
export function CoinPickerSheet({ visible, coins, onClose }: CoinPickerSheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const { isWatched } = useMarketPrefs();
  const toggleWatch = useWatchToggle();
  const [query, setQuery] = useState('');

  const matches = useMemo(() => coins.filter((coin) => matchesQuery(coin, query)), [coins, query]);

  const close = () => {
    setQuery('');
    onClose();
  };

  return (
    <ModalWindow
      visible={visible}
      transparent
      animationType={reduceMotion ? 'none' : 'slide'}
      onRequestClose={close}
      statusBarTranslucent
    >
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={close}
          style={StyleSheet.absoluteFill}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              paddingBottom: insets.bottom + layout.screenPadding,
            },
          ]}
        >
          <View style={[styles.grabber, { backgroundColor: colors.border }]} />
          <Text variant="title" accessibilityRole="header">
            Add coins to watchlist
          </Text>
          <SearchField value={query} onChangeText={setQuery} label="Search coins" testID="picker-search" />
          <FlatList
            data={matches}
            keyExtractor={(coin) => coin.symbol}
            keyboardShouldPersistTaps="handled"
            style={styles.list}
            ListEmptyComponent={
              <EmptyState
                icon={SearchX}
                title="No coins match this search"
                body="Check the spelling, or try a ticker like BTC."
              />
            }
            renderItem={({ item }) => (
              <View style={[styles.row, { borderBottomColor: colors.border }]}>
                <Image
                  source={{ uri: item.logo ?? CryptoLogo(item.symbol) }}
                  style={styles.logo}
                  contentFit="contain"
                />
                <View style={styles.names}>
                  <Text variant="bodyStrong" numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text variant="caption" color="textSecondary" numberOfLines={1}>
                    {item.symbol}
                  </Text>
                </View>
                <WatchStar
                  watched={isWatched(item.symbol)}
                  coinName={item.name}
                  onToggle={() => void toggleWatch(item.symbol, item.name)}
                  testID={`picker-star-${item.symbol}`}
                />
              </View>
            )}
          />
          <Button label="Done" onPress={close} testID="picker-done" />
        </View>
      </View>
    </ModalWindow>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '82%',
    gap: layout.stackGap + 2,
    paddingHorizontal: layout.screenPadding,
    paddingTop: 10,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: layout.hairline,
    borderBottomWidth: 0,
  },
  grabber: { alignSelf: 'center', width: 36, height: 4, borderRadius: radii.full },
  list: { flexGrow: 0 },
  row: {
    height: layout.tableRowHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: layout.hairline,
  },
  logo: { width: layout.coinLogoRow, height: layout.coinLogoRow, borderRadius: radii.full },
  names: { flex: 1, minWidth: 0 },
});
