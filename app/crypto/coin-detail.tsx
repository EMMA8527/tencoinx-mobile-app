import React, { useState, useMemo, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated, ActivityIndicator } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { useQuery } from '@tanstack/react-query';
import { Info, Tag, Clock, Globe, TrendingUp } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import FeatureRestrictionNotice from '@/components/FeatureRestrictionNotice';
import { useApi } from '@/contexts/ApiContext';
import { useMarketPrefs } from '@/contexts/MarketPrefsContext';
import { api } from '@/services/api';
import type { MarketTicker } from '@/types/market';
import { formatCompactUsd, formatSignedPercent } from '@/utils/market';

import { CryptoLogo } from '@/utils/crypto';

// Where the price chart will go. The backend has no price history yet, so the space says so instead of drawing a line.
const CHART_HEIGHT = 200;

export default function CoinDetailScreen() {
  const { colors, formatUsd } = useTheme();
  const formatAmount = formatUsd;
  const { getLivePrice, marketData } = useApi();
  const { recordCoinView } = useMarketPrefs();
  const { coinId, symbol, assetId } = useLocalSearchParams<{ coinId?: string; symbol?: string; assetId?: string }>();
  const [showFullDescription, setShowFullDescription] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const rawTarget = (coinId || symbol || assetId || '').trim();
  const target = rawTarget.toUpperCase();

  const liveData = useMemo(
    () =>
      (marketData || []).find(
        (m: MarketTicker) =>
          m.symbol?.toUpperCase() === target || m.baseCoin?.toUpperCase() === target || m.id?.toString() === rawTarget,
      ),
    [marketData, rawTarget, target],
  );

  const {
    data: fetchedTicker,
    isLoading: tickerLoading,
    isError: tickerError,
  } = useQuery({
    queryKey: ['api', 'market', 'ticker-details', target],
    queryFn: async () => {
      const response = await api.market.getTickerDetails(target, 'USD');
      if (!response?.data) throw new Error('Market ticker not found');
      return response.data;
    },
    enabled: Boolean(target) && !liveData,
    staleTime: 5 * 60 * 1000,
  });

  const coin = useMemo(() => {
    const data = liveData ?? fetchedTicker;
    if (!data) return undefined;

    const coinSymbol = data.baseCoin || data.symbol || symbol || rawTarget;
    const livePrice = getLivePrice(coinSymbol);

    return {
      id: String(data.id ?? data.cmcId ?? coinSymbol.toLowerCase()),
      symbol: coinSymbol,
      name: data.name || coinSymbol,
      // Unknown stays unknown (shown as an en dash), never a made-up 0 or rank 1
      price: livePrice ?? data.price ?? null,
      change24h: data.change24h ?? data.percent_change_24h ?? null,
      volume24h: data.volume24h ?? null,
      marketCap: data.marketCap ?? null,
      rank: data.rank ?? data.cmc_rank ?? null,
      logo: data.logo || CryptoLogo(coinSymbol),
    };
  }, [liveData, fetchedTicker, symbol, rawTarget, getLivePrice]);

  // Opening a coin adds it to Recently viewed on the Watchlist screen (kept on the device, newest first, 20 at most)
  const viewedSymbol = coin?.symbol;
  useEffect(() => {
    if (viewedSymbol) recordCoinView(viewedSymbol);
  }, [viewedSymbol, recordCoinView]);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const screenOptions = useMemo(
    () => ({
      headerStyle: { backgroundColor: colors.headerBg },
      headerTintColor: colors.text,
      title: coin?.name || target || 'Coin Detail',
    }),
    [colors.headerBg, colors.text, coin?.name, target],
  );

  if (!coin) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen options={screenOptions} />
        {tickerLoading ? (
          <ActivityIndicator style={styles.errorText} color={colors.primary} />
        ) : (
          <Text style={[styles.errorText, { color: colors.text }]}>
            {tickerError ? 'Unable to load coin details' : 'Coin not found'}
          </Text>
        )}
      </View>
    );
  }

  const description = `${coin.name} (${coin.symbol}) is a digital cryptocurrency. Track real-time price, market cap, and trading volume on TENCOINX.`;
  const { change24h } = coin;
  const priceChange = coin.price !== null && change24h !== null ? coin.price * (change24h / 100) : null;
  const changeColor = change24h === null ? colors.textSecondary : change24h >= 0 ? colors.success : colors.danger;

  return (
    <Animated.View style={[styles.container, { backgroundColor: colors.background, opacity: fadeAnim }]}>
      <Stack.Screen options={screenOptions} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.coinHeader}>
          <Image source={{ uri: coin.logo }} style={styles.coinLogo} contentFit="contain" />
          <View style={styles.coinTitleWrap}>
            <Text style={[styles.coinSymbol, { color: colors.text }]}>
              {coin.symbol} ({coin.symbol}) Price
            </Text>
          </View>
        </View>

        <View style={styles.priceSection}>
          <Text style={[styles.priceMain, { color: colors.text }]}>
            {coin.price === null ? '–' : `$${formatAmount(coin.price)}`}
          </Text>
          <Text style={[styles.priceChange, { color: changeColor }]}>
            {priceChange === null || change24h === null
              ? '– 24h'
              : `${change24h >= 0 ? '+' : '−'}$${formatAmount(Math.abs(priceChange))} (${formatSignedPercent(change24h)}) 24h`}
          </Text>
        </View>

        <View style={styles.chartSection}>
          <View style={[styles.chartEmpty, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <TrendingUp size={24} color={colors.textSecondary} strokeWidth={1.75} />
            <Text style={[styles.chartEmptyText, { color: colors.textSecondary }]}>Price history coming soon</Text>
          </View>
        </View>

        <FeatureRestrictionNotice feature="tradingEnabled" style={{ marginHorizontal: 20 }} />

        <View
          style={[styles.warningBanner, { backgroundColor: colors.warning + '15', borderColor: colors.warning + '30' }]}
        >
          <Info size={18} color={colors.info} />
          <Text style={[styles.warningText, { color: colors.textSecondary }]}>
            Cryptocurrency prices are highly volatile. Invest only what you can afford to lose.
          </Text>
        </View>

        <View style={styles.aboutSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>About {coin.symbol}</Text>
          <Text
            style={[styles.aboutText, { color: colors.textSecondary }]}
            numberOfLines={showFullDescription ? undefined : 3}
          >
            {description}
          </Text>
          <TouchableOpacity onPress={() => setShowFullDescription(!showFullDescription)}>
            <Text style={[styles.seeMore, { color: colors.info }]}>
              {showFullDescription ? 'Show less' : 'See more'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.statsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.statsTitle, { color: colors.text }]}>Market stats</Text>

          <View style={[styles.statRow, { borderBottomColor: colors.border }]}>
            <View style={styles.statLeft}>
              <Tag size={16} color={colors.primary} />
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Market Cap</Text>
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>{formatCompactUsd(coin.marketCap)}</Text>
          </View>

          <View style={[styles.statRow, { borderBottomColor: colors.border }]}>
            <View style={styles.statLeft}>
              <Clock size={16} color={colors.primary} />
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>24h change</Text>
            </View>
            <Text style={[styles.statValue, { color: changeColor }]}>{formatSignedPercent(change24h)}</Text>
          </View>

          <View style={[styles.statRow, { borderBottomColor: colors.border }]}>
            <View style={styles.statLeft}>
              <Globe size={16} color={colors.primary} />
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>24h Volume</Text>
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>{formatCompactUsd(coin.volume24h)}</Text>
          </View>

          <View style={[styles.statRow, { borderBottomColor: colors.border }]}>
            <View style={styles.statLeft}>
              <Globe size={16} color={colors.primary} />
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Popularity</Text>
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>{coin.rank === null ? '–' : `#${coin.rank}`}</Text>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingBottom: 20 },
  errorText: { fontSize: 16, textAlign: 'center', marginTop: 100 },
  coinHeader: { alignItems: 'center', paddingTop: 12 },
  coinLogo: { width: 48, height: 48, borderRadius: 24, marginBottom: 8 },
  coinTitleWrap: { alignItems: 'center' },
  coinSymbol: { fontSize: 14, fontWeight: '500' as const },
  priceSection: { alignItems: 'center', paddingVertical: 16 },
  priceMain: { fontSize: 36, fontWeight: '800' as const },
  priceChange: { fontSize: 15, marginTop: 4, fontWeight: '500' as const },
  chartSection: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 },
  chartEmpty: {
    height: CHART_HEIGHT,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  chartEmptyText: { fontSize: 14, fontWeight: '500' as const },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 20,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 24,
  },
  warningText: { flex: 1, fontSize: 13, lineHeight: 18 },
  aboutSection: { paddingHorizontal: 20, marginBottom: 24 },
  sectionTitle: { fontSize: 18, fontWeight: '700' as const, marginBottom: 10 },
  aboutText: { fontSize: 14, lineHeight: 22 },
  seeMore: { fontSize: 14, fontWeight: '600' as const, marginTop: 6 },
  statsCard: { marginHorizontal: 20, borderRadius: 16, borderWidth: 1, padding: 20 },
  statsTitle: { fontSize: 18, fontWeight: '700' as const, marginBottom: 16 },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 0.5,
  },
  statLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statLabel: { fontSize: 14 },
  statValue: { fontSize: 15, fontWeight: '700' as const },
});
