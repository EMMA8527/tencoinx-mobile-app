import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Animated,
  TextInput,
  Dimensions,
  Modal,
  Pressable,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  CreditCard,
  DollarSign,
  Receipt,
  Shield,
  AlertTriangle,
  CheckSquare,
  Square,
  ChevronRight,
  ChevronLeft,
  ShoppingCart,
  Globe,
  Briefcase,
  Megaphone,
  Gamepad2,
  MoreHorizontal,
  Repeat,
  Wallet,
  ShieldCheck,
  ShieldAlert,
  X,
  Sparkles,
  Tag,
  Info,
  CircleDollarSign,
  Zap,
  Lock,
  Ban,
  Scale,
  TrendingUp,
  ArrowRightLeft,
  CircleAlert,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import CardsComingSoon from '@/components/CardsComingSoon';
import { CARDS_COMING_SOON } from '@/constants/cards';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const TOTAL_STEPS = 5;

const DEFAULT_CARD_CREATION_FEE_USD = 5;
const DEFAULT_FUNDING_FEE_PERCENT = 1.5;
const DEFAULT_TRANSACTION_FEE_PERCENT = 1.5;
const MIN_FUNDING_USD = 5;

interface UsagePurpose {
  id: string;
  label: string;
  icon: React.ReactNode;
  color: string;
}

interface SupportedPlatform {
  id: string;
  name: string;
  color: string;
  initial: string;
}

export default function CardCreationRoute() {
  return CARDS_COMING_SOON ? <CardsComingSoon showBack /> : <CardCreationScreen />;
}

function CardCreationScreen() {
  const { colors, currency, formatAmount, formatLocal } = useTheme();
  const { isVerified, acceptCardTerms } = useAuth();
  const { isEnabled, ensureAccess } = useFeatureAccess();
  const cardsBlocked = !isEnabled('cardsEnabled');
  const router = useRouter();

  const CARD_CREATION_FEE_USD = DEFAULT_CARD_CREATION_FEE_USD;
  const FUNDING_FEE_PERCENT = DEFAULT_FUNDING_FEE_PERCENT;
  const TRANSACTION_FEE_PERCENT = DEFAULT_TRANSACTION_FEE_PERCENT;
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (cardsBlocked) {
      ensureAccess('cardsEnabled', { onDismiss: () => router.back() });
      return;
    }
    if (!isVerified) {
      Alert.alert(
        'Verification Required',
        'You must complete identity verification before creating a virtual card.',
        [
          { text: 'Cancel', style: 'cancel', onPress: () => router.back() },
          { text: 'Verify Now', onPress: () => router.replace('/kyc-verification/verification' as any) },
        ]
      );
    }
  }, [isVerified, router, cardsBlocked, ensureAccess]);

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [termsAccepted, setTermsAccepted] = useState<boolean>(false);
  const [feeAcknowledged, setFeeAcknowledged] = useState<boolean>(false);
  const [selectedPurposes, setSelectedPurposes] = useState<string[]>([]);
  const [cardName, setCardName] = useState<string>('');
  const [fundingAmount, setFundingAmount] = useState<string>('');
  const [showFirstTimePopup, setShowFirstTimePopup] = useState<boolean>(true);
  const [cardBrand, setCardBrand] = useState<'visa' | 'mastercard'>('visa');
  const [cardCountry, setCardCountry] = useState<string>('US');
  const [showCountryPicker, setShowCountryPicker] = useState<boolean>(false);

  const cardCountries = useMemo(() => ([
    { code: 'US', name: 'United States', flag: '🇺🇸' },
    { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
    { code: 'NG', name: 'Nigeria', flag: '🇳🇬' },
    { code: 'GH', name: 'Ghana', flag: '🇬🇭' },
    { code: 'KE', name: 'Kenya', flag: '🇰🇪' },
    { code: 'ZA', name: 'South Africa', flag: '🇿🇦' },
    { code: 'CA', name: 'Canada', flag: '🇨🇦' },
    { code: 'EU', name: 'European Union', flag: '🇪🇺' },
    { code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪' },
    { code: 'IN', name: 'India', flag: '🇮🇳' },
    { code: 'AU', name: 'Australia', flag: '🇦🇺' },
    { code: 'SG', name: 'Singapore', flag: '🇸🇬' },
  ]), []);
  const selectedCountry = useMemo(() => cardCountries.find(c => c.code === cardCountry) ?? cardCountries[0], [cardCountries, cardCountry]);

  const walletBalanceLocal = 125000;

  const slideAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;
  const popupAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (showFirstTimePopup) {
      Animated.spring(popupAnim, { toValue: 1, tension: 60, friction: 8, useNativeDriver: true }).start();
    }
  }, [showFirstTimePopup, popupAnim]);

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: currentStep,
      duration: 400,
      useNativeDriver: false,
    }).start();
  }, [currentStep, progressAnim]);

  const fundingLocalAmount = parseFloat(fundingAmount) || 0;
  const fundingUsdAmount = useMemo(() => {
    if (currency.code === 'USD') return fundingLocalAmount;
    return currency.rate > 0 ? fundingLocalAmount / currency.rate : 0;
  }, [fundingLocalAmount, currency]);

  const creationFeeLocal = useMemo(() => CARD_CREATION_FEE_USD * currency.rate, [currency]);
  const fundingFeeUsd = useMemo(() => fundingUsdAmount * (FUNDING_FEE_PERCENT / 100), [fundingUsdAmount]);
  const fundingFeeLocal = useMemo(() => fundingFeeUsd * currency.rate, [fundingFeeUsd, currency]);
  const netCardBalanceUsd = useMemo(() => Math.max(0, fundingUsdAmount - fundingFeeUsd), [fundingUsdAmount, fundingFeeUsd]);
  const totalDeductionLocal = useMemo(() => creationFeeLocal + fundingLocalAmount, [creationFeeLocal, fundingLocalAmount]);
  const hasEnoughBalance = useMemo(() => totalDeductionLocal <= walletBalanceLocal, [totalDeductionLocal, walletBalanceLocal]);
  const meetsMinimum = useMemo(() => fundingLocalAmount === 0 || fundingUsdAmount >= MIN_FUNDING_USD, [fundingLocalAmount, fundingUsdAmount]);
  const canCreateCard = useMemo(() => hasEnoughBalance && meetsMinimum && creationFeeLocal <= walletBalanceLocal, [hasEnoughBalance, meetsMinimum, creationFeeLocal, walletBalanceLocal]);

  const quickAmounts = useMemo(() => {
    const base = [5000, 10000, 20000, 50000];
    if (currency.code === 'USD') return [10, 25, 50, 100];
    return base;
  }, [currency]);

  const triggerShake = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 12, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -12, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 4, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  }, [shakeAnim]);

  const animateTransition = useCallback((direction: 'forward' | 'back', callback: () => void) => {
    const toValue = direction === 'forward' ? -SCREEN_WIDTH : SCREEN_WIDTH;
    Animated.parallel([
      Animated.timing(slideAnim, { toValue, duration: 200, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
    ]).start(() => {
      callback();
      slideAnim.setValue(direction === 'forward' ? SCREEN_WIDTH : -SCREEN_WIDTH);
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]).start();
    });
  }, [slideAnim, fadeAnim]);

  const handleNext = useCallback(() => {
    if (currentStep === 1 && (!termsAccepted || !feeAcknowledged)) {
      triggerShake();
      return;
    }
    if (currentStep === 4 && !isVerified) {
      return;
    }
    if (currentStep < TOTAL_STEPS) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      animateTransition('forward', () => setCurrentStep(prev => prev + 1));
    }
  }, [currentStep, termsAccepted, feeAcknowledged, isVerified, triggerShake, animateTransition]);

  const handleBack = useCallback(() => {
    if (currentStep > 1) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      animateTransition('back', () => setCurrentStep(prev => prev - 1));
    } else {
      router.back();
    }
  }, [currentStep, animateTransition, router]);

  const handleCreateCard = useCallback(() => {
    if (!canCreateCard) {
      if (!hasEnoughBalance) {
        Alert.alert('Insufficient Balance', `Your TCX Wallet balance is ${currency.symbol}${walletBalanceLocal.toLocaleString('en-US', { minimumFractionDigits: 2 })}. You need ${currency.symbol}${totalDeductionLocal.toLocaleString('en-US', { minimumFractionDigits: 2 })}.`);
      } else if (!meetsMinimum) {
        Alert.alert('Below Minimum', `Minimum funding amount is $${MIN_FUNDING_USD.toFixed(2)} USD.`);
      }
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Animated.sequence([
      Animated.timing(buttonScale, { toValue: 0.94, duration: 80, useNativeDriver: true }),
      Animated.timing(buttonScale, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start(() => {
      console.log('[CardCreation] Card created:', { cardName, fundingUsdAmount, netCardBalanceUsd, selectedPurposes });
      acceptCardTerms();

      const details = JSON.stringify([
        { label: 'Card Name', value: cardName || 'Virtual Card' },
        { label: 'Card Currency', value: 'USD' },
        { label: 'Creation Fee', value: `$${CARD_CREATION_FEE_USD.toFixed(2)} (${currency.symbol}${creationFeeLocal.toLocaleString('en-US', { minimumFractionDigits: 2 })})`, highlight: true },
        { label: 'Card Brand', value: cardBrand === 'visa' ? 'Visa' : 'Mastercard' },
        { label: 'Card Country', value: `${selectedCountry.flag} ${selectedCountry.name}` },
        ...(fundingLocalAmount > 0 ? [
          { label: 'Funding Amount', value: `${currency.symbol}${fundingLocalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}` },
          { label: 'Funding Fee (1.5%)', value: `${currency.symbol}${fundingFeeLocal.toLocaleString('en-US', { minimumFractionDigits: 2 })}` },
          { label: 'Card Balance', value: `$${netCardBalanceUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, highlight: true },
        ] : []),
        { label: 'Total Deducted', value: `${currency.symbol}${totalDeductionLocal.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, highlight: true },
        { label: 'Source', value: 'TCX WALLET (Fiat)' },
      ]);

      router.push({
        pathname: '/transaction/transaction-success' as any,
        params: {
          type: 'card-create',
          title: 'Card Created Successfully!',
          subtitle: `${cardBrand === 'visa' ? 'VISA' : 'MASTERCARD'} • ${selectedCountry.code} ****${Math.random().toString().slice(2, 6)}`,
          amount: `-${currency.symbol}${totalDeductionLocal.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
          details,
        },
      });
    });
  }, [canCreateCard, hasEnoughBalance, meetsMinimum, buttonScale, cardName, fundingUsdAmount, netCardBalanceUsd, selectedPurposes, currency, creationFeeLocal, fundingLocalAmount, fundingFeeLocal, totalDeductionLocal, router, walletBalanceLocal, acceptCardTerms]);

  const togglePurpose = useCallback((id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedPurposes(prev =>
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  }, []);

  const dismissPopup = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.timing(popupAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => {
      setShowFirstTimePopup(false);
    });
  }, [popupAnim]);

  const purposes: UsagePurpose[] = [
    { id: 'online_purchases', label: 'Online Purchases', icon: <ShoppingCart size={20} color="#0ECB81" />, color: '#0ECB8115' },
    { id: 'online_payments', label: 'Online Payments', icon: <CircleDollarSign size={20} color="#1E90FF" />, color: '#1E90FF15' },
    { id: 'subscriptions', label: 'Subscriptions', icon: <Repeat size={20} color="#A855F7" />, color: '#A855F715' },
    { id: 'business', label: 'Business Transactions', icon: <Briefcase size={20} color="#F7931A" />, color: '#F7931A15' },
    { id: 'ads', label: 'Ads & Marketing', icon: <Megaphone size={20} color="#F6465D" />, color: '#F6465D15' },
    { id: 'freelancing', label: 'Freelancing Payments', icon: <Wallet size={20} color="#0ECB81" />, color: '#0ECB8115' },
    { id: 'gaming', label: 'Gaming & Entertainment', icon: <Gamepad2 size={20} color="#FCD535" />, color: '#FCD53515' },
    { id: 'others', label: 'Others', icon: <MoreHorizontal size={20} color="#8A94A6" />, color: '#8A94A615' },
  ];

  const platforms: SupportedPlatform[] = [
    { id: 'facebook', name: 'Facebook Ads', color: '#1877F2', initial: 'f' },
    { id: 'shopify', name: 'Shopify', color: '#96BF48', initial: 'S' },
    { id: 'google', name: 'Google', color: '#4285F4', initial: 'G' },
    { id: 'amazon', name: 'Amazon', color: '#FF9900', initial: 'A' },
    { id: 'netflix', name: 'Netflix', color: '#E50914', initial: 'N' },
    { id: 'apple', name: 'Apple', color: '#A2AAAD', initial: '' },
    { id: 'spotify', name: 'Spotify', color: '#1DB954', initial: 'S' },
    { id: 'paypal', name: 'PayPal', color: '#003087', initial: 'P' },
    { id: 'stripe', name: 'Stripe', color: '#635BFF', initial: 'S' },
    { id: 'alibaba', name: 'Alibaba', color: '#FF6A00', initial: 'A' },
    { id: 'tiktok', name: 'TikTok Ads', color: '#000000', initial: 'T' },
    { id: 'more', name: 'And many more...', color: '#F7931A', initial: '+' },
  ];

  const s = createStyles(colors, insets);

  const progressWidth = progressAnim.interpolate({
    inputRange: [1, TOTAL_STEPS],
    outputRange: ['20%', '100%'],
  });

  const renderStep1 = () => (
    <ScrollView
      style={s.stepScroll}
      contentContainerStyle={s.stepContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={s.stepHeader}>
        <View style={s.stepIconContainer}>
          <CreditCard size={28} color={colors.primary} />
        </View>
        <Text style={s.stepTitle}>Create Your Virtual Card</Text>
        <Text style={s.stepSubtitle}>Secure payments for your everyday needs</Text>
      </View>

      <View style={s.feeCard}>
        <View style={s.feeHeader}>
          <DollarSign size={18} color={colors.primary} />
          <Text style={s.feeTitle}>Fees & Charges</Text>
        </View>
        <View style={s.feeRow}>
          <Text style={s.feeLabel}>Card Creation Fee</Text>
          <View style={s.feeBadge}>
            <Text style={s.feeBadgeText}>$5</Text>
          </View>
        </View>
        <View style={s.feeDivider} />
        <View style={s.feeRow}>
          <Text style={s.feeLabel}>Funding Fee</Text>
          <View style={s.feeBadge}>
            <Text style={s.feeBadgeText}>1.5%</Text>
          </View>
        </View>
        <View style={s.feeDivider} />
        <View style={s.feeRow}>
          <Text style={s.feeLabel}>Transaction Fee</Text>
          <View style={s.feeBadge}>
            <Text style={s.feeBadgeText}>1.5%</Text>
          </View>
        </View>
      </View>

      <View style={s.rulesCard}>
        <View style={s.feeHeader}>
          <Lock size={18} color={colors.info} />
          <Text style={s.feeTitle}>Card Rules</Text>
        </View>
        {[
          'Your card must have sufficient balance to operate',
          'If your balance is too low, your card will be automatically frozen',
          'Transactions will be declined on insufficient balance',
          'Fund your card to reactivate instantly',
        ].map((rule, idx) => (
          <View key={idx} style={s.ruleRow}>
            <View style={[s.ruleDot, { backgroundColor: colors.info }]} />
            <Text style={s.ruleText}>{rule}</Text>
          </View>
        ))}
      </View>

      <View style={s.rulesCard}>
        <View style={s.feeHeader}>
          <Ban size={16} color={colors.danger} />
          <Text style={s.feeTitle}>Important Notice</Text>
        </View>
        {[
          'All fees are non-refundable',
          'Transactions are final and cannot be reversed',
          'Misuse may lead to account restrictions or card termination',
          'Card is for personal use only unless authorized for business',
        ].map((item, idx) => (
          <View key={idx} style={s.ruleRow}>
            <View style={[s.ruleDot, { backgroundColor: colors.danger }]} />
            <Text style={s.ruleText}>{item}</Text>
          </View>
        ))}
      </View>

      <View style={s.rulesCard}>
        <View style={s.feeHeader}>
          <Scale size={16} color={colors.textSecondary} />
          <Text style={s.feeTitle}>Platform Rights</Text>
        </View>
        {[
          'We reserve the right to freeze or close cards suspected of fraud',
          'Additional verification may be required for high-value transactions',
          'Card limits may be adjusted based on account activity',
        ].map((item, idx) => (
          <View key={idx} style={s.ruleRow}>
            <View style={[s.ruleDot, { backgroundColor: colors.textMuted }]} />
            <Text style={s.ruleText}>{item}</Text>
          </View>
        ))}
      </View>

      <View style={s.warningBanner}>
        <AlertTriangle size={18} color="#1A1A1A" />
        <Text style={s.warningBannerText}>
          All fees are non-refundable. Transactions are final.
        </Text>
      </View>

      <View style={s.agreementSection}>
        <Animated.View style={{ transform: [{ translateX: shakeAnim }] }}>
          <TouchableOpacity
            style={s.checkboxRow}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setTermsAccepted(prev => !prev);
            }}
            activeOpacity={0.7}
            testID="checkbox-terms"
          >
            <View style={[s.checkboxOuter, termsAccepted && s.checkboxOuterActive]}>
              {termsAccepted ? (
                <CheckSquare size={22} color={colors.primary} />
              ) : (
                <Square size={22} color={colors.textMuted} />
              )}
            </View>
            <Text style={[s.checkboxLabel, termsAccepted && s.checkboxLabelActive]}>
              I have read and agree to the Terms & Conditions
            </Text>
          </TouchableOpacity>
        </Animated.View>

        <Animated.View style={{ transform: [{ translateX: shakeAnim }] }}>
          <TouchableOpacity
            style={s.checkboxRow}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setFeeAcknowledged(prev => !prev);
            }}
            activeOpacity={0.7}
            testID="checkbox-fees"
          >
            <View style={[s.checkboxOuter, feeAcknowledged && s.checkboxOuterActive]}>
              {feeAcknowledged ? (
                <CheckSquare size={22} color={colors.primary} />
              ) : (
                <Square size={22} color={colors.textMuted} />
              )}
            </View>
            <Text style={[s.checkboxLabel, feeAcknowledged && s.checkboxLabelActive]}>
              I acknowledge the $5 creation fee and 1.5% transaction fees
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </ScrollView>
  );

  const renderStep2 = () => (
    <ScrollView
      style={s.stepScroll}
      contentContainerStyle={s.stepContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={s.stepHeader}>
        <View style={[s.stepIconContainer, { backgroundColor: '#1E90FF15' }]}>
          <Tag size={28} color="#1E90FF" />
        </View>
        <Text style={s.stepTitle}>What will you use this card for?</Text>
        <Text style={s.stepSubtitle}>Select one or more options</Text>
      </View>

      <View style={s.purposeGrid}>
        {purposes.map((purpose) => {
          const isSelected = selectedPurposes.includes(purpose.id);
          return (
            <TouchableOpacity
              key={purpose.id}
              style={[
                s.purposeCard,
                isSelected && s.purposeCardSelected,
                { backgroundColor: isSelected ? `${colors.primary}12` : colors.surface },
              ]}
              onPress={() => togglePurpose(purpose.id)}
              activeOpacity={0.7}
              testID={`purpose-${purpose.id}`}
            >
              <View style={[s.purposeIconWrap, { backgroundColor: purpose.color }]}>
                {purpose.icon}
              </View>
              <Text style={[s.purposeLabel, isSelected && { color: colors.primary }]}>
                {purpose.label}
              </Text>
              {isSelected && (
                <View style={s.purposeCheck}>
                  <CheckSquare size={16} color={colors.primary} />
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </ScrollView>
  );

  const renderStep3 = () => (
    <ScrollView
      style={s.stepScroll}
      contentContainerStyle={s.stepContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={s.stepHeader}>
        <View style={[s.stepIconContainer, { backgroundColor: '#0ECB8115' }]}>
          <Globe size={28} color="#0ECB81" />
        </View>
        <Text style={s.stepTitle}>Use Your Card Anywhere</Text>
        <Text style={s.stepSubtitle}>Your card works seamlessly across global platforms</Text>
      </View>

      <View style={s.platformGrid}>
        {platforms.map((platform) => (
          <View key={platform.id} style={s.platformCard}>
            <View style={[s.platformIcon, { backgroundColor: platform.color }]}>
              <Text style={s.platformInitial}>
                {platform.id === 'apple' ? '' : platform.initial}
              </Text>
            </View>
            <Text style={s.platformName}>{platform.name}</Text>
          </View>
        ))}
      </View>

      <View style={s.trustBanner}>
        <Sparkles size={16} color={colors.primary} />
        <Text style={s.trustText}>Accepted worldwide  •  Fast  •  Secure</Text>
      </View>
    </ScrollView>
  );

  const renderStep4 = () => (
    <ScrollView
      style={s.stepScroll}
      contentContainerStyle={s.stepContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={s.stepHeader}>
        <View style={[
          s.stepIconContainer,
          { backgroundColor: isVerified ? '#0ECB8115' : '#F6465D15' },
        ]}>
          {isVerified ? (
            <ShieldCheck size={28} color="#0ECB81" />
          ) : (
            <ShieldAlert size={28} color="#F6465D" />
          )}
        </View>
        <Text style={s.stepTitle}>Verification Status</Text>
        <Text style={s.stepSubtitle}>
          {isVerified ? 'Your account is fully verified' : 'Verification required to proceed'}
        </Text>
      </View>

      {isVerified ? (
        <View style={s.verifiedCard}>
          <View style={s.verifiedBadge}>
            <ShieldCheck size={40} color="#0ECB81" />
          </View>
          <Text style={s.verifiedTitle}>You're Verified</Text>
          <Text style={s.verifiedMessage}>
            Your account is fully verified. You can now proceed to create your virtual card.
          </Text>
          <View style={s.verifiedFeatures}>
            {['Secure transactions', 'Full card access', 'Higher limits'].map((f, i) => (
              <View key={i} style={s.verifiedFeatureRow}>
                <View style={s.verifiedDot} />
                <Text style={s.verifiedFeatureText}>{f}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : (
        <View style={s.unverifiedCard}>
          <View style={s.unverifiedBadge}>
            <ShieldAlert size={40} color="#F6465D" />
          </View>
          <Text style={s.unverifiedTitle}>Verification Required</Text>
          <Text style={s.unverifiedMessage}>
            To create a virtual card, you need to verify your account.
          </Text>

          <View style={s.whySection}>
            <Text style={s.whyTitle}>Why this is required:</Text>
            {[
              'Protect your account from unauthorized access',
              'Ensure secure transactions',
              'Meet financial regulations',
            ].map((reason, idx) => (
              <View key={idx} style={s.whyRow}>
                <Shield size={14} color={colors.warning} />
                <Text style={s.whyText}>{reason}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity
            style={s.verifyNowButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push('/kyc-verification/verification' as any);
            }}
            activeOpacity={0.8}
            testID="verify-now-button"
          >
            <Text style={s.verifyNowText}>Verify Now</Text>
            <ChevronRight size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );

  const renderStep5 = () => (
    <ScrollView
      style={s.stepScroll}
      contentContainerStyle={s.stepContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={s.stepHeader}>
        <View style={[s.stepIconContainer, { backgroundColor: '#F7931A15' }]}>
          <Zap size={28} color="#F7931A" />
        </View>
        <Text style={s.stepTitle}>Create Your Virtual Card</Text>
        <Text style={s.stepSubtitle}>Fund your card and start spending</Text>
      </View>

      <View style={s.formSection}>
        <Text style={s.inputLabel}>Card Brand</Text>
        <View style={s.brandRow}>
          {([
            { id: 'visa' as const, label: 'VISA', sub: 'Visa Network' },
            { id: 'mastercard' as const, label: 'Mastercard', sub: 'Mastercard Network' },
          ]).map((b) => {
            const active = cardBrand === b.id;
            return (
              <TouchableOpacity
                key={b.id}
                style={[s.brandCard, active && s.brandCardActive]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setCardBrand(b.id);
                }}
                activeOpacity={0.8}
                testID={`brand-${b.id}`}
              >
                <View style={[s.brandLogo, b.id === 'visa' ? { backgroundColor: '#1A1F71' } : { backgroundColor: '#000000' }]}>
                  {b.id === 'visa' ? (
                    <Text style={s.brandLogoVisa}>VISA</Text>
                  ) : (
                    <View style={s.mcLogoWrap}>
                      <View style={[s.mcCircle, { backgroundColor: '#EB001B', marginRight: -8 }]} />
                      <View style={[s.mcCircle, { backgroundColor: '#F79E1B', opacity: 0.95 }]} />
                    </View>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[s.brandLabel, active && { color: colors.primary }]}>{b.label}</Text>
                  <Text style={s.brandSub}>{b.sub}</Text>
                </View>
                <View style={[s.brandRadio, active && s.brandRadioActive]}>
                  {active && <View style={s.brandRadioDot} />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={s.formSection}>
        <Text style={s.inputLabel}>Card Country</Text>
        <Text style={s.inputHelper}>Select the issuing country region for this card</Text>
        <TouchableOpacity
          style={s.countrySelector}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setShowCountryPicker(true);
          }}
          activeOpacity={0.8}
          testID="card-country-selector"
        >
          <Text style={s.countryFlag}>{selectedCountry.flag}</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.countryName}>{selectedCountry.name}</Text>
            <Text style={s.countryCode}>{selectedCountry.code}</Text>
          </View>
          <ChevronRight size={18} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <View style={s.formSection}>
        <Text style={s.inputLabel}>Card Name (optional)</Text>
        <TextInput
          style={s.textInput}
          placeholder='e.g. "Shopping Card"'
          placeholderTextColor={colors.textMuted}
          value={cardName}
          onChangeText={setCardName}
          maxLength={30}
          testID="card-name-input"
        />
      </View>

      <View style={s.formSection}>
        <Text style={s.inputLabel}>Card Currency</Text>
        <View style={s.lockedCurrencyRow}>
          <View style={s.lockedCurrencyBadge}>
            <DollarSign size={16} color={colors.primary} />
          </View>
          <Text style={s.lockedCurrencyText}>USD (US Dollar)</Text>
          <View style={s.lockedTag}>
            <Lock size={10} color={colors.textMuted} />
            <Text style={s.lockedTagText}>Locked</Text>
          </View>
        </View>
      </View>

      <View style={s.walletBanner}>
        <View style={s.walletBannerLeft}>
          <View style={s.walletIconWrap}>
            <Wallet size={18} color="#0ECB81" />
          </View>
          <View>
            <Text style={s.walletBannerLabel}>TCX Wallet Balance</Text>
            <Text style={s.walletBannerAmount}>{currency.symbol}{walletBalanceLocal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
          </View>
        </View>
      </View>

      <View style={s.formSection}>
        <Text style={s.inputLabel}>Funding Amount ({currency.code})</Text>
        <Text style={s.inputHelper}>Enter amount in {currency.symbol} — we'll convert it to USD for you</Text>
        <View style={[s.fundInputContainer, !meetsMinimum && fundingLocalAmount > 0 && s.fundInputError, !hasEnoughBalance && fundingLocalAmount > 0 && s.fundInputError]}>
          <Text style={s.fundCurrencySymbol}>{currency.symbol}</Text>
          <TextInput
            style={s.fundInput}
            placeholder="0.00"
            placeholderTextColor={colors.textMuted}
            keyboardType="decimal-pad"
            value={fundingAmount}
            onChangeText={setFundingAmount}
            testID="funding-amount-input"
          />
        </View>

        <View style={s.quickAmountRow}>
          {quickAmounts.map((amt) => (
            <TouchableOpacity
              key={amt}
              style={s.quickAmountChip}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setFundingAmount(amt.toString());
              }}
              activeOpacity={0.7}
            >
              <Text style={s.quickAmountText}>{currency.symbol}{amt.toLocaleString()}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {fundingLocalAmount > 0 && (
          <View style={s.conversionDisplay}>
            <ArrowRightLeft size={14} color={colors.info} />
            <Text style={s.conversionText}>
              You will get: <Text style={s.conversionHighlight}>${fundingUsdAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD</Text>
            </Text>
          </View>
        )}

        {currency.code !== 'USD' && fundingLocalAmount > 0 && (
          <View style={s.rateDisplay}>
            <TrendingUp size={12} color={colors.textMuted} />
            <Text style={s.rateText}>1 USD = {currency.symbol}{currency.rate.toLocaleString()}</Text>
          </View>
        )}

        {!meetsMinimum && fundingLocalAmount > 0 && (
          <View style={s.errorBanner}>
            <CircleAlert size={14} color={colors.danger} />
            <Text style={s.errorBannerText}>Minimum funding is $5.00 USD</Text>
          </View>
        )}

        {!hasEnoughBalance && fundingLocalAmount > 0 && (
          <View style={s.errorBanner}>
            <CircleAlert size={14} color={colors.danger} />
            <Text style={s.errorBannerText}>Insufficient wallet balance</Text>
          </View>
        )}
      </View>

      <View style={s.feeBreakdownCard}>
        <View style={s.feeBreakdownHeader}>
          <Receipt size={18} color={colors.primary} />
          <Text style={s.feeBreakdownTitle}>Total Deduction Preview</Text>
        </View>

        <View style={s.feeBreakdownRow}>
          <Text style={s.feeBreakdownLabel}>Card Creation Fee</Text>
          <Text style={s.feeBreakdownValue}>{currency.symbol}{creationFeeLocal.toLocaleString('en-US', { minimumFractionDigits: 2 })} (${CARD_CREATION_FEE_USD})</Text>
        </View>
        <View style={s.feeBreakdownDivider} />

        {fundingLocalAmount > 0 && (
          <>
            <View style={s.feeBreakdownRow}>
              <Text style={s.feeBreakdownLabel}>Funding Amount</Text>
              <Text style={s.feeBreakdownValue}>{currency.symbol}{fundingLocalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
            </View>
            <View style={s.feeBreakdownDivider} />
            <View style={s.feeBreakdownRow}>
              <Text style={s.feeBreakdownLabel}>Funding Fee ({FUNDING_FEE_PERCENT}%)</Text>
              <Text style={[s.feeBreakdownValue, { color: colors.warning }]}>{currency.symbol}{fundingFeeLocal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
            </View>
            <View style={s.feeBreakdownDivider} />
            <View style={s.feeBreakdownRow}>
              <Text style={s.feeBreakdownLabel}>Card Receives</Text>
              <Text style={[s.feeBreakdownValue, { color: '#0ECB81', fontWeight: '700' as const }]}>${netCardBalanceUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
            </View>
            <View style={s.feeBreakdownDivider} />
          </>
        )}

        <View style={s.feeBreakdownTotalRow}>
          <Text style={s.feeBreakdownTotalLabel}>Total Deducted</Text>
          <Text style={s.feeBreakdownTotalValue}>{currency.symbol}{totalDeductionLocal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
        </View>

        {totalDeductionLocal > 0 && (
          <View style={s.remainingRow}>
            <Text style={s.remainingLabel}>Remaining Balance</Text>
            <Text style={[s.remainingValue, { color: hasEnoughBalance ? '#0ECB81' : colors.danger }]}>
              {currency.symbol}{Math.max(0, walletBalanceLocal - totalDeductionLocal).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </Text>
          </View>
        )}
      </View>

      <View style={s.infoNote}>
        <Shield size={16} color={colors.info} />
        <Text style={s.infoNoteText}>
          Your card will be created instantly and ready for use. Transactions are monitored for security.
        </Text>
      </View>

      <View style={s.feeReminderMini}>
        <View style={s.feeReminderMiniRow}>
          <Text style={s.feeReminderMiniLabel}>Transaction Fee</Text>
          <Text style={s.feeReminderMiniValue}>{TRANSACTION_FEE_PERCENT}% on all payments</Text>
        </View>
      </View>

      <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
        <TouchableOpacity
          style={[s.createCardButton, !canCreateCard && s.createCardButtonDisabled]}
          onPress={handleCreateCard}
          activeOpacity={0.8}
          testID="create-card-button"
        >
          <CreditCard size={20} color={canCreateCard ? '#FFFFFF' : colors.textMuted} />
          <Text style={[s.createCardButtonText, !canCreateCard && { color: colors.textMuted }]}>
            {fundingLocalAmount > 0
              ? `Create & Fund Card — ${currency.symbol}${totalDeductionLocal.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
              : `Create Card — ${currency.symbol}${creationFeeLocal.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
            }
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </ScrollView>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1: return renderStep1();
      case 2: return renderStep2();
      case 3: return renderStep3();
      case 4: return renderStep4();
      case 5: return renderStep5();
      default: return null;
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1: return termsAccepted && feeAcknowledged;
      case 2: return true;
      case 3: return true;
      case 4: return isVerified;
      case 5: return false;
      default: return false;
    }
  };

  return (
    <View style={s.container}>
      <View style={s.topBar}>
        <TouchableOpacity
          style={s.backButton}
          onPress={handleBack}
          activeOpacity={0.7}
          testID="back-button"
        >
          <ChevronLeft size={22} color={colors.text} />
        </TouchableOpacity>

        <View style={s.progressContainer}>
          <View style={s.progressTrack}>
            <Animated.View style={[s.progressFill, { width: progressWidth }]} />
          </View>
          <Text style={s.stepIndicator}>Step {currentStep} of {TOTAL_STEPS}</Text>
        </View>

        <TouchableOpacity
          style={s.closeButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
          testID="close-button"
        >
          <X size={20} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <Animated.View
        style={[
          s.stepContainer,
          {
            transform: [{ translateX: slideAnim }],
            opacity: fadeAnim,
          },
        ]}
      >
        {renderCurrentStep()}
      </Animated.View>

      {currentStep < 5 && (
        <View style={s.bottomBar}>
          <TouchableOpacity
            style={[
              s.continueButton,
              !canProceed() && s.continueButtonDisabled,
            ]}
            onPress={handleNext}
            activeOpacity={0.8}
            testID="continue-button"
          >
            <Text style={[
              s.continueButtonText,
              !canProceed() && s.continueButtonTextDisabled,
            ]}>
              Continue
            </Text>
            <ChevronRight size={20} color={canProceed() ? '#FFFFFF' : colors.textMuted} />
          </TouchableOpacity>
        </View>
      )}

      <Modal
        visible={showCountryPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCountryPicker(false)}
      >
        <Pressable style={s.modalOverlay} onPress={() => setShowCountryPicker(false)}>
          <Pressable style={s.countryModal} onPress={(e) => e.stopPropagation()}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Select Card Country</Text>
              <TouchableOpacity style={s.modalCloseBtn} onPress={() => setShowCountryPicker(false)}>
                <X size={18} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {cardCountries.map((c) => {
                const active = c.code === cardCountry;
                return (
                  <TouchableOpacity
                    key={c.code}
                    style={[s.countryRow, active && s.countryRowActive]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setCardCountry(c.code);
                      setShowCountryPicker(false);
                    }}
                    activeOpacity={0.7}
                    testID={`country-${c.code}`}
                  >
                    <Text style={s.countryFlag}>{c.flag}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={s.countryName}>{c.name}</Text>
                      <Text style={s.countryCode}>{c.code}</Text>
                    </View>
                    {active && (
                      <View style={s.brandRadioActive}>
                        <View style={s.brandRadioDot} />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={showFirstTimePopup}
        transparent
        animationType="none"
        onRequestClose={dismissPopup}
      >
        <Pressable style={s.modalOverlay} onPress={dismissPopup}>
          <Animated.View
            style={[
              s.modalContent,
              {
                transform: [
                  { scale: popupAnim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) },
                ],
                opacity: popupAnim,
              },
            ]}
          >
            <View style={s.modalHeader}>
              <View style={s.modalIconWrap}>
                <CreditCard size={24} color={colors.primary} />
              </View>
              <TouchableOpacity style={s.modalCloseBtn} onPress={dismissPopup}>
                <X size={18} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <Text style={s.modalTitle}>Before You Continue</Text>
            <Text style={s.modalMessage}>
              Creating a virtual card requires a one-time fee of $5. All transactions will incur a 1.5% fee. Make sure you understand the terms before proceeding.
            </Text>
            <TouchableOpacity
              style={s.modalButton}
              onPress={dismissPopup}
              activeOpacity={0.8}
            >
              <Text style={s.modalButtonText}>Got it</Text>
            </TouchableOpacity>
          </Animated.View>
        </Pressable>
      </Modal>
    </View>
  );
}

function createStyles(colors: any, insets: { top: number; bottom: number }) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      paddingTop: insets.top,
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 12,
      gap: 12,
    },
    backButton: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    progressContainer: {
      flex: 1,
      alignItems: 'center',
      gap: 6,
    },
    progressTrack: {
      width: '100%',
      height: 4,
      backgroundColor: colors.surfaceLight,
      borderRadius: 2,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      backgroundColor: colors.primary,
      borderRadius: 2,
    },
    stepIndicator: {
      fontSize: 12,
      color: colors.textSecondary,
      fontWeight: '500' as const,
    },
    closeButton: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepContainer: {
      flex: 1,
    },
    stepScroll: {
      flex: 1,
    },
    stepContent: {
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 30,
    },
    stepHeader: {
      alignItems: 'center',
      marginBottom: 24,
    },
    stepIconContainer: {
      width: 60,
      height: 60,
      borderRadius: 18,
      backgroundColor: colors.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    stepTitle: {
      fontSize: 22,
      fontWeight: '700' as const,
      color: colors.text,
      textAlign: 'center',
      marginBottom: 6,
    },
    stepSubtitle: {
      fontSize: 14,
      color: colors.textSecondary,
      textAlign: 'center',
      lineHeight: 20,
    },
    feeCard: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 18,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    feeHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginBottom: 16,
    },
    feeTitle: {
      fontSize: 15,
      fontWeight: '600' as const,
      color: colors.text,
    },
    feeRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 4,
    },
    feeLabel: {
      fontSize: 14,
      color: colors.textSecondary,
    },
    feeBadge: {
      backgroundColor: colors.primaryLight,
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 8,
    },
    feeBadgeText: {
      fontSize: 13,
      fontWeight: '700' as const,
      color: colors.primary,
    },
    feeDivider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 10,
    },
    rulesCard: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 18,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    ruleRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      paddingVertical: 5,
      gap: 10,
    },
    ruleDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      marginTop: 6,
    },
    ruleText: {
      fontSize: 13,
      color: colors.textSecondary,
      flex: 1,
      lineHeight: 19,
    },
    warningBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#F5C518',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 12,
      marginBottom: 20,
      gap: 10,
    },
    warningBannerText: {
      fontSize: 13,
      fontWeight: '600' as const,
      color: '#1A1A1A',
      flex: 1,
    },
    agreementSection: {
      marginBottom: 10,
    },
    checkboxRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      paddingVertical: 10,
      gap: 12,
    },
    checkboxOuter: {},
    checkboxOuterActive: {},
    checkboxLabel: {
      fontSize: 14,
      color: colors.textSecondary,
      flex: 1,
      lineHeight: 20,
    },
    checkboxLabelActive: {
      color: colors.text,
    },
    purposeGrid: {
      gap: 10,
    },
    purposeCard: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 14,
    },
    purposeCardSelected: {
      borderColor: colors.primary,
      borderWidth: 1.5,
    },
    purposeIconWrap: {
      width: 42,
      height: 42,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    purposeLabel: {
      fontSize: 15,
      fontWeight: '500' as const,
      color: colors.text,
      flex: 1,
    },
    purposeCheck: {
      marginLeft: 'auto' as const,
    },
    platformGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
      justifyContent: 'center',
      marginBottom: 24,
    },
    platformCard: {
      width: (SCREEN_WIDTH - 76) / 3,
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: 14,
      paddingVertical: 16,
      paddingHorizontal: 8,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 8,
    },
    platformIcon: {
      width: 44,
      height: 44,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    platformInitial: {
      fontSize: 20,
      fontWeight: '700' as const,
      color: '#FFFFFF',
    },
    platformName: {
      fontSize: 11,
      fontWeight: '500' as const,
      color: colors.textSecondary,
      textAlign: 'center',
    },
    trustBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surface,
      paddingVertical: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 8,
    },
    trustText: {
      fontSize: 14,
      fontWeight: '600' as const,
      color: colors.textSecondary,
    },
    verifiedCard: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      padding: 28,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: '#0ECB8130',
    },
    verifiedBadge: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: '#0ECB8115',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    verifiedTitle: {
      fontSize: 20,
      fontWeight: '700' as const,
      color: '#0ECB81',
      marginBottom: 8,
    },
    verifiedMessage: {
      fontSize: 14,
      color: colors.textSecondary,
      textAlign: 'center',
      lineHeight: 21,
      marginBottom: 20,
    },
    verifiedFeatures: {
      width: '100%',
      gap: 10,
    },
    verifiedFeatureRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    verifiedDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: '#0ECB81',
    },
    verifiedFeatureText: {
      fontSize: 14,
      color: colors.text,
    },
    unverifiedCard: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      padding: 28,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: '#F6465D30',
    },
    unverifiedBadge: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: '#F6465D15',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    unverifiedTitle: {
      fontSize: 20,
      fontWeight: '700' as const,
      color: '#F6465D',
      marginBottom: 8,
    },
    unverifiedMessage: {
      fontSize: 14,
      color: colors.textSecondary,
      textAlign: 'center',
      lineHeight: 21,
      marginBottom: 20,
    },
    whySection: {
      width: '100%',
      backgroundColor: colors.surfaceLight,
      borderRadius: 14,
      padding: 16,
      marginBottom: 20,
      gap: 10,
    },
    whyTitle: {
      fontSize: 14,
      fontWeight: '600' as const,
      color: colors.text,
      marginBottom: 4,
    },
    whyRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    whyText: {
      fontSize: 13,
      color: colors.textSecondary,
      flex: 1,
    },
    verifyNowButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#F6465D',
      paddingVertical: 14,
      paddingHorizontal: 28,
      borderRadius: 14,
      gap: 6,
      width: '100%',
    },
    verifyNowText: {
      fontSize: 15,
      fontWeight: '600' as const,
      color: '#FFFFFF',
    },
    formSection: {
      marginBottom: 20,
    },
    inputLabel: {
      fontSize: 14,
      fontWeight: '600' as const,
      color: colors.text,
      marginBottom: 8,
    },
    inputHelper: {
      fontSize: 12,
      color: colors.textMuted,
      marginBottom: 10,
      lineHeight: 17,
    },
    textInput: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      paddingHorizontal: 16,
      paddingVertical: 14,
      fontSize: 15,
      color: colors.text,
    },
    lockedCurrencyRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      paddingHorizontal: 16,
      paddingVertical: 14,
      gap: 12,
    },
    lockedCurrencyBadge: {
      width: 32,
      height: 32,
      borderRadius: 10,
      backgroundColor: colors.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    lockedCurrencyText: {
      fontSize: 15,
      fontWeight: '500' as const,
      color: colors.text,
      flex: 1,
    },
    lockedTag: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surfaceLight,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 6,
      gap: 4,
    },
    lockedTagText: {
      fontSize: 11,
      color: colors.textMuted,
      fontWeight: '500' as const,
    },
    walletBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: '#0ECB8108',
      borderWidth: 1,
      borderColor: '#0ECB8120',
      borderRadius: 14,
      padding: 16,
      marginBottom: 20,
    },
    walletBannerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    walletIconWrap: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: '#0ECB8115',
      alignItems: 'center',
      justifyContent: 'center',
    },
    walletBannerLabel: {
      fontSize: 12,
      color: colors.textSecondary,
      marginBottom: 2,
    },
    walletBannerAmount: {
      fontSize: 17,
      fontWeight: '700' as const,
      color: '#0ECB81',
    },
    fundInputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 14,
      paddingHorizontal: 16,
      gap: 4,
    },
    fundInputError: {
      borderColor: '#F6465D',
    },
    fundCurrencySymbol: {
      fontSize: 20,
      fontWeight: '700' as const,
      color: colors.primary,
    },
    fundInput: {
      flex: 1,
      fontSize: 22,
      fontWeight: '600' as const,
      color: colors.text,
      paddingVertical: 16,
    },
    quickAmountRow: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 12,
      flexWrap: 'wrap',
    },
    quickAmountChip: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 14,
      paddingVertical: 8,
    },
    quickAmountText: {
      fontSize: 13,
      fontWeight: '600' as const,
      color: colors.textSecondary,
    },
    conversionDisplay: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.info + '10',
      borderRadius: 10,
      paddingHorizontal: 14,
      paddingVertical: 10,
      marginTop: 12,
      gap: 8,
    },
    conversionText: {
      fontSize: 14,
      color: colors.textSecondary,
    },
    conversionHighlight: {
      fontWeight: '700' as const,
      color: colors.info,
    },
    rateDisplay: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 8,
      paddingLeft: 4,
    },
    rateText: {
      fontSize: 12,
      color: colors.textMuted,
    },
    errorBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 10,
      backgroundColor: '#F6465D10',
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    errorBannerText: {
      fontSize: 13,
      color: '#F6465D',
      fontWeight: '500' as const,
    },
    feeBreakdownCard: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 18,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    feeBreakdownHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginBottom: 16,
    },
    feeBreakdownTitle: {
      fontSize: 15,
      fontWeight: '600' as const,
      color: colors.text,
    },
    feeBreakdownRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 6,
    },
    feeBreakdownLabel: {
      fontSize: 13,
      color: colors.textSecondary,
    },
    feeBreakdownValue: {
      fontSize: 13,
      fontWeight: '600' as const,
      color: colors.text,
    },
    feeBreakdownDivider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 6,
    },
    feeBreakdownTotalRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 8,
      marginTop: 4,
      borderTopWidth: 1.5,
      borderTopColor: colors.primary + '30',
    },
    feeBreakdownTotalLabel: {
      fontSize: 14,
      fontWeight: '700' as const,
      color: colors.text,
    },
    feeBreakdownTotalValue: {
      fontSize: 16,
      fontWeight: '800' as const,
      color: colors.primary,
    },
    remainingRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 6,
      marginTop: 4,
    },
    remainingLabel: {
      fontSize: 12,
      color: colors.textMuted,
    },
    remainingValue: {
      fontSize: 13,
      fontWeight: '600' as const,
    },
    infoNote: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surfaceLight,
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderRadius: 12,
      gap: 10,
      marginBottom: 12,
    },
    infoNoteText: {
      fontSize: 13,
      color: colors.textSecondary,
      flex: 1,
      lineHeight: 19,
    },
    feeReminderMini: {
      backgroundColor: colors.surface,
      borderRadius: 10,
      padding: 12,
      marginBottom: 24,
      borderWidth: 1,
      borderColor: colors.border,
    },
    feeReminderMiniRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    feeReminderMiniLabel: {
      fontSize: 12,
      color: colors.textMuted,
    },
    feeReminderMiniValue: {
      fontSize: 12,
      fontWeight: '600' as const,
      color: colors.warning,
    },
    createCardButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
      paddingVertical: 16,
      borderRadius: 14,
      gap: 10,
    },
    createCardButtonDisabled: {
      backgroundColor: colors.surfaceLight,
    },
    createCardButtonText: {
      fontSize: 16,
      fontWeight: '700' as const,
      color: '#FFFFFF',
    },
    bottomBar: {
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: Math.max(insets.bottom, 16),
      borderTopWidth: 1,
      borderTopColor: colors.border,
      backgroundColor: colors.background,
    },
    continueButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
      paddingVertical: 16,
      borderRadius: 14,
      gap: 6,
    },
    continueButtonDisabled: {
      backgroundColor: colors.surfaceLight,
    },
    continueButtonText: {
      fontSize: 16,
      fontWeight: '600' as const,
      color: '#FFFFFF',
    },
    continueButtonTextDisabled: {
      color: colors.textMuted,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 32,
    },
    modalContent: {
      backgroundColor: colors.surface,
      borderRadius: 22,
      padding: 24,
      width: '100%',
      maxWidth: 340,
      borderWidth: 1,
      borderColor: colors.border,
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 16,
    },
    modalIconWrap: {
      width: 46,
      height: 46,
      borderRadius: 14,
      backgroundColor: colors.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalCloseBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.surfaceLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalTitle: {
      fontSize: 19,
      fontWeight: '700' as const,
      color: colors.text,
      marginBottom: 8,
    },
    modalMessage: {
      fontSize: 14,
      color: colors.textSecondary,
      lineHeight: 21,
      marginBottom: 20,
    },
    modalButton: {
      backgroundColor: colors.primary,
      paddingVertical: 14,
      borderRadius: 12,
      alignItems: 'center',
    },
    modalButtonText: {
      fontSize: 15,
      fontWeight: '600' as const,
      color: '#FFFFFF',
    },
    brandRow: {
      gap: 10,
    },
    brandCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      padding: 14,
    },
    brandCardActive: {
      borderColor: colors.primary,
      borderWidth: 1.5,
      backgroundColor: colors.primary + '08',
    },
    brandLogo: {
      width: 56,
      height: 38,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
    },
    brandLogoVisa: {
      color: '#FFFFFF',
      fontWeight: '900' as const,
      fontSize: 14,
      letterSpacing: 1,
      fontStyle: 'italic' as const,
    },
    mcLogoWrap: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    mcCircle: {
      width: 18,
      height: 18,
      borderRadius: 9,
    },
    brandLabel: {
      fontSize: 15,
      fontWeight: '700' as const,
      color: colors.text,
    },
    brandSub: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 2,
    },
    brandRadio: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    brandRadioActive: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 1.5,
      borderColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    brandRadioDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: colors.primary,
    },
    countrySelector: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    countryFlag: {
      fontSize: 26,
    },
    countryName: {
      fontSize: 15,
      fontWeight: '600' as const,
      color: colors.text,
    },
    countryCode: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 2,
    },
    countryModal: {
      backgroundColor: colors.surface,
      borderRadius: 22,
      padding: 20,
      width: '100%',
      maxWidth: 380,
      borderWidth: 1,
      borderColor: colors.border,
    },
    countryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 12,
      paddingHorizontal: 12,
      borderRadius: 12,
      marginBottom: 4,
    },
    countryRowActive: {
      backgroundColor: colors.primary + '10',
    },
  });
}
