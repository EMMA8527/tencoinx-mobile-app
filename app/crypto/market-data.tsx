import React, { useRef, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import {
  Activity, TrendingUp, Layers, CircleDollarSign, Server,
  CheckCircle, Wifi, Globe, BarChart3, Zap,
} from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';

const LIVE_PRICES = [
  { symbol: 'BTC', name: 'Bitcoin', price: '$67,240.50', change: '+2.4%', up: true, mcap: '$1.32T' },
  { symbol: 'ETH', name: 'Ethereum', price: '$3,520.18', change: '-1.2%', up: false, mcap: '$423B' },
  { symbol: 'USDT', name: 'Tether', price: '$1.00', change: '+0.0%', up: true, mcap: '$110B' },
  { symbol: 'BNB', name: 'BNB', price: '$612.30', change: '+3.1%', up: true, mcap: '$94B' },
  { symbol: 'SOL', name: 'Solana', price: '$178.45', change: '+5.8%', up: true, mcap: '$78B' },
  { symbol: 'XRP', name: 'XRP', price: '$0.62', change: '-0.5%', up: false, mcap: '$34B' },
  { symbol: 'ADA', name: 'Cardano', price: '$0.48', change: '+1.7%', up: true, mcap: '$17B' },
  { symbol: 'DOGE', name: 'Dogecoin', price: '$0.14', change: '+4.2%', up: true, mcap: '$20B' },
  { symbol: 'AVAX', name: 'Avalanche', price: '$38.90', change: '+2.8%', up: true, mcap: '$14B' },
  { symbol: 'DOT', name: 'Polkadot', price: '$7.25', change: '-0.8%', up: false, mcap: '$10B' },
];

const SUPPORTED_NETWORKS = [
  { name: 'Bitcoin (BTC)', status: 'Operational', latency: '< 10 min' },
  { name: 'Ethereum (ERC20)', status: 'Operational', latency: '< 5 min' },
  { name: 'BNB Smart Chain (BEP20)', status: 'Operational', latency: '< 1 min' },
  { name: 'Tron (TRC20)', status: 'Operational', latency: '< 1 min' },
  { name: 'Solana (SPL)', status: 'Operational', latency: '< 30 sec' },
  { name: 'Polygon (MATIC)', status: 'Operational', latency: '< 30 sec' },
];

const MARKET_TRENDS = [
  { category: 'Top Gainers (24h)', items: ['SOL +5.8%', 'DOGE +4.2%', 'BNB +3.1%', 'AVAX +2.8%'] },
  { category: 'Top Losers (24h)', items: ['ETH -1.2%', 'DOT -0.8%', 'XRP -0.5%', 'LINK -0.3%'] },
  { category: 'Most Traded', items: ['BTC', 'ETH', 'USDT', 'BNB'] },
  { category: 'Trending', items: ['SOL', 'DOGE', 'AVAX', 'PEPE'] },
];

export default function MarketDataScreen() {
  const { colors } = useTheme();
  const { section } = useLocalSearchParams<{ section?: string }>();
  const scrollRef = useRef<ScrollView>(null);
  const sectionPositions = useRef<Record<string, number>>({});

  const onSectionLayout = useCallback((key: string, y: number) => {
    sectionPositions.current[key] = y;
  }, []);

  useEffect(() => {
    if (section) {
      const timer = setTimeout(() => {
        const y = sectionPositions.current[section];
        if (y !== undefined) {
          scrollRef.current?.scrollTo({ y: y - 20, animated: true });
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [section]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: 'Market & Data', headerStyle: { backgroundColor: colors.background }, headerTintColor: colors.text }} />
      <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <LinearGradient colors={['#1E90FF15', 'transparent']} style={styles.hero}>
          <Text style={[styles.heroTitle, { color: colors.text }]}>Market & Data</Text>
          <Text style={[styles.heroSub, { color: colors.textSecondary }]}>
            Real-time prices, market trends, asset listings, and network status — all in one place.
          </Text>
        </LinearGradient>

        {/* LIVE PRICES */}
        <View style={styles.section} onLayout={(e) => onSectionLayout('live-prices', e.nativeEvent.layout.y)}>
          <View style={[styles.badge, { backgroundColor: '#0ECB8118' }]}>
            <Activity size={14} color="#0ECB81" />
            <Text style={[styles.badgeText, { color: '#0ECB81' }]}>LIVE PRICES</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Crypto Prices</Text>
          <View style={[styles.priceHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.priceHeaderText, { color: colors.textMuted, flex: 2 }]}>Asset</Text>
            <Text style={[styles.priceHeaderText, { color: colors.textMuted, flex: 2, textAlign: 'right' as const }]}>Price</Text>
            <Text style={[styles.priceHeaderText, { color: colors.textMuted, flex: 1, textAlign: 'right' as const }]}>24h</Text>
            <Text style={[styles.priceHeaderText, { color: colors.textMuted, flex: 1.5, textAlign: 'right' as const }]}>MCap</Text>
          </View>
          {LIVE_PRICES.map(coin => (
            <View key={coin.symbol} style={[styles.priceRow, { borderBottomColor: colors.border }]}>
              <View style={{ flex: 2 }}>
                <Text style={[styles.priceSymbol, { color: colors.text }]}>{coin.symbol}</Text>
                <Text style={[styles.priceName, { color: colors.textMuted }]}>{coin.name}</Text>
              </View>
              <Text style={[styles.priceValue, { color: colors.text, flex: 2, textAlign: 'right' as const }]}>{coin.price}</Text>
              <Text style={[styles.priceChange, { color: coin.up ? '#0ECB81' : '#E5484D', flex: 1, textAlign: 'right' as const }]}>{coin.change}</Text>
              <Text style={[styles.priceMcap, { color: colors.textSecondary, flex: 1.5, textAlign: 'right' as const }]}>{coin.mcap}</Text>
            </View>
          ))}
          <View style={[styles.liveNote, { backgroundColor: '#0ECB8108', borderColor: '#0ECB8120' }]}>
            <View style={styles.liveNoteDot} />
            <Text style={[styles.liveNoteText, { color: colors.textSecondary }]}>Prices updated in real-time. Data for display purposes.</Text>
          </View>
        </View>

        {/* MARKET TRENDS */}
        <View style={styles.section} onLayout={(e) => onSectionLayout('market-trends', e.nativeEvent.layout.y)}>
          <View style={[styles.badge, { backgroundColor: '#F7931A18' }]}>
            <TrendingUp size={14} color="#F7931A" />
            <Text style={[styles.badgeText, { color: '#F7931A' }]}>MARKET TRENDS</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Today's Trends</Text>
          <View style={styles.trendsGrid}>
            {MARKET_TRENDS.map(trend => (
              <View key={trend.category} style={[styles.trendCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.trendCategory, { color: '#F7931A' }]}>{trend.category}</Text>
                {trend.items.map(item => (
                  <Text key={item} style={[styles.trendItem, { color: colors.text }]}>{item}</Text>
                ))}
              </View>
            ))}
          </View>
        </View>

        {/* ASSET LISTINGS */}
        <View style={styles.section} onLayout={(e) => onSectionLayout('asset-listings', e.nativeEvent.layout.y)}>
          <View style={[styles.badge, { backgroundColor: '#A855F718' }]}>
            <Layers size={14} color="#A855F7" />
            <Text style={[styles.badgeText, { color: '#A855F7' }]}>ASSET LISTINGS</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Listed Assets</Text>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            TENCOINX supports 100+ cryptocurrencies across multiple blockchain networks. New assets are added regularly based on market demand, security audits, and community feedback.
          </Text>
          <View style={[styles.assetInfo, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {[
              { label: 'Total Assets', value: '100+' },
              { label: 'Networks', value: '6' },
              { label: 'Trading Pairs', value: '50+' },
              { label: 'Stablecoins', value: '5' },
            ].map((a, i) => (
              <View key={a.label} style={[styles.assetInfoItem, i < 3 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
                <Text style={[styles.assetInfoLabel, { color: colors.textSecondary }]}>{a.label}</Text>
                <Text style={[styles.assetInfoValue, { color: '#F7931A' }]}>{a.value}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* SUPPORTED CRYPTOS */}
        <View style={styles.section} onLayout={(e) => onSectionLayout('supported-cryptos', e.nativeEvent.layout.y)}>
          <View style={[styles.badge, { backgroundColor: '#FCD53518' }]}>
            <CircleDollarSign size={14} color="#FCD535" />
            <Text style={[styles.badgeText, { color: '#FCD535' }]}>SUPPORTED CRYPTOS</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Top Supported Coins</Text>
          <View style={styles.coinsGrid}>
            {['Bitcoin (BTC)', 'Ethereum (ETH)', 'Tether (USDT)', 'BNB (BNB)', 'Solana (SOL)', 'XRP (XRP)', 'Cardano (ADA)', 'Dogecoin (DOGE)', 'Avalanche (AVAX)', 'Polkadot (DOT)', 'Chainlink (LINK)', 'Polygon (MATIC)', 'Litecoin (LTC)', 'Shiba Inu (SHIB)', 'TRON (TRX)', 'Uniswap (UNI)'].map(coin => (
              <View key={coin} style={[styles.coinChip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <CheckCircle size={12} color="#0ECB81" />
                <Text style={[styles.coinChipText, { color: colors.text }]}>{coin}</Text>
              </View>
            ))}
          </View>
          <Text style={[styles.moreNote, { color: colors.textMuted }]}>...and 84+ more. Full list available in the app.</Text>
        </View>

        {/* NETWORK STATUS */}
        <View style={[styles.section, { marginBottom: 40 }]} onLayout={(e) => onSectionLayout('network-status', e.nativeEvent.layout.y)}>
          <View style={[styles.badge, { backgroundColor: '#00D4AA18' }]}>
            <Server size={14} color="#00D4AA" />
            <Text style={[styles.badgeText, { color: '#00D4AA' }]}>NETWORK STATUS</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Network Status</Text>
          <View style={[styles.statusOverview, { backgroundColor: '#0ECB8110', borderColor: '#0ECB8125' }]}>
            <Wifi size={18} color="#0ECB81" />
            <Text style={[styles.statusOverviewText, { color: '#0ECB81' }]}>All systems operational</Text>
          </View>
          {SUPPORTED_NETWORKS.map(net => (
            <View key={net.name} style={[styles.networkRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.networkInfo}>
                <Text style={[styles.networkName, { color: colors.text }]}>{net.name}</Text>
                <Text style={[styles.networkLatency, { color: colors.textMuted }]}>Avg. confirmation: {net.latency}</Text>
              </View>
              <View style={[styles.networkStatus, { backgroundColor: '#0ECB8118' }]}>
                <View style={styles.networkStatusDot} />
                <Text style={styles.networkStatusText}>{net.status}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 40 },
  hero: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 32 },
  heroTitle: { fontSize: 28, fontWeight: '900' as const, marginBottom: 10 },
  heroSub: { fontSize: 15, lineHeight: 22, maxWidth: 340 },
  section: { paddingHorizontal: 20, marginTop: 32 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, alignSelf: 'flex-start', marginBottom: 12 },
  badgeText: { fontSize: 11, fontWeight: '800' as const, letterSpacing: 1 },
  sectionTitle: { fontSize: 24, fontWeight: '900' as const, marginBottom: 12 },
  sectionDesc: { fontSize: 14, lineHeight: 22, marginBottom: 16 },
  priceHeader: { flexDirection: 'row', paddingVertical: 10, borderBottomWidth: 1 },
  priceHeaderText: { fontSize: 11, fontWeight: '700' as const, textTransform: 'uppercase' as const },
  priceRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1 },
  priceSymbol: { fontSize: 14, fontWeight: '800' as const },
  priceName: { fontSize: 11, marginTop: 2 },
  priceValue: { fontSize: 14, fontWeight: '700' as const },
  priceChange: { fontSize: 13, fontWeight: '700' as const },
  priceMcap: { fontSize: 12, fontWeight: '500' as const },
  liveNote: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 10, borderWidth: 1, marginTop: 12 },
  liveNoteDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#0ECB81' },
  liveNoteText: { fontSize: 12, flex: 1 },
  trendsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  trendCard: { width: '47%' as never, padding: 16, borderRadius: 14, borderWidth: 1 },
  trendCategory: { fontSize: 11, fontWeight: '800' as const, marginBottom: 10, letterSpacing: 0.5 },
  trendItem: { fontSize: 14, fontWeight: '600' as const, marginBottom: 6 },
  assetInfo: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  assetInfoItem: { flexDirection: 'row', justifyContent: 'space-between', padding: 16 },
  assetInfoLabel: { fontSize: 14 },
  assetInfoValue: { fontSize: 16, fontWeight: '800' as const },
  coinsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  coinChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  coinChipText: { fontSize: 12, fontWeight: '600' as const },
  moreNote: { fontSize: 12, marginTop: 12, fontStyle: 'italic' as const },
  statusOverview: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 16 },
  statusOverviewText: { fontSize: 14, fontWeight: '700' as const },
  networkRow: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 14, borderWidth: 1, marginBottom: 8 },
  networkInfo: { flex: 1 },
  networkName: { fontSize: 14, fontWeight: '700' as const, marginBottom: 4 },
  networkLatency: { fontSize: 12 },
  networkStatus: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  networkStatusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#0ECB81' },
  networkStatusText: { fontSize: 11, fontWeight: '700' as const, color: '#0ECB81' },
});
