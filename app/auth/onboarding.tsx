import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  FlatList,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import {
  ArrowRight,
  Shield,
  Globe,
  Zap,
  CreditCard,
  TrendingUp,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/contexts/ThemeContext';

const { width } = Dimensions.get('window');

interface OnboardingSlide {
  id: string;
  icon: any;
  iconColor: string;
  iconBg: string;
  title: string;
  subtitle: string;
  features: string[];
}

const slides: OnboardingSlide[] = [
  {
    id: '1',
    icon: Globe,
    iconColor: '#F7931A',
    iconBg: '#F7931A20',
    title: 'Welcome to\nTENCOINX',
    subtitle: 'Africa\'s All-in-One Crypto & Fiat Platform',
    features: [
      'Buy & sell 100+ cryptocurrencies',
      'Available in all African countries',
      'USDT as universal base rate',
    ],
  },
  {
    id: '2',
    icon: Zap,
    iconColor: '#0ECB81',
    iconBg: '#0ECB8120',
    title: 'Instant\nTransactions',
    subtitle: 'Send, receive, and convert crypto in seconds',
    features: [
      'Zero-fee internal transfers',
      'Send crypto via username',
      'Convert between 100+ coins instantly',
    ],
  },
  {
    id: '3',
    icon: CreditCard,
    iconColor: '#1E90FF',
    iconBg: '#1E90FF20',
    title: 'Fiat Wallet\n& Virtual Cards',
    subtitle: 'Manage your money with ease',
    features: [
      'Deposit via bank or mobile money',
      'Virtual debit cards for payments',
      'Withdraw to bank or MoMo',
    ],
  },
  {
    id: '4',
    icon: TrendingUp,
    iconColor: '#FCD535',
    iconBg: '#FCD53520',
    title: 'Live Markets\n& Savings',
    subtitle: 'Track markets and earn on your holdings',
    features: [
      'Real-time market data & charts',
      'Earn up to 12.5% APY on savings',
      'Price alerts & notifications',
    ],
  },
  {
    id: '5',
    icon: Shield,
    iconColor: '#F7931A',
    iconBg: '#F7931A20',
    title: 'Secure &\nCompliant',
    subtitle: 'Your security is our top priority',
    features: [
      'Biometric & 2FA authentication',
      'KYC powered by Dojah API',
      'Encrypted data & fund protection',
    ],
  },
];

export default function OnboardingScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const scrollX = useRef(new Animated.Value(0)).current;

  const handleNext = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (currentIndex < slides.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
      setCurrentIndex(currentIndex + 1);
    } else {
      router.replace('/auth/signup' as any);
    }
  }, [currentIndex, router]);

  const handleSkip = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.replace('/auth/login' as any);
  }, [router]);

  const handleGetStarted = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.replace('/auth/signup' as any);
  }, [router]);

  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      setCurrentIndex(viewableItems[0].index ?? 0);
    }
  }).current;

  const renderSlide = useCallback(({ item }: { item: OnboardingSlide }) => {
    const IconComp = item.icon;
    return (
      <View style={[styles.slide, { width }]}>
        <View style={styles.slideContent}>
          <View style={[styles.iconContainer, { backgroundColor: item.iconBg }]}>
            <IconComp size={48} color={item.iconColor} />
          </View>

          <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{item.subtitle}</Text>

          <View style={styles.featuresContainer}>
            {item.features.map((feature, idx) => (
              <View key={idx} style={[styles.featureRow, { backgroundColor: colors.surface }]}>
                <View style={[styles.featureDot, { backgroundColor: item.iconColor }]} />
                <Text style={[styles.featureText, { color: colors.text }]}>{feature}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    );
  }, [colors]);

  const isLastSlide = currentIndex === slides.length - 1;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Image
          source={require('@/assets/images/logo.png')}
          style={styles.logoBadge}
          contentFit="contain"
        />
        <TouchableOpacity onPress={handleSkip} style={styles.skipBtn}>
          <Text style={[styles.skipText, { color: colors.textSecondary }]}>
            {isLastSlide ? 'Login' : 'Skip'}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={flatListRef}
        data={slides}
        renderItem={renderSlide}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false }
        )}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ viewAreaCoveragePercentThreshold: 50 }}
      />

      <View style={styles.footer}>
        <View style={styles.pagination}>
          {slides.map((_, idx) => {
            const inputRange = [(idx - 1) * width, idx * width, (idx + 1) * width];
            const dotWidth = scrollX.interpolate({
              inputRange,
              outputRange: [8, 28, 8],
              extrapolate: 'clamp',
            });
            const dotOpacity = scrollX.interpolate({
              inputRange,
              outputRange: [0.3, 1, 0.3],
              extrapolate: 'clamp',
            });
            return (
              <Animated.View
                key={idx}
                style={[
                  styles.dot,
                  {
                    width: dotWidth,
                    opacity: dotOpacity,
                    backgroundColor: colors.primary,
                  },
                ]}
              />
            );
          })}
        </View>

        {isLastSlide ? (
          <View style={styles.lastSlideButtons}>
            <TouchableOpacity
              style={[styles.getStartedBtn, { backgroundColor: colors.primary }]}
              onPress={handleGetStarted}
              activeOpacity={0.8}
            >
              <Text style={styles.getStartedText}>Create Account</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.loginBtn, { borderColor: colors.border }]}
              onPress={handleSkip}
              activeOpacity={0.8}
            >
              <Text style={[styles.loginText, { color: colors.text }]}>I already have an account</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.nextBtn, { backgroundColor: colors.primary }]}
            onPress={handleNext}
            activeOpacity={0.8}
          >
            <Text style={styles.nextText}>Next</Text>
            <ArrowRight size={20} color="#FFF" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 60 : 48,
    paddingBottom: 8,
  },
  logoBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: { color: '#FFF', fontSize: 18, fontWeight: '900' as const, letterSpacing: 1 },
  skipBtn: { paddingHorizontal: 16, paddingVertical: 8 },
  skipText: { fontSize: 15, fontWeight: '600' as const },
  slide: { flex: 1, justifyContent: 'center' },
  slideContent: { paddingHorizontal: 32, alignItems: 'flex-start' },
  iconContainer: {
    width: 88,
    height: 88,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 28,
  },
  title: { fontSize: 34, fontWeight: '900' as const, lineHeight: 42, marginBottom: 12 },
  subtitle: { fontSize: 16, lineHeight: 24, marginBottom: 32 },
  featuresContainer: { gap: 10, width: '100%' },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 14,
  },
  featureDot: { width: 8, height: 8, borderRadius: 4 },
  featureText: { fontSize: 15, fontWeight: '500' as const, flex: 1 },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === 'ios' ? 48 : 32,
    gap: 24,
  },
  pagination: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { height: 6, borderRadius: 3 },
  nextBtn: {
    flexDirection: 'row',
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  nextText: { color: '#FFF', fontSize: 17, fontWeight: '700' as const },
  lastSlideButtons: { gap: 12 },
  getStartedBtn: {
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  getStartedText: { color: '#FFF', fontSize: 17, fontWeight: '700' as const },
  loginBtn: {
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  loginText: { fontSize: 15, fontWeight: '600' as const },
});
