import React, { useRef, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Stack } from 'expo-router';
import {
  Repeat, TrendingUp, ArrowUpRight, Download, Send, Banknote,
  CreditCard, FileText, BarChart3, ChevronRight, Zap,
} from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';

const PRODUCTS = [
  {
    icon: Repeat, color: '#0ECB81', title: 'Buy Crypto', route: '/crypto/buy',
    desc: 'Purchase over 100 cryptocurrencies instantly using your local currency. Competitive rates, fast execution, and transparent fees. Supported payment methods include bank transfer, mobile money, and TCX wallet balance.',
    features: ['100+ cryptocurrencies', 'Local currency support', 'Instant execution', 'Transparent fees (from 0.5%)'],
  },
  {
    icon: TrendingUp, color: '#E5484D', title: 'Sell Crypto', route: '/crypto/sell',
    desc: 'Convert your crypto back to fiat in seconds. Receive funds directly to your TCX wallet, bank account, or mobile money. No hidden fees — what you see is what you get.',
    features: ['Instant fiat settlement', 'Multiple payout options', 'Real-time rate lock', 'Zero hidden fees'],
  },
  {
    icon: ArrowUpRight, color: '#A855F7', title: 'Convert Crypto', route: '/crypto/convert',
    desc: 'Swap between crypto pairs instantly — BTC to ETH, USDT to BNB, and more. No order books, no complexity. Just simple, instant conversion at competitive rates.',
    features: ['50+ trading pairs', 'No order books', 'Instant swap', 'Best rate guaranteed'],
  },
  {
    icon: Download, color: '#1E90FF', title: 'Crypto Deposits', route: '/crypto/receive',
    desc: 'Deposit crypto to your TENCOINX wallet using your unique address. We support multiple networks including Bitcoin, Ethereum (ERC20), BSC (BEP20), Tron (TRC20), and Solana.',
    features: ['Multi-network support', 'Unique wallet addresses', 'Auto-detection', 'Real-time confirmations'],
  },
  {
    icon: Send, color: '#00D4AA', title: 'Crypto Withdrawals', route: '/crypto/send',
    desc: 'Send crypto to any external wallet worldwide. Fast processing, low network fees, and real-time status tracking. Withdraw to any compatible address on supported networks.',
    features: ['Global transfers', 'Low network fees', 'Real-time tracking', 'PIN-protected'],
  },
  {
    icon: Banknote, color: '#FCD535', title: 'Fiat Deposits', route: '/pay/deposit-fiat',
    desc: 'Fund your TCX wallet with your local currency via bank transfer or mobile money. Deposits are processed quickly and securely, with minimal fees.',
    features: ['Bank transfer support', 'Mobile money', 'Quick processing', 'Minimal fees (from 1%)'],
  },
  {
    icon: Banknote, color: '#FF6B6B', title: 'Fiat Withdrawals', route: '/pay/withdraw-fiat',
    desc: 'Withdraw your fiat balance to your bank account or mobile money wallet. Fast, reliable, and available across all supported countries and currencies.',
    features: ['Direct to bank', 'Mobile money payout', 'Same-day processing', 'Multi-currency'],
  },
  {
    icon: CreditCard, color: '#F7931A', title: 'Crypto Card', route: '/cards',
    desc: 'Spend your crypto anywhere with TENCOINX virtual debit cards. Load your card with crypto or fiat, and use it for online payments, subscriptions, and more. Physical cards coming soon.',
    features: ['Virtual Visa/Mastercard', 'Instant card creation', 'Spend crypto anywhere', 'Real-time notifications'],
  },
  {
    icon: FileText, color: '#8B929A', title: 'Transaction Receipts', route: '/transaction/transactions',
    desc: 'Every transaction on TENCOINX generates a detailed receipt with all relevant information — amounts, fees, rates, timestamps, and transaction IDs. Download or share receipts anytime.',
    features: ['Detailed receipts', 'PDF download', 'Share via email/chat', 'Full audit trail'],
  },
  {
    icon: BarChart3, color: '#1E90FF', title: 'Real-Time Market Rates', route: '/markets',
    desc: 'Access live market data for 100+ cryptocurrencies. Track prices, 24h changes, market cap, volume, and price charts — all updated in real-time.',
    features: ['Live price feeds', '24h change tracking', 'Market cap & volume', 'Price alerts'],
  },
];

const SECTION_MAP: Record<string, string> = {
  'buy-crypto': 'Buy Crypto',
  'sell-crypto': 'Sell Crypto',
  'convert-crypto': 'Convert Crypto',
  'crypto-deposits': 'Crypto Deposits',
  'crypto-withdrawals': 'Crypto Withdrawals',
  'fiat-deposits': 'Fiat Deposits',
  'fiat-withdrawals': 'Fiat Withdrawals',
  'crypto-card': 'Crypto Card',
  'transaction-receipts': 'Transaction Receipts',
  'real-time-rates': 'Real-Time Market Rates',
};

export default function ProductsServicesScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { section } = useLocalSearchParams<{ section?: string }>();
  const scrollRef = useRef<ScrollView>(null);
  const sectionPositions = useRef<Record<string, number>>({});

  const onSectionLayout = useCallback((key: string, y: number) => {
    sectionPositions.current[key] = y;
  }, []);

  useEffect(() => {
    if (section) {
      const title = SECTION_MAP[section];
      if (title) {
        const timer = setTimeout(() => {
          const y = sectionPositions.current[title];
          if (y !== undefined) {
            scrollRef.current?.scrollTo({ y: y - 20, animated: true });
          }
        }, 500);
        return () => clearTimeout(timer);
      }
    }
  }, [section]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: 'Products & Services', headerStyle: { backgroundColor: colors.background }, headerTintColor: colors.text }} />
      <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <LinearGradient colors={['#0ECB8115', 'transparent']} style={styles.hero}>
          <Text style={[styles.heroTitle, { color: colors.text }]}>Products & Services</Text>
          <Text style={[styles.heroSub, { color: colors.textSecondary }]}>
            Everything you need to manage your crypto and fiat — all in one powerful platform.
          </Text>
        </LinearGradient>

        {PRODUCTS.map(product => {
          const Icon = product.icon;
          return (
            <TouchableOpacity
              key={product.title}
              onLayout={(e) => onSectionLayout(product.title, e.nativeEvent.layout.y)}
              style={[styles.productCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              activeOpacity={0.7}
              onPress={() => {
                if (product.route === '/cards' || product.route === '/markets') {
                  return;
                }
                router.push(product.route as never);
              }}
            >
              <View style={styles.productHeader}>
                <View style={[styles.productIconWrap, { backgroundColor: product.color + '18' }]}>
                  <Icon size={24} color={product.color} />
                </View>
                <View style={styles.productHeaderInfo}>
                  <Text style={[styles.productTitle, { color: colors.text }]}>{product.title}</Text>
                </View>
                <ChevronRight size={18} color={colors.textMuted} />
              </View>
              <Text style={[styles.productDesc, { color: colors.textSecondary }]}>{product.desc}</Text>
              <View style={styles.productFeatures}>
                {product.features.map(f => (
                  <View key={f} style={styles.productFeatureRow}>
                    <Zap size={12} color={product.color} />
                    <Text style={[styles.productFeatureText, { color: colors.text }]}>{f}</Text>
                  </View>
                ))}
              </View>
            </TouchableOpacity>
          );
        })}

        <View style={{ height: 40 }} />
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
  productCard: { marginHorizontal: 20, padding: 20, borderRadius: 18, borderWidth: 1, marginBottom: 12 },
  productHeader: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 12 },
  productIconWrap: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  productHeaderInfo: { flex: 1 },
  productTitle: { fontSize: 17, fontWeight: '800' as const },
  productDesc: { fontSize: 13, lineHeight: 20, marginBottom: 14 },
  productFeatures: { gap: 8 },
  productFeatureRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  productFeatureText: { fontSize: 13, fontWeight: '600' as const },
});
