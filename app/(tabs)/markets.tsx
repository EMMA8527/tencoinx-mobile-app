import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Search, Eye, EyeOff } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import FeatureRestrictionNotice from '@/components/FeatureRestrictionNotice';
import { useApi } from '@/contexts/ApiContext';
import { api } from '@/services/api';
import MiniChart from '@/components/crypto/MiniChart';

const PAGE_SIZE = 20;

export default function MarketsScreen() {
  const { colors, formatUsd, balanceVisible, toggleBalanceVisible } = useTheme();
  const { marketData, marketLoading, marketRefetch } = useApi();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [search, setSearch] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Sync initial items from ApiContext if available
  useEffect(() => {
    if (Array.isArray(marketData) && marketData.length > 0 && items.length === 0) {
      setItems(marketData);
    }
  }, [marketData, items.length]);

  const top7Coins = useMemo(() => {
    const list = items.length > 0 ? items : (Array.isArray(marketData) ? marketData : []);
    return list.slice(0, 7);
  }, [items, marketData]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await marketRefetch?.();
      const res = await api.market.getTickers({ start: 1, limit: PAGE_SIZE });
      if (res?.data && Array.isArray(res.data)) {
        setItems(res.data);
        setHasMore(res.data.length >= PAGE_SIZE);
      }
    } catch (e) {
      console.warn('Market refresh error:', e);
    } finally {
      setRefreshing(false);
    }
  }, [marketRefetch]);

  const handleLoadMore = useCallback(async () => {
    if (isLoadingMore || !hasMore || search.trim().length > 0) return;
    setIsLoadingMore(true);
    try {
      const nextStart = items.length + 1;
      const res = await api.market.getTickers({ start: nextStart, limit: PAGE_SIZE });
      const newItems = res?.data || [];
      if (newItems.length > 0) {
        setItems((prev) => {
          const existingIds = new Set(prev.map((c) => c.symbol?.toUpperCase() || c.id));
          const filtered = newItems.filter((c: any) => !existingIds.has(c.symbol?.toUpperCase() || c.id));
          return [...prev, ...filtered];
        });
        if (newItems.length < PAGE_SIZE) {
          setHasMore(false);
        }
      } else {
        setHasMore(false);
      }
    } catch (e) {
      console.warn('Load more market error:', e);
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoadingMore, hasMore, search, items.length]);

  // Filter tickers based on search query
  const filteredCoins = useMemo(() => {
    const list = items.length > 0 ? items : (Array.isArray(marketData) ? marketData : []);
    if (!search.trim()) return list;
    const q = search.trim().toLowerCase();
    return list.filter(
      (c: any) =>
        c.name?.toLowerCase().includes(q) ||
        c.symbol?.toLowerCase().includes(q) ||
        c.baseCoin?.toLowerCase().includes(q),
    );
  }, [search, items, marketData]);

  const handleCoinPress = useCallback(
    (coin: any) => {
      router.push({
        pathname: '/crypto/coin-detail' as any,
        params: {
          symbol: coin.symbol,
          coinId: coin.baseCoin || coin.symbol,
        },
      });
    },
    [router],
  );

  const renderCoinItem = useCallback(
    ({ item, index }: { item: any; index: number }) => {
      const priceText =
        item.price > 0
          ? formatUsd(item.price)
          : item.formattedPrice || '$0.00';

      const change24h = item.change24h ?? item.percent_change_24h;

      return (
        <TouchableOpacity
          onPress={() => handleCoinPress(item)}
          activeOpacity={0.7}
          style={[styles.coinRow, { borderBottomColor: colors.border }]}
        >
          <Text style={[styles.coinRank, { color: colors.textMuted }]}>
            {item.rank || item.cmc_rank || index + 1}
          </Text>
          <Image
            source={{ uri: item.logo }}
            style={styles.coinLogo}
            contentFit="contain"
          />
          <View style={styles.coinInfo}>
            <Text style={[styles.coinName, { color: colors.text }]}>{item.name}</Text>
            <Text style={[styles.coinSymbol, { color: colors.textSecondary }]}>
              {item.baseCoin || item.symbol}
            </Text>
          </View>
          <View style={styles.coinPriceCol}>
            <Text style={[styles.coinPrice, { color: colors.text }]}>{priceText}</Text>
            {change24h !== undefined ? (
              <Text
                style={[
                  styles.statusText,
                  { color: change24h >= 0 ? colors.success : colors.danger },
                ]}
              >
                {change24h >= 0 ? '+' : ''}{change24h.toFixed(2)}%
              </Text>
            ) : Boolean(item.status) && (
              <Text
                style={[
                  styles.statusText,
                  { color: item.status === 'online' ? colors.success : colors.textMuted },
                ]}
              >
                {item.status.toUpperCase()}
              </Text>
            )}
          </View>
        </TouchableOpacity>
      );
    },
    [colors, formatUsd, handleCoinPress],
  );

  const renderFooter = useCallback(() => {
    if (!isLoadingMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={colors.primary} />
        <Text style={[styles.footerText, { color: colors.textSecondary }]}>Loading more coins...</Text>
      </View>
    );
  }, [isLoadingMore, colors]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Market</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={toggleBalanceVisible}
            style={[styles.iconBtn, { backgroundColor: colors.surfaceLight }]}
          >
            {balanceVisible ? (
              <Eye size={18} color={colors.textSecondary} />
            ) : (
              <EyeOff size={18} color={colors.textSecondary} />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setShowSearch(!showSearch)}
            style={[styles.iconBtn, { backgroundColor: colors.surfaceLight }]}
          >
            <Search size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      <FeatureRestrictionNotice feature="tradingEnabled" style={{ marginHorizontal: 20, marginBottom: 10 }} />

      {showSearch && (
        <View style={[styles.searchBox, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
          <Search size={16} color={colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search cryptocurrencies..."
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
            autoFocus
          />
        </View>
      )}

      <FlatList
        data={filteredCoins}
        keyExtractor={(item, idx) => `${item.symbol || item.id || idx}`}
        renderItem={renderCoinItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        ListFooterComponent={renderFooter}
        refreshControl={
          <RefreshControl
            refreshing={refreshing || Boolean(marketLoading && items.length === 0)}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <>
            {top7Coins.length > 0 && !search.trim() && (
              <View style={styles.sliderSection}>
                <View style={styles.sliderHeader}>
                  <Text style={[styles.sliderHeaderTitle, { color: colors.textSecondary }]}>
                    TOP 7 CRYPTO
                  </Text>
                  <Text style={[styles.sliderHeaderBadge, { color: colors.primary }]}>
                    Live Movers
                  </Text>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.sliderScroll}
                >
                  {top7Coins.map((coin: any) => {
                    const priceFormatted =
                      coin.price > 0
                        ? formatUsd(coin.price)
                        : coin.formattedPrice || '$0.00';
                    const change24h = Number(coin.change24h ?? coin.percent_change_24h ?? 0);
                    const isPositive = change24h >= 0;
                    return (
                      <TouchableOpacity
                        key={`top7-${coin.symbol || coin.id}`}
                        style={[
                          styles.sliderCard,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                          },
                        ]}
                        onPress={() => handleCoinPress(coin)}
                        activeOpacity={0.7}
                      >
                        <View style={styles.sliderCardTop}>
                          <Image
                            source={{ uri: coin.logo }}
                            style={styles.sliderCoinLogo}
                            contentFit="contain"
                          />
                          <View style={styles.sliderCardInfo}>
                            <Text
                              style={[styles.sliderCoinName, { color: colors.text }]}
                              numberOfLines={1}
                            >
                              {coin.name}
                            </Text>
                            <Text
                              style={[styles.sliderCoinSymbol, { color: colors.textMuted }]}
                            >
                              {coin.baseCoin || coin.symbol}
                            </Text>
                          </View>
                        </View>
                        <Text style={[styles.sliderCoinPrice, { color: colors.text }]}>
                          {priceFormatted}
                        </Text>
                        <View style={styles.sliderCardBottom}>
                          <Text
                            style={[
                              styles.sliderCoinChange,
                              { color: isPositive ? colors.success : colors.danger },
                            ]}
                          >
                            {isPositive ? '+' : ''}{change24h.toFixed(2)}%
                          </Text>
                          <MiniChart
                            change24h={change24h}
                            isPositive={isPositive}
                            seed={coin.symbol}
                            width={54}
                            height={22}
                            color={isPositive ? colors.success : colors.danger}
                          />
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            <View style={styles.listHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>All Cryptocurrencies</Text>
              <Text style={[styles.countBadge, { color: colors.textSecondary }]}>
                {filteredCoins.length} pairs
              </Text>
            </View>
          </>
        }
        ListEmptyComponent={
          marketLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                Loading market data...
              </Text>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                No cryptocurrencies found matching &quot;{search}&quot;
              </Text>
            </View>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerTitle: { fontSize: 24, fontWeight: '800' },
  headerRight: { flexDirection: 'row', gap: 10 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    height: 42,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14 },
  listContent: { paddingBottom: 30 },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  countBadge: { fontSize: 13 },
  coinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 0.5,
  },
  coinRank: { width: 26, fontSize: 13, fontWeight: '600' },
  coinLogo: { width: 36, height: 36, borderRadius: 18, marginRight: 12 },
  coinInfo: { flex: 1 },
  coinName: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  coinSymbol: { fontSize: 12, fontWeight: '500' },
  coinPriceCol: { alignItems: 'flex-end' },
  coinPrice: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  statusText: { fontSize: 12, fontWeight: '600' },
  loadingContainer: { padding: 40, alignItems: 'center' },
  loadingText: { marginTop: 12, fontSize: 14 },
  emptyContainer: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 14, textAlign: 'center' },
  footerLoader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  footerText: { fontSize: 13 },
  sliderSection: {
    paddingVertical: 10,
    marginBottom: 6,
  },
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  sliderHeaderTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  sliderHeaderBadge: {
    fontSize: 12,
    fontWeight: '600',
  },
  sliderScroll: {
    paddingHorizontal: 20,
    gap: 10,
    paddingBottom: 4,
  },
  sliderCard: {
    width: 154,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  sliderCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  sliderCoinLogo: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  sliderCardInfo: {
    flex: 1,
  },
  sliderCoinName: {
    fontSize: 14,
    fontWeight: '700',
  },
  sliderCoinSymbol: {
    fontSize: 11,
    marginTop: 1,
  },
  sliderCoinPrice: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  sliderCardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sliderCoinChange: {
    fontSize: 12,
    fontWeight: '700',
  },
});
