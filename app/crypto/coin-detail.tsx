import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useQuery } from '@tanstack/react-query';
import {
  Plus,
  Minus,
  Send,
  Download,
  ArrowLeftRight,
  Info,
  Tag,
  Clock,
  Globe,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/contexts/ThemeContext';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import FeatureRestrictionNotice from '@/components/FeatureRestrictionNotice';
import { useApi } from '@/contexts/ApiContext';
import { api } from '@/services/api';

import { CryptoLogo } from '@/utils/crypto';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = SCREEN_WIDTH - 40;
const CHART_HEIGHT = 200;

type TimeFrame = '1H' | '1D' | '1W' | '1M' | '6M' | '1Y';

function generateChartData(seed: number, points: number): number[] {
  const data: number[] = [];
  let value = Math.max(1, seed);
  for (let i = 0; i < points; i++) {
    const change = (Math.sin(i * 0.3 + seed) * 0.02 + Math.cos(i * 0.7 + seed * 2) * 0.015) * value;
    value = Math.max(0.0001, value + change);
    data.push(value);
  }
  return data;
}

function formatMarketCap(value: number): string {
  if (value >= 1e12) return `USD ${(value / 1e12).toFixed(2)}T`;
  if (value >= 1e9) return `USD ${(value / 1e9).toFixed(1)}B`;
  if (value >= 1e6) return `USD ${(value / 1e6).toFixed(1)}M`;
  return `USD ${value.toLocaleString()}`;
}

function formatVolume(value: number): string {
  if (value >= 1e9) return `USD ${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `USD ${(value / 1e6).toFixed(1)}M`;
  return `USD ${value.toLocaleString()}`;
}

function ChartView({ data, color, height }: { data: number[]; color: string; height: number }) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const points = data.map((val, i) => ({
    x: (i / (data.length - 1)) * CHART_WIDTH,
    y: height - ((val - min) / range) * (height - 20) - 10,
  }));

  const yLabels = useMemo(() => {
    const labels: { value: string; y: number }[] = [];
    const step = range / 4;
    for (let i = 0; i <= 4; i++) {
      const val = min + step * i;
      const y = height - ((val - min) / range) * (height - 20) - 10;
      labels.push({
        value: val < 1 ? val.toFixed(4) : val < 100 ? val.toFixed(3) : val.toFixed(1),
        y,
      });
    }
    return labels;
  }, [min, range, height]);

  return (
    <View style={{ width: CHART_WIDTH, height, position: 'relative' }}>
      {yLabels.map((label, i) => (
        <View key={i} style={{ position: 'absolute', left: 0, top: label.y - 8, flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ fontSize: 10, color: '#5E6673', width: 50 }}>{label.value}</Text>
          <View style={{ flex: 1, height: 0.5, backgroundColor: '#2B313922' }} />
        </View>
      ))}
      {points.map((point, i) => {
        if (i === 0) return null;
        const prev = points[i - 1];
        const dx = point.x - prev.x;
        const dy = point.y - prev.y;
        const length = Math.sqrt(dx * dx + dy * dy);
        const angle = Math.atan2(dy, dx) * (180 / Math.PI);
        return (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: prev.x,
              top: prev.y,
              width: length,
              height: 2,
              backgroundColor: color,
              transform: [{ rotate: `${angle}deg` }],
              transformOrigin: 'left center',
            }}
          />
        );
      })}
    </View>
  );
}

export default function CoinDetailScreen() {
  const { colors, formatUsd } = useTheme();
  const formatAmount = formatUsd;
  const { getLivePrice, marketData } = useApi();
  const { isEnabled } = useFeatureAccess();
  const router = useRouter();
  const { coinId, symbol, assetId } = useLocalSearchParams<{ coinId?: string; symbol?: string; assetId?: string }>();
  const [timeFrame, setTimeFrame] = useState<TimeFrame>('1W');
  const [_isFavorite, setIsFavorite] = useState(false);
  const [showFullDescription, setShowFullDescription] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const rawTarget = (coinId || symbol || assetId || '').trim();
  const target = rawTarget.toUpperCase();

  const liveData = useMemo(
    () =>
      (marketData || []).find(
      (m: any) =>
        m.symbol?.toUpperCase() === target ||
        m.baseCoin?.toUpperCase() === target ||
        m.id?.toString() === rawTarget,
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
      price: livePrice ?? data.price ?? 0,
      change24h: data.change24h ?? data.percent_change_24h ?? 0,
      volume24h: data.volume24h ?? 0,
      marketCap: data.marketCap ?? 0,
      rank: data.rank ?? data.cmc_rank ?? 1,
      logo: data.logo || CryptoLogo(coinSymbol),
    };
  }, [liveData, fetchedTicker, symbol, rawTarget, getLivePrice]);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const chartData = useMemo(() => {
    if (!coin) return [];
    const pointsMap: Record<TimeFrame, number> = { '1H': 60, '1D': 96, '1W': 84, '1M': 90, '6M': 90, '1Y': 90 };
    return generateChartData(coin.price + coin.rank, pointsMap[timeFrame]);
  }, [coin, timeFrame]);

  const timeFrames: TimeFrame[] = ['1H', '1D', '1W', '1M', '6M', '1Y'];

  const handleAction = useCallback((action: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({ pathname: `/${action}` as any, params: { coinId: coin?.id } });
  }, [router, coin]);

  const _toggleFavorite = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsFavorite(prev => !prev);
  }, []);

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
            {tickerError ? "Unable to load coin details" : "Coin not found"}
          </Text>
        )}
      </View>
    );
  }

  const description = `${coin.name} (${coin.symbol}) is a digital cryptocurrency. Track real-time price, market cap, and trading volume on TENCOINX.`;
  const priceChange = coin.price * (coin.change24h / 100);
  const chartColor = coin.change24h >= 0 ? colors.success : colors.danger;

  const actions = [
    { key: 'buy', label: 'Buy', icon: Plus, blocked: !isEnabled('tradingEnabled') },
    { key: 'sell', label: 'Sell', icon: Minus, blocked: !isEnabled('tradingEnabled') },
    { key: 'send', label: 'Send', icon: Send, blocked: !isEnabled('cryptoWithdrawalsEnabled') },
    { key: 'receive', label: 'Receive', icon: Download, blocked: !isEnabled('cryptoDepositsEnabled') },
    { key: 'convert', label: 'Convert', icon: ArrowLeftRight, blocked: !isEnabled('tradingEnabled') },
  ];

  return (
    <Animated.View style={[styles.container, { backgroundColor: colors.background, opacity: fadeAnim }]}>
      <Stack.Screen options={screenOptions} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.coinHeader}>
          <Image source={{ uri: coin.logo }} style={styles.coinLogo} contentFit="contain" />
          <View style={styles.coinTitleWrap}>
            <Text style={[styles.coinSymbol, { color: colors.text }]}>{coin.symbol} ({coin.symbol}) Price</Text>
          </View>
        </View>

        <View style={styles.priceSection}>
          <Text style={[styles.priceMain, { color: colors.text }]}>
            {formatAmount(coin.price)}
          </Text>
          <Text style={[styles.priceChange, { color: coin.change24h >= 0 ? colors.success : colors.danger }]}>
            {coin.change24h >= 0 ? '+' : ''}{formatAmount(Math.abs(priceChange))} ({coin.change24h >= 0 ? '+' : ''}{coin.change24h.toFixed(2)}%) 24h
          </Text>
        </View>

        <View style={styles.chartSection}>
          <ChartView data={chartData} color={chartColor} height={CHART_HEIGHT} />
        </View>

        <View style={styles.timeFrameRow}>
          {timeFrames.map(tf => (
            <TouchableOpacity
              key={tf}
              onPress={() => {
                setTimeFrame(tf);
                void Haptics.selectionAsync();
              }}
              style={[
                styles.timeFrameBtn,
                tf === timeFrame && { backgroundColor: colors.primary, borderColor: colors.primary },
                tf !== timeFrame && { borderColor: colors.border },
              ]}
            >
              <Text style={[
                styles.timeFrameText,
                { color: tf === timeFrame ? '#FFF' : colors.textSecondary },
              ]}>
                {tf}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <FeatureRestrictionNotice feature="tradingEnabled" style={{ marginHorizontal: 20 }} />

        {/* <View style={styles.actionsRow}>
          {actions.map(a => (
            <TouchableOpacity
              key={a.key}
              style={[styles.actionItem, a.blocked ? { opacity: 0.4 } : undefined]}
              onPress={() => {
                if (a.blocked) {
                  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                  return;
                }
                handleAction(a.key);
              }}
              activeOpacity={a.blocked ? 1 : 0.7}
            >
              <View style={[styles.actionCircle, { backgroundColor: a.blocked ? colors.border : colors.primary }]}>
                <a.icon size={22} color="#FFFFFF" />
              </View>
              <Text style={[styles.actionLabel, { color: colors.text }]}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View> */}

        <View style={[styles.warningBanner, { backgroundColor: colors.warning + '15', borderColor: colors.warning + '30' }]}>
          <Info size={18} color={colors.info} />
          <Text style={[styles.warningText, { color: colors.textSecondary }]}>
            Cryptocurrency prices are highly volatile. Invest only what you can afford to lose.
          </Text>
        </View>

        <View style={styles.aboutSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>About {coin.symbol}</Text>
          <Text style={[styles.aboutText, { color: colors.textSecondary }]} numberOfLines={showFullDescription ? undefined : 3}>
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
            <Text style={[styles.statValue, { color: colors.text }]}>{formatMarketCap(coin.marketCap)}</Text>
          </View>

          <View style={[styles.statRow, { borderBottomColor: colors.border }]}>
            <View style={styles.statLeft}>
              <Clock size={16} color={colors.primary} />
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>24h change</Text>
            </View>
            <Text style={[styles.statValue, { color: coin.change24h >= 0 ? colors.success : colors.danger }]}>
              {coin.change24h >= 0 ? '+' : ''}{coin.change24h.toFixed(2)}%
            </Text>
          </View>

          <View style={[styles.statRow, { borderBottomColor: colors.border }]}>
            <View style={styles.statLeft}>
              <Globe size={16} color={colors.primary} />
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>24h Volume</Text>
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>{formatVolume(coin.volume24h)}</Text>
          </View>

          <View style={[styles.statRow, { borderBottomColor: colors.border }]}>
            <View style={styles.statLeft}>
              <Globe size={16} color={colors.primary} />
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Popularity</Text>
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>#{coin.rank}</Text>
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
  chartSection: { paddingHorizontal: 20, paddingVertical: 12 },
  timeFrameRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, paddingHorizontal: 20, marginBottom: 24 },
  timeFrameBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  timeFrameText: { fontSize: 13, fontWeight: '600' as const },
  actionsRow: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 20, marginBottom: 24 },
  actionItem: { alignItems: 'center', gap: 8 },
  actionCircle: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center' },
  actionLabel: { fontSize: 12, fontWeight: '600' as const },
  warningBanner: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 20, padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 24 },
  warningText: { flex: 1, fontSize: 13, lineHeight: 18 },
  aboutSection: { paddingHorizontal: 20, marginBottom: 24 },
  sectionTitle: { fontSize: 18, fontWeight: '700' as const, marginBottom: 10 },
  aboutText: { fontSize: 14, lineHeight: 22 },
  seeMore: { fontSize: 14, fontWeight: '600' as const, marginTop: 6 },
  statsCard: { marginHorizontal: 20, borderRadius: 16, borderWidth: 1, padding: 20 },
  statsTitle: { fontSize: 18, fontWeight: '700' as const, marginBottom: 16 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 0.5 },
  statLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statLabel: { fontSize: 14 },
  statValue: { fontSize: 15, fontWeight: '700' as const },
});
