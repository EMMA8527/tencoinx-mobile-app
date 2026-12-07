import React, { useState, useCallback, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import {
  BookOpen, GraduationCap, BarChart3, Repeat, CircleDollarSign,
  Shield, ChevronDown, ChevronUp, Zap, TrendingUp, Lock,
  Wallet, AlertTriangle,
} from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';

interface LessonItem {
  title: string;
  content: string;
}

interface EducationSection {
  badge: string;
  badgeColor: string;
  icon: typeof BookOpen;
  title: string;
  intro: string;
  lessons: LessonItem[];
}

const SECTIONS: EducationSection[] = [
  {
    badge: 'CRYPTO BASICS', badgeColor: '#0ECB81', icon: BookOpen,
    title: 'Crypto Basics',
    intro: 'New to cryptocurrency? Start here. Learn the fundamental concepts that power the world of digital assets.',
    lessons: [
      { title: 'What is Cryptocurrency?', content: 'Cryptocurrency is a digital or virtual currency that uses cryptography for security. Unlike traditional currencies issued by governments (fiat money), cryptocurrencies operate on decentralized networks based on blockchain technology — a distributed ledger enforced by a network of computers (nodes).' },
      { title: 'What is Blockchain?', content: 'A blockchain is a continuously growing list of records (blocks) linked and secured using cryptography. Each block contains a hash of the previous block, a timestamp, and transaction data. This makes it nearly impossible to alter past transactions, ensuring transparency and trust.' },
      { title: 'What is Bitcoin?', content: 'Bitcoin (BTC) is the first and most well-known cryptocurrency, created in 2009 by the pseudonymous Satoshi Nakamoto. It operates on a peer-to-peer network, allowing users to send and receive payments without intermediaries. Bitcoin has a fixed supply of 21 million coins.' },
      { title: 'What are Altcoins?', content: 'Altcoins are any cryptocurrencies other than Bitcoin. Examples include Ethereum (ETH), BNB, Solana (SOL), and Cardano (ADA). Each altcoin may have different features, use cases, and underlying technology.' },
      { title: 'What is a Crypto Wallet?', content: 'A crypto wallet is a tool (software or hardware) that stores your private keys — the passwords that give you access to your cryptocurrencies. Wallets don\'t actually store your coins; they store the keys needed to access your coins on the blockchain.' },
      { title: 'What are Stablecoins?', content: 'Stablecoins are cryptocurrencies designed to maintain a stable value by being pegged to a reserve asset like the US Dollar. Examples include USDT (Tether), USDC, and BUSD. They\'re commonly used for trading, transfers, and as a store of value.' },
    ],
  },
  {
    badge: 'LEARN CRYPTO', badgeColor: '#1E90FF', icon: GraduationCap,
    title: 'Learn Crypto',
    intro: 'Dive deeper into the world of cryptocurrency with intermediate concepts and practical knowledge.',
    lessons: [
      { title: 'Understanding Market Cap', content: 'Market capitalization (market cap) is calculated by multiplying the current price of a cryptocurrency by its total circulating supply. It\'s used to rank cryptocurrencies and gauge their relative size. A higher market cap generally indicates a more established and stable asset.' },
      { title: 'DeFi Explained', content: 'Decentralized Finance (DeFi) refers to financial services built on blockchain technology that operate without traditional intermediaries like banks. DeFi applications include lending, borrowing, trading, and earning interest on crypto assets.' },
      { title: 'NFTs and Digital Ownership', content: 'Non-Fungible Tokens (NFTs) are unique digital assets stored on a blockchain that represent ownership of items like art, music, videos, or virtual real estate. Unlike cryptocurrencies, each NFT is unique and cannot be exchanged one-for-one with another NFT.' },
      { title: 'Smart Contracts', content: 'Smart contracts are self-executing programs stored on a blockchain that automatically enforce the terms of an agreement when predefined conditions are met. They eliminate the need for intermediaries and are the foundation of DeFi and many blockchain applications.' },
      { title: 'Proof of Work vs Proof of Stake', content: 'Proof of Work (PoW) requires miners to solve complex puzzles to validate transactions (used by Bitcoin). Proof of Stake (PoS) selects validators based on how many coins they hold and "stake" as collateral (used by Ethereum). PoS is generally more energy-efficient.' },
      { title: 'Token Standards (ERC20, BEP20, TRC20)', content: 'Token standards define how tokens are created and managed on different blockchains. ERC20 tokens run on Ethereum, BEP20 on BNB Smart Chain, and TRC20 on Tron. When sending tokens, always ensure you\'re using the correct network to avoid losing funds.' },
    ],
  },
  {
    badge: 'TRADING GUIDE', badgeColor: '#F7931A', icon: BarChart3,
    title: 'Trading Guide',
    intro: 'Learn the fundamentals of crypto trading, from basic concepts to practical strategies.',
    lessons: [
      { title: 'How to Buy Crypto on TENCOINX', content: 'To buy crypto: 1) Fund your TCX wallet with fiat (bank transfer or mobile money). 2) Navigate to the Buy screen. 3) Select the cryptocurrency you want to purchase. 4) Enter the amount in your local currency. 5) Review the rate and fees. 6) Confirm your purchase. Your crypto will be credited instantly.' },
      { title: 'How to Sell Crypto', content: 'To sell: 1) Go to the Sell screen. 2) Select the crypto you want to sell. 3) Enter the amount. 4) Review the rate and payout. 5) Confirm. Funds will be credited to your fiat wallet and can be withdrawn to your bank account.' },
      { title: 'Understanding Trading Pairs', content: 'A trading pair represents the exchange rate between two assets. For example, BTC/USDT means you\'re trading Bitcoin against USDT. The first asset is the "base" (what you\'re buying/selling) and the second is the "quote" (what you\'re paying with).' },
      { title: 'Reading Price Charts', content: 'Price charts show the historical price movement of an asset. Key elements include: candlesticks (showing open, high, low, close prices), volume bars, and time frames. Green candles indicate price increases, red candles indicate decreases.' },
      { title: 'Risk Management Basics', content: 'Never invest more than you can afford to lose. Diversify your portfolio across multiple assets. Set stop-loss levels to limit potential losses. Take profits at predetermined targets. Stay informed about market news and trends.' },
      { title: 'Common Trading Mistakes', content: 'Avoid these common mistakes: FOMO buying (fear of missing out), panic selling during dips, not doing your own research (DYOR), overtrading, ignoring fees, and investing based on social media hype without understanding the fundamentals.' },
    ],
  },
  {
    badge: 'HOW CONVERSIONS WORK', badgeColor: '#A855F7', icon: Repeat,
    title: 'How Conversions Work',
    intro: 'Understand how crypto-to-crypto and fiat-to-crypto conversions work on TENCOINX.',
    lessons: [
      { title: 'Crypto-to-Crypto Conversion', content: 'Crypto conversion (swap) allows you to exchange one cryptocurrency for another directly. For example, converting BTC to ETH. TENCOINX handles the exchange at the best available rate. No order books or complex trading interfaces needed.' },
      { title: 'Fiat-to-Crypto Conversion', content: 'When you buy crypto with your local currency, we convert your fiat into the selected cryptocurrency at the current market rate. The rate is locked at the time of your transaction to protect you from price fluctuations during processing.' },
      { title: 'How Rates Are Calculated', content: 'Our exchange rates are sourced from multiple liquidity providers and exchanges to ensure you get the most competitive rate. The displayed rate includes our spread (the difference between buy and sell prices) but no hidden fees.' },
      { title: 'Rate Lock & Slippage', content: 'When you initiate a conversion, the rate is locked for a brief period (usually 30-60 seconds) to give you time to review and confirm. If the market moves significantly before you confirm, you may be asked to accept the new rate.' },
      { title: 'Multi-Network Conversions', content: 'When converting between tokens on different networks (e.g., ERC20 to BEP20), TENCOINX handles the cross-chain conversion automatically. You don\'t need to worry about bridge protocols or network compatibility.' },
    ],
  },
  {
    badge: 'UNDERSTANDING FEES', badgeColor: '#FCD535', icon: CircleDollarSign,
    title: 'Understanding Fees',
    intro: 'Transparency is key. Here\'s a complete breakdown of all fees on TENCOINX.',
    lessons: [
      { title: 'Trading Fees', content: 'Trading fees on TENCOINX start at 0.5% per transaction. This fee is applied when you buy, sell, or convert cryptocurrencies. The fee is included in the displayed rate, so the price you see is the price you pay. No hidden charges.' },
      { title: 'Deposit Fees', content: 'Crypto deposits to your TENCOINX wallet are completely free. You only pay the blockchain network fee charged by the sending network. Fiat deposits via bank transfer may have a small processing fee (typically 1-1.5%) depending on your country and payment method.' },
      { title: 'Withdrawal Fees', content: 'Crypto withdrawal fees cover the blockchain network fee (gas fee) required to process the transaction. These vary by network — Bitcoin and Ethereum are higher, while BNB Chain, Tron, and Solana are significantly cheaper. Fiat withdrawal fees vary by method.' },
      { title: 'Card Fees', content: 'Virtual card creation: Free for your first card. Card loading: 1% fee. Card transactions: No additional fee — spend at the loaded rate. Monthly maintenance: Free for active users.' },
      { title: 'Fee Discounts', content: 'New users enjoy 0% trading fees for the first 30 days. High-volume traders may qualify for reduced fees. Referral program members can earn fee rebates. Check the Fee Schedule page in the app for the most current fee structure.' },
    ],
  },
  {
    badge: 'SECURITY PRACTICES', badgeColor: '#E5484D', icon: Shield,
    title: 'Security Best Practices',
    intro: 'Protect yourself and your assets with these essential security practices.',
    lessons: [
      { title: 'Secure Your Account', content: 'Use a strong, unique password with at least 12 characters including uppercase, lowercase, numbers, and symbols. Enable biometric authentication. Set up a 6-digit transaction PIN. Never reuse passwords from other services.' },
      { title: 'Beware of Phishing', content: 'Phishing attacks try to trick you into revealing your credentials. Never click suspicious links. TENCOINX will never ask for your password or PIN via email, SMS, or phone. Always access TENCOINX directly through the official app.' },
      { title: 'Protect Your Devices', content: 'Keep your phone\'s operating system updated. Only download apps from official stores. Use a screen lock. Avoid using public Wi-Fi for financial transactions. Consider using a VPN for additional privacy.' },
      { title: 'Verify Before Sending', content: 'Always double-check wallet addresses before sending crypto. Transactions on the blockchain are irreversible. Use the address copy function instead of typing addresses manually. Start with a small test transaction for new addresses.' },
      { title: 'Recognize Scams', content: 'Common scams include: fake investment opportunities promising guaranteed returns, impersonators pretending to be TENCOINX support, fake giveaways asking you to send crypto first, and unauthorized third-party apps. If it sounds too good to be true, it probably is.' },
      { title: 'What to Do If Compromised', content: 'If you suspect your account is compromised: 1) Change your password immediately. 2) Contact TENCOINX support. 3) Review recent transactions. 4) Check your email for unauthorized changes. 5) Report the incident to security@tencoinx.com.' },
    ],
  },
];

export default function EducationScreen() {
  const { colors } = useTheme();
  const { section } = useLocalSearchParams<{ section?: string }>();
  const scrollRef = useRef<ScrollView>(null);
  const sectionPositions = useRef<Record<string, number>>({});
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [expandedLessons, setExpandedLessons] = useState<Record<string, boolean>>({});

  const onSectionLayout = useCallback((key: string, y: number) => {
    sectionPositions.current[key] = y;
  }, []);

  useEffect(() => {
    if (section) {
      setExpandedSections(prev => ({ ...prev, [section]: true }));
      const timer = setTimeout(() => {
        const y = sectionPositions.current[section];
        if (y !== undefined) {
          scrollRef.current?.scrollTo({ y: y - 20, animated: true });
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [section]);

  const toggleSection = useCallback((title: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setExpandedSections(prev => ({ ...prev, [title]: !prev[title] }));
  }, []);

  const toggleLesson = useCallback((key: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setExpandedLessons(prev => ({ ...prev, [key]: !prev[key] }));
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: 'Education', headerStyle: { backgroundColor: colors.background }, headerTintColor: colors.text }} />
      <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <LinearGradient colors={['#FCD53515', 'transparent']} style={styles.hero}>
          <View style={[styles.heroIconWrap, { backgroundColor: '#FCD53518' }]}>
            <GraduationCap size={36} color="#FCD535" />
          </View>
          <Text style={[styles.heroTitle, { color: colors.text }]}>Education Center</Text>
          <Text style={[styles.heroSub, { color: colors.textSecondary }]}>
            Everything you need to know about crypto, trading, fees, and staying safe — all in one place.
          </Text>
        </LinearGradient>

        {SECTIONS.map(sec => {
          const SectionIcon = sec.icon;
          const isOpen = expandedSections[sec.title] ?? false;

          return (
            <View key={sec.title} style={styles.section} onLayout={(e) => onSectionLayout(sec.title, e.nativeEvent.layout.y)}>
              <TouchableOpacity
                style={[styles.sectionHeader, { backgroundColor: colors.surface, borderColor: isOpen ? sec.badgeColor + '40' : colors.border }]}
                onPress={() => toggleSection(sec.title)}
                activeOpacity={0.7}
              >
                <View style={[styles.sectionIconWrap, { backgroundColor: sec.badgeColor + '18' }]}>
                  <SectionIcon size={22} color={sec.badgeColor} />
                </View>
                <View style={styles.sectionHeaderInfo}>
                  <View style={[styles.sectionBadge, { backgroundColor: sec.badgeColor + '15' }]}>
                    <Text style={[styles.sectionBadgeText, { color: sec.badgeColor }]}>{sec.badge}</Text>
                  </View>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>{sec.title}</Text>
                  <Text style={[styles.sectionLessonCount, { color: colors.textMuted }]}>{sec.lessons.length} lessons</Text>
                </View>
                {isOpen ? <ChevronUp size={20} color={sec.badgeColor} /> : <ChevronDown size={20} color={colors.textMuted} />}
              </TouchableOpacity>

              {isOpen && (
                <View style={styles.lessonsWrap}>
                  <Text style={[styles.sectionIntro, { color: colors.textSecondary }]}>{sec.intro}</Text>
                  {sec.lessons.map((lesson, li) => {
                    const lessonKey = `${sec.title}-${li}`;
                    const lessonOpen = expandedLessons[lessonKey] ?? false;
                    return (
                      <TouchableOpacity
                        key={lessonKey}
                        style={[styles.lessonCard, { backgroundColor: colors.surface, borderColor: lessonOpen ? sec.badgeColor + '30' : colors.border }]}
                        onPress={() => toggleLesson(lessonKey)}
                        activeOpacity={0.7}
                      >
                        <View style={styles.lessonHeader}>
                          <View style={[styles.lessonNum, { backgroundColor: sec.badgeColor + '18' }]}>
                            <Text style={[styles.lessonNumText, { color: sec.badgeColor }]}>{String(li + 1).padStart(2, '0')}</Text>
                          </View>
                          <Text style={[styles.lessonTitle, { color: colors.text }]}>{lesson.title}</Text>
                          {lessonOpen ? <ChevronUp size={16} color={sec.badgeColor} /> : <ChevronDown size={16} color={colors.textMuted} />}
                        </View>
                        {lessonOpen && (
                          <View style={styles.lessonContent}>
                            <View style={[styles.lessonDivider, { backgroundColor: sec.badgeColor + '20' }]} />
                            <Text style={[styles.lessonText, { color: colors.textSecondary }]}>{lesson.content}</Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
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
  hero: { alignItems: 'center', paddingTop: 24, paddingBottom: 32, paddingHorizontal: 20 },
  heroIconWrap: { width: 72, height: 72, borderRadius: 24, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  heroTitle: { fontSize: 28, fontWeight: '900' as const, marginBottom: 10, textAlign: 'center' as const },
  heroSub: { fontSize: 15, lineHeight: 22, textAlign: 'center' as const, maxWidth: 340 },
  section: { paddingHorizontal: 20, marginTop: 12 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 18, borderWidth: 1, gap: 14 },
  sectionIconWrap: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  sectionHeaderInfo: { flex: 1 },
  sectionBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, alignSelf: 'flex-start', marginBottom: 4 },
  sectionBadgeText: { fontSize: 9, fontWeight: '800' as const, letterSpacing: 0.8 },
  sectionTitle: { fontSize: 17, fontWeight: '800' as const, marginBottom: 2 },
  sectionLessonCount: { fontSize: 12 },
  lessonsWrap: { marginTop: 10, gap: 8 },
  sectionIntro: { fontSize: 14, lineHeight: 22, marginBottom: 8, paddingHorizontal: 4 },
  lessonCard: { borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  lessonHeader: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  lessonNum: { width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  lessonNumText: { fontSize: 12, fontWeight: '800' as const },
  lessonTitle: { flex: 1, fontSize: 14, fontWeight: '600' as const, lineHeight: 20 },
  lessonContent: { paddingHorizontal: 14, paddingBottom: 14 },
  lessonDivider: { height: 1, marginBottom: 12 },
  lessonText: { fontSize: 14, lineHeight: 22, paddingLeft: 44 },
});
