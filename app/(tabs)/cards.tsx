import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  TextInput,
  Modal,
  Animated,
  Dimensions,
  Platform,
  FlatList,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  CreditCard,
  Copy,
  Eye,
  EyeOff,
  Shield,
  Wifi,
  WifiOff,
  Plus,
  Lock,
  Settings,
  ChevronRight,
  X,
  Snowflake,
  ArrowUpRight,
  ArrowDownLeft,
  Trash2,
  AlertTriangle,
  CheckCircle,
  Zap,
  DollarSign,
  ArrowDown,
  KeyRound,
  Fingerprint,
  Globe,
  ShieldCheck,
  Receipt,
  CircleDot,
} from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useRemoteConfig } from '@/contexts/RemoteConfigContext';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { LinearGradient } from 'expo-linear-gradient';
import CardsComingSoon from '@/components/CardsComingSoon';
import { CARDS_COMING_SOON } from '@/constants/cards';

interface VirtualCard {
  id: string;
  cardNumber: string;
  lastFour: string;
  expiry: string;
  cvv: string;
  holderName: string;
  billingAddress: string;
  balance: number;
  status: 'active' | 'frozen' | 'closed';
  type: 'VISA' | 'Mastercard';
  label: string;
  color: string;
  gradientColors: [string, string, string];
  onlinePayments: boolean;
  offlinePayments: boolean;
  dailyLimit: string;
  monthlyLimit: string;
  createdAt: string;
  pin: string;
}

interface CardTransaction {
  id: string;
  merchant: string;
  amount: number;
  date: string;
  type: 'debit' | 'credit';
  status: 'completed' | 'pending' | 'declined';
  cardId: string;
  category: string;
}

const INITIAL_CARDS: VirtualCard[] = [
  {
    id: '1',
    cardNumber: '4532 8901 2345 6789',
    lastFour: '6789',
    expiry: '12/28',
    cvv: '432',
    holderName: 'EMMA PAUL',
    billingAddress: '15 Marina Road, Lagos, Nigeria',
    balance: 1250.00,
    status: 'active',
    type: 'VISA',
    label: 'Primary Card',
    color: '#1A1A2E',
    gradientColors: ['#1A1A2E', '#16213E', '#0F3460'],
    onlinePayments: true,
    offlinePayments: false,
    dailyLimit: '2000',
    monthlyLimit: '10000',
    createdAt: 'Jan 15, 2026',
    pin: '1234',
  },
  {
    id: '2',
    cardNumber: '5412 7534 8901 3456',
    lastFour: '3456',
    expiry: '06/29',
    cvv: '891',
    holderName: 'EMMA PAUL',
    billingAddress: '15 Marina Road, Lagos, Nigeria',
    balance: 450.00,
    status: 'active',
    type: 'Mastercard',
    label: 'Shopping Card',
    color: '#16213E',
    gradientColors: ['#0A2647', '#144272', '#205295'],
    onlinePayments: true,
    offlinePayments: true,
    dailyLimit: '1000',
    monthlyLimit: '5000',
    createdAt: 'Feb 01, 2026',
    pin: '5678',
  },
];

const CARD_TRANSACTIONS: CardTransaction[] = [
  { id: '1', merchant: 'Netflix Subscription', amount: 15.99, date: 'Feb 20, 2026', type: 'debit', status: 'completed', cardId: '1', category: 'Entertainment' },
  { id: '2', merchant: 'Card Funding', amount: 500.00, date: 'Feb 19, 2026', type: 'credit', status: 'completed', cardId: '1', category: 'Funding' },
  { id: '3', merchant: 'Amazon.com', amount: 89.50, date: 'Feb 18, 2026', type: 'debit', status: 'completed', cardId: '1', category: 'Shopping' },
  { id: '4', merchant: 'Spotify Premium', amount: 9.99, date: 'Feb 17, 2026', type: 'debit', status: 'completed', cardId: '2', category: 'Entertainment' },
  { id: '5', merchant: 'Uber Trip', amount: 24.30, date: 'Feb 16, 2026', type: 'debit', status: 'declined', cardId: '1', category: 'Transport' },
  { id: '6', merchant: 'Card Funding', amount: 750.00, date: 'Feb 15, 2026', type: 'credit', status: 'completed', cardId: '2', category: 'Funding' },
  { id: '7', merchant: 'Apple Store', amount: 129.99, date: 'Feb 14, 2026', type: 'debit', status: 'completed', cardId: '2', category: 'Shopping' },
  { id: '8', merchant: 'Google Cloud', amount: 46.20, date: 'Feb 13, 2026', type: 'debit', status: 'completed', cardId: '1', category: 'Services' },
  { id: '9', merchant: 'Withdrawal to Wallet', amount: 200.00, date: 'Feb 12, 2026', type: 'debit', status: 'completed', cardId: '1', category: 'Withdrawal' },
];

const CARD_GRADIENTS: [string, string, string][] = [
  ['#1A1A2E', '#16213E', '#0F3460'],
  ['#0A2647', '#144272', '#205295'],
  ['#1B1A2E', '#2C1654', '#3D1E7C'],
  ['#0D1B2A', '#1B263B', '#415A77'],
  ['#2D0035', '#510C5E', '#7B2D8E'],
  ['#1A2332', '#2C3E50', '#34495E'],
];

const CARD_TYPES: ('VISA' | 'Mastercard')[] = ['VISA', 'Mastercard'];

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function CardsTab() {
  return CARDS_COMING_SOON ? <CardsComingSoon /> : <CardsScreen />;
}

function CardsScreen() {
  const { colors, formatAmount, currency } = useTheme();
  const { hasAcceptedCardTerms, isVerified } = useAuth();
  const { platformStatus } = useRemoteConfig();
  const { isEnabled, ensureAccess } = useFeatureAccess();
  const cardsBlocked = !isEnabled('cardsEnabled');
  const insets = useSafeAreaInsets();
  const router = useRouter();

  useEffect(() => {
    if (cardsBlocked) {
      ensureAccess('cardsEnabled', { onDismiss: () => router.back() });
      return;
    }
    if (!isVerified) {
      Alert.alert(
        'Verification Required',
        'Complete identity verification to access virtual cards.',
        [
          { text: 'Cancel', style: 'cancel', onPress: () => router.back() },
          { text: 'Verify Now', onPress: () => router.push('/kyc-verification/verification' as any) },
        ]
      );
    } else if (!hasAcceptedCardTerms) {
      router.push('/card-creation' as any);
    }
  }, [hasAcceptedCardTerms, isVerified, router, cardsBlocked, ensureAccess]);

  const [cards, setCards] = useState<VirtualCard[]>(INITIAL_CARDS);
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [showDetails, setShowDetails] = useState(false);
  const [showFundModal, setShowFundModal] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [showLimitsModal, setShowLimitsModal] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [showTxDetailModal, setShowTxDetailModal] = useState(false);
  const [showCardDetailsModal, setShowCardDetailsModal] = useState(false);
  const [selectedTx, setSelectedTx] = useState<CardTransaction | null>(null);
  const [showCardDetailsCvv, setShowCardDetailsCvv] = useState(false);
  const [showCardDetailsNumber, setShowCardDetailsNumber] = useState(false);
  const [fundAmount, setFundAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [activeTab, setActiveTab] = useState<'details' | 'transactions'>('details');
  const [newCardLabel, setNewCardLabel] = useState('');
  const [newCardType, setNewCardType] = useState<'VISA' | 'Mastercard'>('VISA');
  const [newCardColor, setNewCardColor] = useState(0);
  const [newCardBillingAddress, setNewCardBillingAddress] = useState('15 Marina Road, Lagos, Nigeria');
  const [initialFundAmount, setInitialFundAmount] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinStep, setPinStep] = useState<'view' | 'change' | 'confirm'>('view');
  const [showPin, setShowPin] = useState(false);

  const cardShineAnim = useRef(new Animated.Value(0)).current;
  const cardScaleAnim = useRef(new Animated.Value(1)).current;
  const flatListRef = useRef<FlatList>(null);
  const CARD_WIDTH = SCREEN_WIDTH - 60;
  const CARD_MARGIN = 12;
  const CARD_SLOT_WIDTH = CARD_WIDTH + CARD_MARGIN;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(cardShineAnim, { toValue: 1, duration: 3000, useNativeDriver: true }),
        Animated.timing(cardShineAnim, { toValue: 0, duration: 3000, useNativeDriver: true }),
      ])
    ).start();
  }, [cardShineAnim]);

  const activeCard = cards[activeCardIndex] || cards[0];
  const cardTransactions = CARD_TRANSACTIONS.filter(tx => tx.cardId === activeCard?.id);

  const copyToClipboard = useCallback(async (text: string, label: string) => {
    await Clipboard.setStringAsync(text);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Copied', `${label} copied to clipboard`);
  }, []);

  const FUND_FEE_PERCENT = 1.5;
  const WITHDRAW_FEE_PERCENT = 1.0;
  const CARD_CREATION_FEE_USD = 5;

  const [walletBalanceLocal, setWalletBalanceLocal] = useState<number>(125000);
  const FUND_MIN_LOCAL = platformStatus.cardFundMin;
  const FUND_MAX_LOCAL = platformStatus.cardFundMax;
  const WITHDRAW_MIN_USD = platformStatus.cardWithdrawMin;
  const WITHDRAW_MAX_USD = platformStatus.cardWithdrawMax;

  const cardCreationFeeLocal = CARD_CREATION_FEE_USD * currency.rate;
  const [showCardManager, setShowCardManager] = useState(false);

  const fundLocalAmount = parseFloat(fundAmount) || 0;
  const toUsd = (local: number) => (currency.rate > 0 ? local / currency.rate : 0);
  const fundUsdAmount = toUsd(fundLocalAmount);
  const WALLET_BALANCE_LOCAL = walletBalanceLocal;
  const fundFee = fundUsdAmount * (FUND_FEE_PERCENT / 100);
  const fundNetUsd = fundUsdAmount - fundFee;

  const withdrawUsdAmount = parseFloat(withdrawAmount) || 0;
  const withdrawFee = withdrawUsdAmount * (WITHDRAW_FEE_PERCENT / 100);
  const withdrawNetUsd = withdrawUsdAmount - withdrawFee;
  const withdrawLocalEquiv = withdrawNetUsd * currency.rate;

  const formatLocalCurrency = useCallback((amount: number): string => {
    return `${currency.symbol}${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }, [currency]);

  const formatUsd = useCallback((amount: number): string => {
    return `${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }, []);

  const handleFundCard = useCallback(() => {
    if (fundLocalAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount.');
      return;
    }
    if (fundLocalAmount < FUND_MIN_LOCAL) {
      Alert.alert('Below Minimum', `Minimum funding amount is ${currency.symbol}${FUND_MIN_LOCAL.toLocaleString()}.`);
      return;
    }
    if (fundLocalAmount > FUND_MAX_LOCAL) {
      Alert.alert('Exceeds Maximum', `Maximum funding amount is ${currency.symbol}${FUND_MAX_LOCAL.toLocaleString()}.`);
      return;
    }
    if (fundLocalAmount > walletBalanceLocal) {
      Alert.alert('Insufficient Wallet Balance', `Your TCX Wallet balance is ${currency.symbol}${walletBalanceLocal.toLocaleString()}.`);
      return;
    }
    if (fundNetUsd <= 0) {
      Alert.alert('Amount Too Low', 'Amount is too low after fees.');
      return;
    }
    const details = JSON.stringify([
      { label: 'Card', value: `${activeCard.type} ****${activeCard.lastFour}` },
      { label: 'You Pay', value: formatLocalCurrency(fundLocalAmount), highlight: true },
      { label: 'Conversion Rate', value: `1 USD = ${currency.symbol}${currency.rate.toLocaleString()}` },
      { label: 'Amount in USD', value: formatUsd(fundUsdAmount) },
      { label: `Fee (${FUND_FEE_PERCENT}%)`, value: formatUsd(fundFee) },
      { label: 'Card Receives', value: formatUsd(fundNetUsd), highlight: true },
      { label: 'Source', value: 'TCX WALLET (Fiat)' },
    ]);
    setShowFundModal(false);
    setFundAmount('');
    setWalletBalanceLocal(prev => prev - fundLocalAmount);
    const updated = [...cards];
    updated[activeCardIndex] = { ...activeCard, balance: activeCard.balance + fundNetUsd };
    setCards(updated);
    router.push({
      pathname: '/transaction/transaction-success' as any,
      params: {
        type: 'card-fund',
        title: 'Card Funded!',
        subtitle: `${activeCard.type} ****${activeCard.lastFour}`,
        amount: `+${formatUsd(fundNetUsd)}`,
        details,
      },
    });
  }, [fundLocalAmount, fundNetUsd, fundUsdAmount, fundFee, formatLocalCurrency, formatUsd, activeCard, cards, activeCardIndex, router, currency, FUND_FEE_PERCENT, FUND_MIN_LOCAL, FUND_MAX_LOCAL, walletBalanceLocal]);

  const handleWithdrawFromCard = useCallback(() => {
    if (withdrawUsdAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount.');
      return;
    }
    if (withdrawUsdAmount < WITHDRAW_MIN_USD) {
      Alert.alert('Below Minimum', `Minimum withdrawal is ${WITHDRAW_MIN_USD.toFixed(2)}.`);
      return;
    }
    if (withdrawUsdAmount > WITHDRAW_MAX_USD) {
      Alert.alert('Exceeds Maximum', `Maximum withdrawal is ${WITHDRAW_MAX_USD.toLocaleString()}.`);
      return;
    }
    if (withdrawUsdAmount > activeCard.balance) {
      Alert.alert('Insufficient Balance', `Card balance is only ${formatUsd(activeCard.balance)}.`);
      return;
    }
    if (withdrawNetUsd <= 0) {
      Alert.alert('Amount Too Low', 'Amount is too low after fees.');
      return;
    }
    const details = JSON.stringify([
      { label: 'Card', value: `${activeCard.type} ****${activeCard.lastFour}` },
      { label: 'Withdraw Amount', value: `$${formatUsd(withdrawUsdAmount)}`, highlight: true },
      { label: `Fee (${WITHDRAW_FEE_PERCENT}%)`, value: `$${formatUsd(withdrawFee)}` },
      { label: 'You Receive (USD)', value: `$${formatUsd(withdrawNetUsd)}` },
      { label: 'You Receive (Local)', value: formatLocalCurrency(withdrawLocalEquiv), highlight: true },
      { label: 'Destination', value: 'TCX WALLET (Fiat)' },
    ]);
    setShowWithdrawModal(false);
    setWithdrawAmount('');
    const updated = [...cards];
    updated[activeCardIndex] = { ...activeCard, balance: activeCard.balance - withdrawUsdAmount };
    setCards(updated);
    router.push({
      pathname: '/transaction/transaction-success' as any,
      params: {
        type: 'card-withdraw',
        title: 'Withdrawal Complete!',
        subtitle: `${activeCard.type} ****${activeCard.lastFour}`,
        amount: `-$${formatUsd(withdrawUsdAmount)}`,
        details,
      },
    });
  }, [withdrawUsdAmount, withdrawNetUsd, withdrawFee, withdrawLocalEquiv, formatLocalCurrency, formatUsd, activeCard, cards, activeCardIndex, router, currency, WITHDRAW_FEE_PERCENT, WITHDRAW_MIN_USD, WITHDRAW_MAX_USD]);

  const handleFreezeCard = useCallback(() => {
    if (activeCard.status === 'active') {
      Alert.alert('Freeze Card', 'Are you sure you want to freeze this card? All transactions will be blocked.', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Freeze',
          style: 'destructive',
          onPress: () => {
            const updated = [...cards];
            updated[activeCardIndex] = { ...activeCard, status: 'frozen' };
            setCards(updated);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          },
        },
      ]);
    } else if (activeCard.status === 'frozen') {
      const updated = [...cards];
      updated[activeCardIndex] = { ...activeCard, status: 'active' };
      setCards(updated);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, [activeCard, cards, activeCardIndex]);

  const handleToggleOnline = useCallback((value: boolean) => {
    const updated = [...cards];
    updated[activeCardIndex] = { ...activeCard, onlinePayments: value };
    setCards(updated);
  }, [activeCard, cards, activeCardIndex]);

  const handleToggleOffline = useCallback((value: boolean) => {
    const updated = [...cards];
    updated[activeCardIndex] = { ...activeCard, offlinePayments: value };
    setCards(updated);
  }, [activeCard, cards, activeCardIndex]);

  const handleToggleCardLock = useCallback((cardIndex: number) => {
    const card = cards[cardIndex];
    if (!card) return;
    const newStatus = card.status === 'active' ? 'frozen' : 'active';
    const action = newStatus === 'frozen' ? 'freeze' : 'unfreeze';
    Alert.alert(
      `${newStatus === 'frozen' ? 'Freeze' : 'Unfreeze'} Card`,
      `Are you sure you want to ${action} ${card.label} (****${card.lastFour})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: newStatus === 'frozen' ? 'Freeze' : 'Unfreeze',
          style: newStatus === 'frozen' ? 'destructive' : 'default',
          onPress: () => {
            const updated = [...cards];
            updated[cardIndex] = { ...card, status: newStatus };
            setCards(updated);
            Haptics.notificationAsync(
              newStatus === 'frozen'
                ? Haptics.NotificationFeedbackType.Warning
                : Haptics.NotificationFeedbackType.Success
            );
          },
        },
      ]
    );
  }, [cards]);

  const handleSaveLimits = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Saved', 'Spending limits updated successfully.');
    setShowLimitsModal(false);
  }, []);

  const handleChangePin = useCallback(() => {
    if (newPin.length !== 4) {
      Alert.alert('Invalid PIN', 'PIN must be 4 digits.');
      return;
    }
    if (newPin !== confirmPin) {
      Alert.alert('PIN Mismatch', 'PINs do not match. Please try again.');
      setConfirmPin('');
      setPinStep('change');
      return;
    }
    const updated = [...cards];
    updated[activeCardIndex] = { ...activeCard, pin: newPin };
    setCards(updated);
    setNewPin('');
    setConfirmPin('');
    setPinStep('view');
    setShowPinModal(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('PIN Changed', 'Your card PIN has been updated successfully.');
  }, [newPin, confirmPin, activeCard, cards, activeCardIndex]);

  const handleRequestCard = useCallback(() => {
    if (!newCardLabel.trim()) {
      Alert.alert('Card Label', 'Please enter a label for your new card.');
      return;
    }
    if (!newCardBillingAddress.trim()) {
      Alert.alert('Billing Address', 'Please enter a billing address.');
      return;
    }
    if (!agreeTerms) {
      Alert.alert('Terms Required', 'Please agree to the terms and conditions.');
      return;
    }
    if (cards.length >= 5) {
      Alert.alert('Limit Reached', 'You can have a maximum of 5 virtual cards.');
      return;
    }
    const initialLocalNum = parseFloat(initialFundAmount) || 0;
    const totalLocalCost = cardCreationFeeLocal + initialLocalNum;
    if (totalLocalCost > walletBalanceLocal) {
      Alert.alert('Insufficient Balance', `You need ${currency.symbol}${totalLocalCost.toLocaleString('en-US', { minimumFractionDigits: 2 })} but your TCX Wallet balance is ${currency.symbol}${walletBalanceLocal.toLocaleString('en-US', { minimumFractionDigits: 2 })}.\n\nCard creation fee: ${currency.symbol}${cardCreationFeeLocal.toLocaleString('en-US', { minimumFractionDigits: 2 })} (${CARD_CREATION_FEE_USD.toFixed(2)})`);
      return;
    }
    const lastFour = Math.random().toString().slice(2, 6);
    const initialUsd = toUsd(initialLocalNum);
    const newCard: VirtualCard = {
      id: `${Date.now()}`,
      cardNumber: `${newCardType === 'VISA' ? '4' : '5'}${Math.random().toString().slice(2, 5)} ${Math.random().toString().slice(2, 6)} ${Math.random().toString().slice(2, 6)} ${lastFour}`,
      lastFour,
      expiry: '02/30',
      cvv: Math.random().toString().slice(2, 5),
      holderName: 'EMMA PAUL',
      billingAddress: newCardBillingAddress.trim(),
      balance: initialUsd > 0 ? initialUsd : 0,
      status: 'active',
      type: newCardType,
      label: newCardLabel.trim(),
      color: CARD_GRADIENTS[newCardColor % CARD_GRADIENTS.length][0],
      gradientColors: CARD_GRADIENTS[newCardColor % CARD_GRADIENTS.length],
      onlinePayments: true,
      offlinePayments: false,
      dailyLimit: '2000',
      monthlyLimit: '10000',
      createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      pin: '0000',
    };
    setWalletBalanceLocal(prev => prev - totalLocalCost);
    setCards(prev => [...prev, newCard]);
    setActiveCardIndex(cards.length);
    setNewCardLabel('');
    setNewCardBillingAddress('15 Marina Road, Lagos, Nigeria');
    setInitialFundAmount('');
    setAgreeTerms(false);
    setNewCardColor(0);
    setShowRequestModal(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const details = JSON.stringify([
      { label: 'Card Type', value: `${newCardType} Virtual Card` },
      { label: 'Card Label', value: newCardLabel.trim() },
      { label: 'Creation Fee', value: `${CARD_CREATION_FEE_USD.toFixed(2)} (${currency.symbol}${cardCreationFeeLocal.toLocaleString('en-US', { minimumFractionDigits: 2 })})`, highlight: true },
      ...(initialUsd > 0 ? [{ label: 'Initial Funding', value: `${initialUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` }] : []),
      { label: 'Total Deducted', value: `${currency.symbol}${totalLocalCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, highlight: true },
      { label: 'Source', value: 'TCX WALLET (Fiat)' },
    ]);
    router.push({
      pathname: '/transaction/transaction-success' as any,
      params: {
        type: 'card-create',
        title: 'Card Created!',
        subtitle: `${newCardType} ****${lastFour}`,
        amount: `-${currency.symbol}${totalLocalCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
        details,
      },
    });
  }, [newCardLabel, newCardType, cards, newCardBillingAddress, agreeTerms, initialFundAmount, currency, newCardColor, formatUsd, walletBalanceLocal, cardCreationFeeLocal, router, CARD_CREATION_FEE_USD]);

  const handleCloseCard = useCallback(() => {
    if (activeCard.balance > 0) {
      Alert.alert(
        'Close Card',
        `This card has a balance of $${formatUsd(activeCard.balance)}. The balance will be returned to your TCX Wallet. Continue?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Close Card',
            style: 'destructive',
            onPress: () => {
              const updated = cards.filter((_, i) => i !== activeCardIndex);
              setCards(updated);
              setActiveCardIndex(Math.max(0, activeCardIndex - 1));
              setShowCloseModal(false);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
              Alert.alert('Card Closed', `Card ****${activeCard.lastFour} has been closed. Balance returned to your TCX Wallet.`);
            },
          },
        ]
      );
    } else {
      const updated = cards.filter((_, i) => i !== activeCardIndex);
      setCards(updated);
      setActiveCardIndex(Math.max(0, activeCardIndex - 1));
      setShowCloseModal(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      Alert.alert('Card Closed', `Card ****${activeCard.lastFour} has been permanently closed.`);
    }
  }, [activeCard, cards, activeCardIndex, formatUsd]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return colors.success;
      case 'pending': return colors.warning;
      case 'declined': return colors.danger;
      default: return colors.textMuted;
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Entertainment': return '🎬';
      case 'Shopping': return '🛍️';
      case 'Transport': return '🚗';
      case 'Services': return '☁️';
      case 'Funding': return '💰';
      case 'Withdrawal': return '🏦';
      default: return '💳';
    }
  };

  const handleUpdateLimit = useCallback((field: 'dailyLimit' | 'monthlyLimit', value: string) => {
    const updated = [...cards];
    updated[activeCardIndex] = { ...activeCard, [field]: value };
    setCards(updated);
  }, [activeCard, cards, activeCardIndex]);

  const handleCardPress = useCallback(() => {
    Animated.sequence([
      Animated.timing(cardScaleAnim, { toValue: 0.97, duration: 80, useNativeDriver: true }),
      Animated.timing(cardScaleAnim, { toValue: 1, duration: 120, useNativeDriver: true }),
    ]).start();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowDetails(!showDetails);
  }, [showDetails, cardScaleAnim]);

  const handleOpenTxDetail = useCallback((tx: CardTransaction) => {
    setSelectedTx(tx);
    setShowTxDetailModal(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const shineTranslate = cardShineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-200, SCREEN_WIDTH + 200],
  });

  function renderCardVisual(card: VirtualCard, index: number, isCarousel: boolean) {
    const isFrozen = card.status === 'frozen';
    const isActive = index === activeCardIndex;
    const cardWidth = isCarousel ? CARD_WIDTH : SCREEN_WIDTH - 80;

    return (
      <Animated.View
        key={card.id}
        style={[
          {
            width: cardWidth,
            marginRight: isCarousel ? CARD_MARGIN : 0,
            transform: isActive && isCarousel ? [{ scale: cardScaleAnim }] : [],
          },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.95}
          onPress={isCarousel ? handleCardPress : undefined}
          style={styles.cardTouchable}
        >
          <LinearGradient
            colors={isFrozen ? ['#2B3139', '#374151', '#2B3139'] : card.gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.card]}
          >
            {isFrozen && (
              <View style={styles.frozenOverlay}>
                <Snowflake size={14} color="#64B5F6" />
                <Text style={styles.frozenText}>FROZEN</Text>
              </View>
            )}

            <Animated.View
              style={[
                styles.cardShine,
                {
                  transform: [{ translateX: shineTranslate }],
                  opacity: isFrozen ? 0 : 0.08,
                },
              ]}
            />

            <View style={styles.cardTopRow}>
              <View>
                <Text style={styles.cardBrand}>TENCOINX</Text>
                <View style={[styles.cardLabelBadge, { backgroundColor: 'rgba(255,255,255,0.1)' }]}>
                  <Text style={styles.cardLabelText}>{card.label}</Text>
                </View>
              </View>
              <View style={styles.cardTopRight}>
                <View style={styles.nfcIcon}>
                  <Wifi size={16} color="rgba(255,255,255,0.5)" />
                </View>
                <Text style={styles.cardType}>{card.type}</Text>
              </View>
            </View>

            <View style={styles.cardChipRow}>
              <View style={styles.chipOuter}>
                <LinearGradient
                  colors={['#D4AF37', '#F5D76E', '#D4AF37']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.chipInner}
                >
                  <View style={styles.chipLines}>
                    <View style={styles.chipLineH} />
                    <View style={styles.chipLineV} />
                  </View>
                </LinearGradient>
              </View>
              <View style={styles.contactlessIcon}>
                <View style={[styles.contactlessArc, styles.contactlessArc1]} />
                <View style={[styles.contactlessArc, styles.contactlessArc2]} />
                <View style={[styles.contactlessArc, styles.contactlessArc3]} />
              </View>
            </View>

            <Text style={styles.cardNumber}>
              {showDetails && isActive && isCarousel ? card.cardNumber : `•••• •••• •••• ${card.lastFour}`}
            </Text>

            <View style={styles.cardBottomRow}>
              <View style={styles.cardInfoCol}>
                <Text style={styles.cardDetailLabel}>CARDHOLDER</Text>
                <Text style={styles.cardDetailValue}>{card.holderName}</Text>
              </View>
              <View style={styles.cardInfoCol}>
                <Text style={styles.cardDetailLabel}>VALID THRU</Text>
                <Text style={styles.cardDetailValue}>
                  {showDetails && isActive && isCarousel ? card.expiry : '••/••'}
                </Text>
              </View>
              <View style={styles.cardInfoCol}>
                <Text style={styles.cardDetailLabel}>CVV</Text>
                <Text style={styles.cardDetailValue}>
                  {showDetails && isActive && isCarousel ? card.cvv : '•••'}
                </Text>
              </View>
            </View>

            {showDetails && isActive && isCarousel && (
              <View style={styles.cardBalanceOverlay}>
                <Text style={styles.cardBalanceLabel}>BALANCE</Text>
                <Text style={styles.cardBalanceValue}>${formatUsd(card.balance)}</Text>
              </View>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    );
  }

  function renderRequestModal() {
    const initialLocalNum = parseFloat(initialFundAmount) || 0;
    const initialUsdEquiv = toUsd(initialLocalNum);
    const totalLocalCost = cardCreationFeeLocal + initialLocalNum;
    const hasEnoughBalance = totalLocalCost <= walletBalanceLocal;
    const canCreate = newCardLabel.trim() && agreeTerms && hasEnoughBalance && cards.length < 5;
    return (
      <Modal visible={showRequestModal} animationType="slide" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Request New Card</Text>
              <TouchableOpacity onPress={() => setShowRequestModal(false)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.requestScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.modalBody}>
                <View style={[styles.walletBalanceBanner, { backgroundColor: colors.success + '10', borderColor: colors.success + '25' }]}>
                  <View style={[styles.walletBalanceIcon, { backgroundColor: colors.success + '18' }]}>
                    <DollarSign size={18} color={colors.success} />
                  </View>
                  <View style={styles.walletBalanceInfo}>
                    <Text style={[styles.walletBalanceLabel, { color: colors.textSecondary }]}>TCX Wallet Balance</Text>
                    <Text style={[styles.walletBalanceAmount, { color: colors.success }]}>{formatLocalCurrency(walletBalanceLocal)}</Text>
                  </View>
                </View>

                <View style={[styles.creationFeeBanner, { backgroundColor: colors.primary + '10', borderColor: colors.primary + '25' }]}>
                  <View style={[styles.creationFeeIcon, { backgroundColor: colors.primary + '18' }]}>
                    <CreditCard size={18} color={colors.primary} />
                  </View>
                  <View style={styles.creationFeeInfo}>
                    <Text style={[styles.creationFeeLabel, { color: colors.textSecondary }]}>Card Creation Fee</Text>
                    <Text style={[styles.creationFeeAmount, { color: colors.primary }]}>
                      ${CARD_CREATION_FEE_USD.toFixed(2)} ({currency.symbol}{cardCreationFeeLocal.toLocaleString('en-US', { minimumFractionDigits: 2 })})
                    </Text>
                  </View>
                </View>

                {!hasEnoughBalance && (
                  <View style={[styles.warningBox, { backgroundColor: colors.danger + '12', borderColor: colors.danger + '30' }]}>
                    <AlertTriangle size={16} color={colors.danger} />
                    <Text style={[styles.warningText, { color: colors.danger }]}>
                      Insufficient wallet balance. You need at least {currency.symbol}{totalLocalCost.toLocaleString('en-US', { minimumFractionDigits: 2 })} to create this card.
                    </Text>
                  </View>
                )}

                <View style={{ alignItems: 'center', marginBottom: 20, marginTop: 8 }}>
                  <LinearGradient
                    colors={CARD_GRADIENTS[newCardColor % CARD_GRADIENTS.length]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.requestPreview}
                  >
                    <View style={styles.cardTopRow}>
                      <Text style={styles.cardBrand}>TENCOINX</Text>
                      <Text style={styles.cardType}>{newCardType}</Text>
                    </View>
                    <View style={styles.cardChipRow}>
                      <View style={styles.chipOuter}>
                        <LinearGradient
                          colors={['#D4AF37', '#F5D76E', '#D4AF37']}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={styles.chipInner}
                        >
                          <View style={styles.chipLines}>
                            <View style={styles.chipLineH} />
                            <View style={styles.chipLineV} />
                          </View>
                        </LinearGradient>
                      </View>
                    </View>
                    <Text style={styles.cardNumber}>•••• •••• •••• ••••</Text>
                    <View style={styles.requestPreviewBottom}>
                      <Text style={styles.cardDetailValue}>{newCardLabel || 'Card Label'}</Text>
                      <Text style={styles.cardDetailValue}>EMMA PAUL</Text>
                    </View>
                  </LinearGradient>
                </View>

                <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Card Label *</Text>
                <TextInput
                  style={[styles.modalInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                  placeholder="e.g. Shopping, Travel, Business"
                  placeholderTextColor={colors.textMuted}
                  value={newCardLabel}
                  onChangeText={setNewCardLabel}
                />

                <Text style={[styles.modalLabel, { color: colors.textSecondary, marginTop: 16 }]}>Card Network</Text>
                <View style={styles.typeRow}>
                  {CARD_TYPES.map(t => (
                    <TouchableOpacity
                      key={t}
                      style={[
                        styles.typeBtn,
                        {
                          backgroundColor: newCardType === t ? colors.primary + '20' : colors.surface,
                          borderColor: newCardType === t ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => setNewCardType(t)}
                    >
                      <Text style={[styles.typeBtnText, { color: newCardType === t ? colors.primary : colors.textSecondary }]}>{t}</Text>
                      {newCardType === t && <CheckCircle size={16} color={colors.primary} />}
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Card Style</Text>
                <View style={styles.colorRow}>
                  {CARD_GRADIENTS.map((g, i) => (
                    <TouchableOpacity
                      key={i}
                      style={[styles.colorDot, { borderColor: newCardColor === i ? colors.primary : 'transparent' }]}
                      onPress={() => setNewCardColor(i)}
                    >
                      <LinearGradient
                        colors={g}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.colorDotInner}
                      />
                      {newCardColor === i && (
                        <View style={styles.colorDotCheck}>
                          <CheckCircle size={12} color="#FFF" />
                        </View>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={[styles.modalLabel, { color: colors.textSecondary, marginTop: 16 }]}>Billing Address *</Text>
                <TextInput
                  style={[styles.modalInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                  placeholder="Enter billing address"
                  placeholderTextColor={colors.textMuted}
                  value={newCardBillingAddress}
                  onChangeText={setNewCardBillingAddress}
                />

                <Text style={[styles.modalLabel, { color: colors.textSecondary, marginTop: 16 }]}>Initial Fund Amount ({currency.code}) - Optional</Text>
                <View style={[styles.fundInputRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.modalCurrency, { color: colors.primary }]}>{currency.symbol}</Text>
                  <TextInput
                    style={[styles.modalInputText, { color: colors.text }]}
                    placeholder="0.00"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="decimal-pad"
                    value={initialFundAmount}
                    onChangeText={setInitialFundAmount}
                  />
                </View>
                {initialLocalNum > 0 && currency.code !== 'USD' && (
                  <Text style={[styles.conversionHint, { color: colors.info }]}>
                    ≈ ${initialUsdEquiv.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD will be added to card
                  </Text>
                )}

                <View style={[styles.requestInfo, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: 16 }]}>
                  {[
                    { label: 'Creation Fee', value: `${CARD_CREATION_FEE_USD.toFixed(2)} (${currency.symbol}${cardCreationFeeLocal.toLocaleString('en-US', { minimumFractionDigits: 2 })})`, valueColor: colors.danger },
                    { label: 'Monthly Maintenance', value: `${formatAmount(1.99)}/mo`, valueColor: colors.text },
                    { label: 'Funding Fee', value: '1.5%', valueColor: colors.warning },
                    { label: 'Withdrawal Fee', value: '1.0%', valueColor: colors.warning },
                    { label: 'Card Currency', value: 'USD', valueColor: colors.text },
                    { label: 'Max Cards Allowed', value: '5', valueColor: colors.text },
                    { label: 'Default Daily Limit', value: '$2,000.00', valueColor: colors.text },
                    { label: 'Default Monthly Limit', value: '$10,000.00', valueColor: colors.text },
                  ].map((item, idx) => (
                    <View key={idx} style={[styles.requestInfoRow, idx > 0 && { borderTopWidth: 0.5, borderTopColor: colors.border }]}>
                      <Text style={[styles.requestInfoLabel, { color: colors.textSecondary }]}>{item.label}</Text>
                      <Text style={[styles.requestInfoValue, { color: item.valueColor }]}>{item.value}</Text>
                    </View>
                  ))}
                </View>

                {totalLocalCost > 0 && (
                  <View style={[styles.conversionBreakdown, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: 12 }]}>
                    {[
                      { label: 'Creation Fee', value: `${currency.symbol}${cardCreationFeeLocal.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: colors.text },
                      ...(initialLocalNum > 0 ? [{ label: 'Initial Funding', value: `${currency.symbol}${initialLocalNum.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: colors.text }] : []),
                      { label: 'Total Deducted', value: `${currency.symbol}${totalLocalCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: colors.primary, bold: true },
                      { label: 'Remaining Balance', value: `${currency.symbol}${Math.max(0, walletBalanceLocal - totalLocalCost).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: hasEnoughBalance ? colors.success : colors.danger, bold: true },
                    ].map((item, idx, arr) => (
                      <View key={idx} style={[styles.conversionRow, idx < arr.length - 1 && { borderBottomWidth: 0.5, borderBottomColor: colors.border }]}>
                        <Text style={[('bold' in item && item.bold) ? styles.conversionLabelBold : styles.conversionLabel, { color: ('bold' in item && item.bold) ? colors.text : colors.textSecondary }]}>{item.label}</Text>
                        <Text style={[('bold' in item && item.bold) ? styles.conversionValueBold : styles.conversionValue, { color: item.color }]}>{item.value}</Text>
                      </View>
                    ))}
                  </View>
                )}

                <TouchableOpacity style={styles.termsRow} onPress={() => setAgreeTerms(!agreeTerms)}>
                  <View style={[styles.checkbox, { borderColor: agreeTerms ? colors.primary : colors.border, backgroundColor: agreeTerms ? colors.primary : 'transparent' }]}>
                    {agreeTerms && <CheckCircle size={14} color="#FFF" />}
                  </View>
                  <Text style={[styles.termsText, { color: colors.textSecondary }]}>
                    I agree to the Virtual Card Terms & Conditions and authorize TENCOINX to deduct ${currency.symbol}{cardCreationFeeLocal.toLocaleString('en-US', { minimumFractionDigits: 2 })} ($5.00) from my wallet.
                  </Text>
                </TouchableOpacity>

                <View style={[styles.warningBox, { backgroundColor: colors.warning + '12', borderColor: colors.warning + '30' }]}>
                  <AlertTriangle size={16} color={colors.warning} />
                  <Text style={[styles.warningText, { color: colors.warning }]}>
                    A non-refundable fee of $5.00 will be deducted from your TCX Wallet for card creation. Cards are denominated in USD.
                  </Text>
                </View>

                <TouchableOpacity
                  style={[styles.modalBtn, { backgroundColor: colors.primary, opacity: canCreate ? 1 : 0.5 }]}
                  onPress={handleRequestCard}
                  disabled={!canCreate}
                >
                  <Plus size={20} color="#FFF" />
                  <Text style={styles.modalBtnText}>Create Card — {currency.symbol}{totalLocalCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
                </TouchableOpacity>
                <View style={{ height: 30 }} />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  }

  if (cards.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Virtual Cards</Text>
        </View>
        <View style={styles.emptyState}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.primary + '15' }]}>
            <CreditCard size={48} color={colors.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No Virtual Cards</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Create a virtual card to make online payments, subscribe to services, and more.
          </Text>
          <TouchableOpacity
            style={[styles.createCardBtn, { backgroundColor: colors.primary }]}
            onPress={() => router.push('/card-creation')}
          >
            <Plus size={20} color="#FFF" />
            <Text style={styles.createCardBtnText}>Create Virtual Card</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Virtual Cards</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={() => setShowCardManager(true)}
            style={[styles.manageBtn, { backgroundColor: colors.info + '15' }]}
          >
            <Settings size={14} color={colors.info} />
            <Text style={[styles.manageBtnText, { color: colors.info }]}>Manage</Text>
          </TouchableOpacity>
          <View style={[styles.cardCount, { backgroundColor: colors.primary + '20' }]}>
            <Text style={[styles.cardCountText, { color: colors.primary }]}>{cards.length}/5</Text>
          </View>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll} nestedScrollEnabled>
        <FlatList
          ref={flatListRef}
          data={cards}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => renderCardVisual(item, index, true)}
          onMomentumScrollEnd={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
            const index = Math.round(e.nativeEvent.contentOffset.x / CARD_SLOT_WIDTH);
            const clampedIndex = Math.max(0, Math.min(index, cards.length - 1));
            console.log('[Cards] Scroll ended, offset:', e.nativeEvent.contentOffset.x, 'calculated index:', index, 'clamped:', clampedIndex);
            if (clampedIndex !== activeCardIndex) {
              setActiveCardIndex(clampedIndex);
              setShowDetails(false);
            }
          }}
          contentContainerStyle={styles.cardCarousel}
          snapToInterval={CARD_SLOT_WIDTH}
          decelerationRate="fast"
          snapToAlignment="start"
          nestedScrollEnabled
          getItemLayout={(_, index) => ({
            length: CARD_SLOT_WIDTH,
            offset: CARD_SLOT_WIDTH * index,
            index,
          })}
        />

        <View style={styles.dotsRow}>
          {cards.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  backgroundColor: i === activeCardIndex ? colors.primary : colors.surfaceLight,
                  width: i === activeCardIndex ? 22 : 8,
                },
              ]}
            />
          ))}
        </View>

        <Text style={[styles.tapHint, { color: colors.textMuted }]}>
          {showDetails ? 'Tap card to hide details' : 'Tap card to reveal details'}
        </Text>

        <View style={styles.quickActionRow}>
          {[
            { key: 'fund', icon: Plus, label: 'Fund', color: colors.success, onPress: () => setShowFundModal(true) },
            { key: 'withdraw', icon: ArrowDown, label: 'Withdraw', color: colors.info, onPress: () => setShowWithdrawModal(true) },
            { key: 'freeze', icon: Snowflake, label: activeCard.status === 'frozen' ? 'Unfreeze' : 'Freeze', color: activeCard.status === 'frozen' ? '#64B5F6' : colors.textSecondary, onPress: handleFreezeCard },
            { key: 'copy', icon: Copy, label: 'Copy', color: colors.primary, onPress: () => copyToClipboard(activeCard.cardNumber.replace(/\s/g, ''), 'Card number') },
          ].map(action => {
            const ActionIcon = action.icon;
            return (
              <TouchableOpacity
                key={action.key}
                style={styles.quickActionItem}
                onPress={action.onPress}
                activeOpacity={0.7}
              >
                <View style={[styles.quickActionCircle, { backgroundColor: action.color + '15' }]}>
                  <ActionIcon size={20} color={action.color} />
                </View>
                <Text style={[styles.quickActionLabel, { color: colors.text }]}>{action.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={[styles.balanceCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.balanceCardTop}>
            <View style={[styles.balanceIconWrap, { backgroundColor: colors.primary + '15' }]}>
              <DollarSign size={20} color={colors.primary} />
            </View>
            <View style={styles.balanceTextBlock}>
              <Text style={[styles.balLabel, { color: colors.textSecondary }]}>Card Balance (USD)</Text>
              <Text style={[styles.balAmount, { color: colors.text }]}>${formatUsd(activeCard.balance)}</Text>
            </View>
          </View>
          <View style={[styles.balanceDivider, { backgroundColor: colors.border }]} />
          <View style={styles.balanceStats}>
            <View style={styles.balanceStat}>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>Daily Limit</Text>
              <Text style={[styles.statValue, { color: colors.text }]}>${parseFloat(activeCard.dailyLimit).toLocaleString()}</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.balanceStat}>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>Monthly Limit</Text>
              <Text style={[styles.statValue, { color: colors.text }]}>${parseFloat(activeCard.monthlyLimit).toLocaleString()}</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.balanceStat}>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>Status</Text>
              <View style={[styles.statusDot, { backgroundColor: activeCard.status === 'active' ? colors.success : colors.warning }]} />
            </View>
          </View>
        </View>

        {showDetails && (
          <TouchableOpacity
            style={[styles.addressRow, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => copyToClipboard(activeCard.billingAddress, 'Billing address')}
          >
            <View style={[styles.addressIcon, { backgroundColor: colors.info + '15' }]}>
              <Globe size={18} color={colors.info} />
            </View>
            <View style={styles.addressInfo}>
              <Text style={[styles.addressLabel, { color: colors.textSecondary }]}>Billing Address</Text>
              <Text style={[styles.addressValue, { color: colors.text }]}>{activeCard.billingAddress}</Text>
            </View>
            <Copy size={16} color={colors.textMuted} />
          </TouchableOpacity>
        )}

        <View style={[styles.tabRow, { borderBottomColor: colors.border }]}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'details' && styles.tabActive]}
            onPress={() => setActiveTab('details')}
          >
            <Text style={[styles.tabText, { color: activeTab === 'details' ? colors.primary : colors.textSecondary }]}>Controls</Text>
            {activeTab === 'details' && <View style={[styles.tabIndicator, { backgroundColor: colors.primary }]} />}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'transactions' && styles.tabActive]}
            onPress={() => setActiveTab('transactions')}
          >
            <Text style={[styles.tabText, { color: activeTab === 'transactions' ? colors.primary : colors.textSecondary }]}>Transactions</Text>
            {activeTab === 'transactions' && <View style={[styles.tabIndicator, { backgroundColor: colors.primary }]} />}
          </TouchableOpacity>
        </View>

        {activeTab === 'details' ? (
          <>
            <View style={[styles.controlCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={[styles.controlRow, { borderBottomColor: colors.border }]}>
                <View style={styles.controlLeft}>
                  <View style={[styles.controlIcon, { backgroundColor: activeCard.status === 'active' ? colors.success + '15' : colors.danger + '15' }]}>
                    {activeCard.status === 'active' ? <ShieldCheck size={18} color={colors.success} /> : <Lock size={18} color={colors.danger} />}
                  </View>
                  <View style={styles.controlTextWrap}>
                    <Text style={[styles.controlTitle, { color: colors.text }]}>Card Status</Text>
                    <Text style={[styles.controlSub, { color: colors.textSecondary }]}>
                      {activeCard.status === 'active' ? 'Active & ready to use' : activeCard.status === 'frozen' ? 'Card is frozen' : 'Card is closed'}
                    </Text>
                  </View>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: activeCard.status === 'active' ? colors.success + '15' : colors.warning + '15' }]}>
                  <View style={[styles.statusBadgeDot, { backgroundColor: activeCard.status === 'active' ? colors.success : colors.warning }]} />
                  <Text style={[styles.statusBadgeText, { color: activeCard.status === 'active' ? colors.success : colors.warning }]}>
                    {activeCard.status.toUpperCase()}
                  </Text>
                </View>
              </View>

              <View style={[styles.controlRow, { borderBottomColor: colors.border }]}>
                <View style={styles.controlLeft}>
                  <View style={[styles.controlIcon, { backgroundColor: colors.info + '15' }]}>
                    <Wifi size={18} color={colors.info} />
                  </View>
                  <View style={styles.controlTextWrap}>
                    <Text style={[styles.controlTitle, { color: colors.text }]}>Online Payments</Text>
                    <Text style={[styles.controlSub, { color: colors.textSecondary }]}>E-commerce & subscriptions</Text>
                  </View>
                </View>
                <Switch
                  value={activeCard.onlinePayments}
                  onValueChange={handleToggleOnline}
                  trackColor={{ false: colors.surfaceLight, true: colors.primary + '50' }}
                  thumbColor={activeCard.onlinePayments ? colors.primary : colors.textMuted}
                  disabled={activeCard.status !== 'active'}
                />
              </View>

              <View style={styles.controlRowLast}>
                <View style={styles.controlLeft}>
                  <View style={[styles.controlIcon, { backgroundColor: colors.warning + '15' }]}>
                    <WifiOff size={18} color={colors.warning} />
                  </View>
                  <View style={styles.controlTextWrap}>
                    <Text style={[styles.controlTitle, { color: colors.text }]}>Offline POS</Text>
                    <Text style={[styles.controlSub, { color: colors.textSecondary }]}>Point of sale terminals</Text>
                  </View>
                </View>
                <Switch
                  value={activeCard.offlinePayments}
                  onValueChange={handleToggleOffline}
                  trackColor={{ false: colors.surfaceLight, true: colors.primary + '50' }}
                  thumbColor={activeCard.offlinePayments ? colors.primary : colors.textMuted}
                  disabled={activeCard.status !== 'active'}
                />
              </View>
            </View>

            <View style={styles.menuGrid}>
              <TouchableOpacity
                style={[styles.menuGridItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() => setShowLimitsModal(true)}
              >
                <View style={[styles.menuGridIcon, { backgroundColor: colors.primary + '15' }]}>
                  <Settings size={20} color={colors.primary} />
                </View>
                <Text style={[styles.menuGridTitle, { color: colors.text }]}>Limits</Text>
                <Text style={[styles.menuGridSub, { color: colors.textMuted }]}>Set spending caps</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.menuGridItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() => {
                  setPinStep('view');
                  setShowPin(false);
                  setPinInput('');
                  setNewPin('');
                  setConfirmPin('');
                  setShowPinModal(true);
                }}
              >
                <View style={[styles.menuGridIcon, { backgroundColor: colors.warning + '15' }]}>
                  <KeyRound size={20} color={colors.warning} />
                </View>
                <Text style={[styles.menuGridTitle, { color: colors.text }]}>Card PIN</Text>
                <Text style={[styles.menuGridSub, { color: colors.textMuted }]}>View or change</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.menuGridItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() => {
                  setShowCardDetailsCvv(false);
                  setShowCardDetailsNumber(false);
                  setShowCardDetailsModal(true);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
              >
                <View style={[styles.menuGridIcon, { backgroundColor: colors.info + '15' }]}>
                  <Receipt size={20} color={colors.info} />
                </View>
                <Text style={[styles.menuGridTitle, { color: colors.text }]}>Details</Text>
                <Text style={[styles.menuGridSub, { color: colors.textMuted }]}>Card information</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.menuGridItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() => {
                  Alert.alert('Security', 'Your virtual card is protected by:\n\n• 3D Secure authentication\n• Real-time fraud monitoring\n• Instant freeze capability\n• Transaction notifications');
                }}
              >
                <View style={[styles.menuGridIcon, { backgroundColor: colors.success + '15' }]}>
                  <Fingerprint size={20} color={colors.success} />
                </View>
                <Text style={[styles.menuGridTitle, { color: colors.text }]}>Security</Text>
                <Text style={[styles.menuGridSub, { color: colors.textMuted }]}>Protection info</Text>
              </TouchableOpacity>
            </View>

            {cards.length < 5 && (
              <TouchableOpacity
                style={[styles.newCardBtn, { borderColor: colors.primary }]}
                onPress={() => router.push('/card-creation')}
              >
                <Plus size={18} color={colors.primary} />
                <Text style={[styles.newCardText, { color: colors.primary }]}>Request New Virtual Card</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.closeCardBtn, { backgroundColor: colors.danger + '08', borderColor: colors.danger + '25' }]}
              onPress={() => setShowCloseModal(true)}
            >
              <Trash2 size={18} color={colors.danger} />
              <Text style={[styles.closeCardText, { color: colors.danger }]}>Close This Card</Text>
            </TouchableOpacity>
          </>
        ) : (
          <View style={[styles.txList, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {cardTransactions.length === 0 ? (
              <View style={styles.noTxBox}>
                <View style={[styles.noTxIcon, { backgroundColor: colors.surfaceLight }]}>
                  <Receipt size={32} color={colors.textMuted} />
                </View>
                <Text style={[styles.noTxText, { color: colors.textSecondary }]}>No transactions for this card yet</Text>
                <Text style={[styles.noTxSub, { color: colors.textMuted }]}>Transactions will appear here when you use your card</Text>
              </View>
            ) : (
              cardTransactions.map((tx, index) => (
                <TouchableOpacity
                  key={tx.id}
                  style={[
                    styles.txRow,
                    index < cardTransactions.length - 1 && { borderBottomWidth: 0.5, borderBottomColor: colors.border },
                  ]}
                  onPress={() => handleOpenTxDetail(tx)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.txIcon, { backgroundColor: tx.type === 'credit' ? colors.success + '12' : colors.danger + '10' }]}>
                    {tx.type === 'credit' ? (
                      <ArrowDownLeft size={18} color={colors.success} />
                    ) : (
                      <ArrowUpRight size={18} color={colors.danger} />
                    )}
                  </View>
                  <View style={styles.txInfo}>
                    <Text style={[styles.txMerchant, { color: colors.text }]}>{tx.merchant}</Text>
                    <View style={styles.txMeta}>
                      <Text style={[styles.txDate, { color: colors.textSecondary }]}>{tx.date}</Text>
                      <View style={[styles.txCategoryBadge, { backgroundColor: colors.surfaceLight }]}>
                        <Text style={styles.txCategoryEmoji}>{getCategoryIcon(tx.category)}</Text>
                        <Text style={[styles.txCategoryText, { color: colors.textMuted }]}>{tx.category}</Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.txAmountWrap}>
                    <Text style={[styles.txAmount, { color: tx.type === 'credit' ? colors.success : colors.text }]}>
                      {tx.type === 'credit' ? '+' : '-'}${formatUsd(tx.amount)}
                    </Text>
                    <View style={[styles.txStatusDot, { backgroundColor: getStatusColor(tx.status) }]} />
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Fund Modal */}
      <Modal visible={showFundModal} animationType="slide" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Fund Card</Text>
              <TouchableOpacity onPress={() => setShowFundModal(false)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalBody}>
                <View style={[styles.walletBalanceBanner, { backgroundColor: colors.success + '10', borderColor: colors.success + '25' }]}>
                  <View style={[styles.walletBalanceIcon, { backgroundColor: colors.success + '18' }]}>
                    <DollarSign size={18} color={colors.success} />
                  </View>
                  <View style={styles.walletBalanceInfo}>
                    <Text style={[styles.walletBalanceLabel, { color: colors.textSecondary }]}>TCX Wallet Balance</Text>
                    <Text style={[styles.walletBalanceAmount, { color: colors.success }]}>{formatLocalCurrency(WALLET_BALANCE_LOCAL)}</Text>
                  </View>
                </View>

                <View style={[styles.fundCardPreview, { backgroundColor: colors.surfaceLight }]}>
                  <CreditCard size={20} color={colors.primary} />
                  <View style={styles.fundCardInfo}>
                    <Text style={[styles.fundCardName, { color: colors.text }]}>{activeCard.label}</Text>
                    <Text style={[styles.fundCardNum, { color: colors.textSecondary }]}>{activeCard.type} ****{activeCard.lastFour}</Text>
                  </View>
                  <View style={styles.fundCardBalWrap}>
                    <Text style={[styles.fundCardBalLabel, { color: colors.textSecondary }]}>Card Balance</Text>
                    <Text style={[styles.fundCardBal, { color: colors.text }]}>${formatUsd(activeCard.balance)}</Text>
                  </View>
                </View>

                <View style={[styles.rateRow, { backgroundColor: colors.info + '10', borderColor: colors.info + '25' }]}>
                  <Text style={[styles.rateRowText, { color: colors.info }]}>
                    1 USD = {currency.symbol}{currency.rate.toLocaleString('en-US', { minimumFractionDigits: 2 })} {currency.code}
                  </Text>
                </View>

                <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>You Pay ({currency.code})</Text>
                <View style={[styles.fundInputRow, { backgroundColor: colors.surface, borderColor: fundLocalAmount > FUND_MAX_LOCAL || fundLocalAmount > WALLET_BALANCE_LOCAL ? colors.danger : colors.border }]}>
                  <Text style={[styles.modalCurrency, { color: colors.primary }]}>{currency.symbol}</Text>
                  <TextInput
                    style={[styles.modalInputText, { color: colors.text }]}
                    placeholder="0.00"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="decimal-pad"
                    value={fundAmount}
                    onChangeText={setFundAmount}
                  />
                </View>

                <View style={styles.fundLimitHints}>
                  <Text style={[styles.limitHintText, { color: colors.textMuted }]}>Min: {currency.symbol}{FUND_MIN_LOCAL.toLocaleString()}</Text>
                  <Text style={[styles.limitHintText, { color: colors.textMuted }]}>Max: {currency.symbol}{FUND_MAX_LOCAL.toLocaleString()}</Text>
                </View>

                {fundLocalAmount > 0 && fundLocalAmount < FUND_MIN_LOCAL && (
                  <View style={[styles.warningBox, { backgroundColor: colors.warning + '12', borderColor: colors.warning + '30' }]}>
                    <AlertTriangle size={16} color={colors.warning} />
                    <Text style={[styles.warningText, { color: colors.warning }]}>
                      Minimum funding amount is {currency.symbol}{FUND_MIN_LOCAL.toLocaleString()}.
                    </Text>
                  </View>
                )}

                {fundLocalAmount > FUND_MAX_LOCAL && (
                  <View style={[styles.warningBox, { backgroundColor: colors.danger + '12', borderColor: colors.danger + '30' }]}>
                    <AlertTriangle size={16} color={colors.danger} />
                    <Text style={[styles.warningText, { color: colors.danger }]}>
                      Maximum funding amount is {currency.symbol}{FUND_MAX_LOCAL.toLocaleString()}.
                    </Text>
                  </View>
                )}

                {fundLocalAmount > WALLET_BALANCE_LOCAL && (
                  <View style={[styles.warningBox, { backgroundColor: colors.danger + '12', borderColor: colors.danger + '30' }]}>
                    <AlertTriangle size={16} color={colors.danger} />
                    <Text style={[styles.warningText, { color: colors.danger }]}>
                      Insufficient wallet balance. Available: {formatLocalCurrency(WALLET_BALANCE_LOCAL)}
                    </Text>
                  </View>
                )}

                {fundLocalAmount > 0 && (
                  <View style={[styles.conversionBreakdown, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    {[
                      { label: 'You Pay', value: formatLocalCurrency(fundLocalAmount), color: colors.text },
                      { label: 'Converted to USD', value: `$${formatUsd(fundUsdAmount)}`, color: colors.text },
                      { label: `Fee (${FUND_FEE_PERCENT}%)`, value: `-$${formatUsd(fundFee)}`, color: colors.danger },
                      { label: 'Card Receives', value: `$${formatUsd(fundNetUsd)}`, color: colors.success, bold: true },
                    ].map((item, idx) => (
                      <View key={idx} style={[styles.conversionRow, idx < 3 && { borderBottomWidth: 0.5, borderBottomColor: colors.border }]}>
                        <Text style={[item.bold ? styles.conversionLabelBold : styles.conversionLabel, { color: item.bold ? colors.text : colors.textSecondary }]}>{item.label}</Text>
                        <Text style={[item.bold ? styles.conversionValueBold : styles.conversionValue, { color: item.color }]}>{item.value}</Text>
                      </View>
                    ))}
                  </View>
                )}

                <Text style={[styles.modalHint, { color: colors.textSecondary }]}>
                  Funds will be deducted from your TCX Wallet ({currency.code}).
                </Text>

                <TouchableOpacity
                  style={[styles.modalBtn, { backgroundColor: colors.primary, opacity: (fundLocalAmount >= FUND_MIN_LOCAL && fundLocalAmount <= FUND_MAX_LOCAL && fundLocalAmount <= WALLET_BALANCE_LOCAL) ? 1 : 0.5 }]}
                  onPress={handleFundCard}
                  disabled={fundLocalAmount < FUND_MIN_LOCAL || fundLocalAmount > FUND_MAX_LOCAL || fundLocalAmount > WALLET_BALANCE_LOCAL}
                >
                  <Text style={styles.modalBtnText}>
                    {fundLocalAmount > 0 ? `Fund $${formatUsd(fundNetUsd)} USD` : 'Fund Card'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Withdraw Modal */}
      <Modal visible={showWithdrawModal} animationType="slide" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Withdraw from Card</Text>
              <TouchableOpacity onPress={() => setShowWithdrawModal(false)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalBody}>
                <View style={[styles.fundCardPreview, { backgroundColor: colors.surfaceLight }]}>
                  <CreditCard size={20} color={colors.info} />
                  <View style={styles.fundCardInfo}>
                    <Text style={[styles.fundCardName, { color: colors.text }]}>{activeCard.label}</Text>
                    <Text style={[styles.fundCardNum, { color: colors.textSecondary }]}>{activeCard.type} ****{activeCard.lastFour}</Text>
                  </View>
                  <View style={styles.fundCardBalWrap}>
                    <Text style={[styles.fundCardBalLabel, { color: colors.textSecondary }]}>Available</Text>
                    <Text style={[styles.fundCardBal, { color: colors.success }]}>${formatUsd(activeCard.balance)}</Text>
                  </View>
                </View>

                <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Withdraw Amount (USD)</Text>
                <View style={[styles.fundInputRow, { backgroundColor: colors.surface, borderColor: withdrawUsdAmount > WITHDRAW_MAX_USD || withdrawUsdAmount > activeCard.balance ? colors.danger : colors.border }]}>
                  <Text style={[styles.modalCurrency, { color: colors.info }]}>$</Text>
                  <TextInput
                    style={[styles.modalInputText, { color: colors.text }]}
                    placeholder="0.00"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="decimal-pad"
                    value={withdrawAmount}
                    onChangeText={setWithdrawAmount}
                  />
                </View>

                <View style={styles.fundLimitHints}>
                  <Text style={[styles.limitHintText, { color: colors.textMuted }]}>Min: ${WITHDRAW_MIN_USD.toFixed(2)}</Text>
                  <Text style={[styles.limitHintText, { color: colors.textMuted }]}>Max: ${WITHDRAW_MAX_USD.toLocaleString()}</Text>
                </View>

                <TouchableOpacity
                  style={[styles.maxBtn, { backgroundColor: colors.info + '15' }]}
                  onPress={() => setWithdrawAmount(Math.min(activeCard.balance, WITHDRAW_MAX_USD).toFixed(2))}
                >
                  <Text style={[styles.maxBtnText, { color: colors.info }]}>Withdraw Max</Text>
                </TouchableOpacity>

                {withdrawUsdAmount > 0 && withdrawUsdAmount < WITHDRAW_MIN_USD && (
                  <View style={[styles.warningBox, { backgroundColor: colors.warning + '12', borderColor: colors.warning + '30' }]}>
                    <AlertTriangle size={16} color={colors.warning} />
                    <Text style={[styles.warningText, { color: colors.warning }]}>
                      Minimum withdrawal is ${WITHDRAW_MIN_USD.toFixed(2)}.
                    </Text>
                  </View>
                )}

                {withdrawUsdAmount > WITHDRAW_MAX_USD && (
                  <View style={[styles.warningBox, { backgroundColor: colors.danger + '12', borderColor: colors.danger + '30' }]}>
                    <AlertTriangle size={16} color={colors.danger} />
                    <Text style={[styles.warningText, { color: colors.danger }]}>
                      Maximum withdrawal is ${WITHDRAW_MAX_USD.toLocaleString()}.
                    </Text>
                  </View>
                )}

                {withdrawUsdAmount > 0 && (
                  <View style={[styles.conversionBreakdown, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    {[
                      { label: 'Withdraw Amount', value: `$${formatUsd(withdrawUsdAmount)}`, color: colors.text },
                      { label: `Fee (${WITHDRAW_FEE_PERCENT}%)`, value: `-$${formatUsd(withdrawFee)}`, color: colors.danger },
                      { label: 'Net Amount (USD)', value: `$${formatUsd(withdrawNetUsd)}`, color: colors.text },
                      { label: `You Receive (${currency.code})`, value: formatLocalCurrency(withdrawLocalEquiv), color: colors.success, bold: true },
                    ].map((item, idx) => (
                      <View key={idx} style={[styles.conversionRow, idx < 3 && { borderBottomWidth: 0.5, borderBottomColor: colors.border }]}>
                        <Text style={[item.bold ? styles.conversionLabelBold : styles.conversionLabel, { color: item.bold ? colors.text : colors.textSecondary }]}>{item.label}</Text>
                        <Text style={[item.bold ? styles.conversionValueBold : styles.conversionValue, { color: item.color }]}>{item.value}</Text>
                      </View>
                    ))}
                  </View>
                )}

                <Text style={[styles.modalHint, { color: colors.textSecondary }]}>
                  Funds will be sent to your TCX Wallet in {currency.code}.
                </Text>

                {withdrawUsdAmount > activeCard.balance && (
                  <View style={[styles.warningBox, { backgroundColor: colors.danger + '12', borderColor: colors.danger + '30' }]}>
                    <AlertTriangle size={16} color={colors.danger} />
                    <Text style={[styles.warningText, { color: colors.danger }]}>
                      Amount exceeds card balance of ${formatUsd(activeCard.balance)}.
                    </Text>
                  </View>
                )}

                <TouchableOpacity
                  style={[styles.modalBtn, { backgroundColor: colors.info, opacity: (withdrawUsdAmount >= WITHDRAW_MIN_USD && withdrawUsdAmount <= WITHDRAW_MAX_USD && withdrawUsdAmount <= activeCard.balance) ? 1 : 0.5 }]}
                  onPress={handleWithdrawFromCard}
                  disabled={withdrawUsdAmount < WITHDRAW_MIN_USD || withdrawUsdAmount > WITHDRAW_MAX_USD || withdrawUsdAmount > activeCard.balance}
                >
                  <Text style={styles.modalBtnText}>
                    {withdrawUsdAmount > 0 ? `Withdraw $${formatUsd(withdrawUsdAmount)}` : 'Withdraw'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Limits Modal */}
      <Modal visible={showLimitsModal} animationType="slide" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Spending Limits</Text>
              <TouchableOpacity onPress={() => setShowLimitsModal(false)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>Daily Limit (USD)</Text>
              <View style={[styles.fundInputRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.modalCurrency, { color: colors.primary }]}>$</Text>
                <TextInput
                  style={[styles.modalInputText, { color: colors.text }]}
                  placeholder="2000"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="decimal-pad"
                  value={activeCard.dailyLimit}
                  onChangeText={(v) => handleUpdateLimit('dailyLimit', v)}
                />
              </View>
              <Text style={[styles.modalLabel, { color: colors.textSecondary, marginTop: 16 }]}>Monthly Limit (USD)</Text>
              <View style={[styles.fundInputRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.modalCurrency, { color: colors.primary }]}>$</Text>
                <TextInput
                  style={[styles.modalInputText, { color: colors.text }]}
                  placeholder="10000"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="decimal-pad"
                  value={activeCard.monthlyLimit}
                  onChangeText={(v) => handleUpdateLimit('monthlyLimit', v)}
                />
              </View>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: colors.primary, marginTop: 24 }]} onPress={handleSaveLimits}>
                <Text style={styles.modalBtnText}>Save Limits</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* PIN Modal */}
      <Modal visible={showPinModal} animationType="slide" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {pinStep === 'view' ? 'Card PIN' : pinStep === 'change' ? 'New PIN' : 'Confirm PIN'}
              </Text>
              <TouchableOpacity onPress={() => setShowPinModal(false)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              {pinStep === 'view' && (
                <>
                  <View style={[styles.pinDisplay, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <View style={[styles.pinIconWrap, { backgroundColor: colors.warning + '15' }]}>
                      <KeyRound size={28} color={colors.warning} />
                    </View>
                    <Text style={[styles.pinDisplayLabel, { color: colors.textSecondary }]}>Your Card PIN</Text>
                    <View style={styles.pinDotsRow}>
                      {[0, 1, 2, 3].map(i => (
                        <View key={i} style={[styles.pinDigitBox, { backgroundColor: colors.surfaceLight, borderColor: colors.border }]}>
                          <Text style={[styles.pinDigit, { color: colors.text }]}>
                            {showPin ? activeCard.pin[i] : '•'}
                          </Text>
                        </View>
                      ))}
                    </View>
                    <TouchableOpacity
                      style={[styles.pinToggle, { backgroundColor: colors.surfaceLight }]}
                      onPress={() => { setShowPin(!showPin); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                    >
                      {showPin ? <EyeOff size={16} color={colors.textSecondary} /> : <Eye size={16} color={colors.textSecondary} />}
                      <Text style={[styles.pinToggleText, { color: colors.textSecondary }]}>
                        {showPin ? 'Hide PIN' : 'Show PIN'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.warningBox, { backgroundColor: colors.warning + '12', borderColor: colors.warning + '30' }]}>
                    <Shield size={16} color={colors.warning} />
                    <Text style={[styles.warningText, { color: colors.warning }]}>
                      Never share your PIN with anyone. TENCOINX will never ask for your PIN.
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[styles.modalBtn, { backgroundColor: colors.primary }]}
                    onPress={() => { setPinStep('change'); setNewPin(''); setConfirmPin(''); }}
                  >
                    <Text style={styles.modalBtnText}>Change PIN</Text>
                  </TouchableOpacity>
                </>
              )}

              {pinStep === 'change' && (
                <>
                  <Text style={[styles.pinInstructionText, { color: colors.textSecondary }]}>
                    Enter a new 4-digit PIN for your card
                  </Text>
                  <View style={styles.pinInputRow}>
                    {[0, 1, 2, 3].map(i => (
                      <View key={i} style={[styles.pinDigitBox, { backgroundColor: colors.surface, borderColor: newPin.length > i ? colors.primary : colors.border }]}>
                        <Text style={[styles.pinDigit, { color: colors.text }]}>
                          {newPin[i] || ''}
                        </Text>
                      </View>
                    ))}
                  </View>
                  <TextInput
                    style={[styles.hiddenPinInput]}
                    keyboardType="number-pad"
                    maxLength={4}
                    value={newPin}
                    onChangeText={(v) => {
                      setNewPin(v);
                      if (v.length === 4) {
                        setTimeout(() => setPinStep('confirm'), 300);
                      }
                    }}
                    autoFocus
                    secureTextEntry
                  />
                </>
              )}

              {pinStep === 'confirm' && (
                <>
                  <Text style={[styles.pinInstructionText, { color: colors.textSecondary }]}>
                    Confirm your new PIN
                  </Text>
                  <View style={styles.pinInputRow}>
                    {[0, 1, 2, 3].map(i => (
                      <View key={i} style={[styles.pinDigitBox, { backgroundColor: colors.surface, borderColor: confirmPin.length > i ? colors.primary : colors.border }]}>
                        <Text style={[styles.pinDigit, { color: colors.text }]}>
                          {confirmPin[i] || ''}
                        </Text>
                      </View>
                    ))}
                  </View>
                  <TextInput
                    style={[styles.hiddenPinInput]}
                    keyboardType="number-pad"
                    maxLength={4}
                    value={confirmPin}
                    onChangeText={setConfirmPin}
                    autoFocus
                    secureTextEntry
                  />
                  <TouchableOpacity
                    style={[styles.modalBtn, { backgroundColor: colors.primary, opacity: confirmPin.length === 4 ? 1 : 0.5 }]}
                    onPress={handleChangePin}
                    disabled={confirmPin.length !== 4}
                  >
                    <Text style={styles.modalBtnText}>Confirm Change</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Transaction Detail Modal */}
      <Modal visible={showTxDetailModal} animationType="slide" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Transaction Details</Text>
              <TouchableOpacity onPress={() => setShowTxDetailModal(false)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            {selectedTx && (
              <View style={styles.modalBody}>
                <View style={styles.txDetailHeader}>
                  <View style={[styles.txDetailIcon, { backgroundColor: selectedTx.type === 'credit' ? colors.success + '15' : colors.danger + '10' }]}>
                    {selectedTx.type === 'credit' ? (
                      <ArrowDownLeft size={28} color={colors.success} />
                    ) : (
                      <ArrowUpRight size={28} color={colors.danger} />
                    )}
                  </View>
                  <Text style={[styles.txDetailAmount, { color: selectedTx.type === 'credit' ? colors.success : colors.text }]}>
                    {selectedTx.type === 'credit' ? '+' : '-'}${formatUsd(selectedTx.amount)}
                  </Text>
                  <View style={[styles.txDetailStatusBadge, { backgroundColor: getStatusColor(selectedTx.status) + '15' }]}>
                    <View style={[styles.txDetailStatusDot, { backgroundColor: getStatusColor(selectedTx.status) }]} />
                    <Text style={[styles.txDetailStatusText, { color: getStatusColor(selectedTx.status) }]}>{selectedTx.status}</Text>
                  </View>
                </View>

                <View style={[styles.txDetailCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  {[
                    { label: 'Merchant', value: selectedTx.merchant },
                    { label: 'Category', value: `${getCategoryIcon(selectedTx.category)} ${selectedTx.category}` },
                    { label: 'Date', value: selectedTx.date },
                    { label: 'Card', value: `${activeCard.type} ****${activeCard.lastFour}` },
                    { label: 'Transaction ID', value: `TXN-${selectedTx.id.padStart(8, '0')}` },
                    { label: 'Type', value: selectedTx.type === 'credit' ? 'Credit' : 'Debit' },
                  ].map((item, idx) => (
                    <View key={idx} style={[styles.txDetailRow, idx < 5 && { borderBottomWidth: 0.5, borderBottomColor: colors.border }]}>
                      <Text style={[styles.txDetailLabel, { color: colors.textSecondary }]}>{item.label}</Text>
                      <Text style={[styles.txDetailValue, { color: colors.text }]}>{item.value}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {renderRequestModal()}

      {/* Card Details Modal */}
      <Modal visible={showCardDetailsModal} animationType="slide" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Card Details</Text>
              <TouchableOpacity onPress={() => setShowCardDetailsModal(false)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalBody}>
                <View style={{ alignItems: 'center', marginBottom: 20 }}>
                  <LinearGradient
                    colors={activeCard.gradientColors}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.cardDetailsMiniCard}
                  >
                    <Text style={styles.cardDetailsMiniLabel}>{activeCard.label}</Text>
                    <Text style={styles.cardDetailsMiniType}>{activeCard.type}</Text>
                  </LinearGradient>
                </View>

                <View style={[styles.cardDetailsSection, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={[styles.cardDetailsRow, { borderBottomColor: colors.border }]}>
                    <View style={styles.cardDetailsLeft}>
                      <View style={[styles.cardDetailsIconWrap, { backgroundColor: colors.primary + '15' }]}>
                        <CreditCard size={16} color={colors.primary} />
                      </View>
                      <View>
                        <Text style={[styles.cardDetailsFieldLabel, { color: colors.textSecondary }]}>Card Number</Text>
                        <Text style={[styles.cardDetailsFieldValue, { color: colors.text }]}>
                          {showCardDetailsNumber ? activeCard.cardNumber : `•••• •••• •••• ${activeCard.lastFour}`}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.cardDetailsActions}>
                      <TouchableOpacity onPress={() => { setShowCardDetailsNumber(!showCardDetailsNumber); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }} style={styles.cardDetailsActionBtn}>
                        {showCardDetailsNumber ? <EyeOff size={16} color={colors.textMuted} /> : <Eye size={16} color={colors.textMuted} />}
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => copyToClipboard(activeCard.cardNumber.replace(/\s/g, ''), 'Card number')} style={styles.cardDetailsActionBtn}>
                        <Copy size={16} color={colors.textMuted} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.cardDetailsDoubleRow}>
                    <View style={[styles.cardDetailsHalf, { borderRightWidth: 0.5, borderRightColor: colors.border, borderBottomWidth: 0.5, borderBottomColor: colors.border }]}>
                      <View style={[styles.cardDetailsIconWrap, { backgroundColor: colors.info + '15' }]}>
                        <CircleDot size={16} color={colors.info} />
                      </View>
                      <View>
                        <Text style={[styles.cardDetailsFieldLabel, { color: colors.textSecondary }]}>Expiry Date</Text>
                        <Text style={[styles.cardDetailsFieldValue, { color: colors.text }]}>{activeCard.expiry}</Text>
                      </View>
                    </View>
                    <View style={[styles.cardDetailsHalf, { borderBottomWidth: 0.5, borderBottomColor: colors.border }]}>
                      <View style={styles.cardDetailsCvvRow}>
                        <View style={[styles.cardDetailsIconWrap, { backgroundColor: colors.warning + '15' }]}>
                          <Lock size={16} color={colors.warning} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.cardDetailsFieldLabel, { color: colors.textSecondary }]}>CVV</Text>
                          <Text style={[styles.cardDetailsFieldValue, { color: colors.text }]}>
                            {showCardDetailsCvv ? activeCard.cvv : '•••'}
                          </Text>
                        </View>
                        <TouchableOpacity onPress={() => { setShowCardDetailsCvv(!showCardDetailsCvv); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }} style={styles.cardDetailsActionBtn}>
                          {showCardDetailsCvv ? <EyeOff size={14} color={colors.textMuted} /> : <Eye size={14} color={colors.textMuted} />}
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>

                  <View style={[styles.cardDetailsRow, { borderBottomColor: colors.border }]}>
                    <View style={styles.cardDetailsLeft}>
                      <View style={[styles.cardDetailsIconWrap, { backgroundColor: colors.success + '15' }]}>
                        <Globe size={16} color={colors.success} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.cardDetailsFieldLabel, { color: colors.textSecondary }]}>Billing Address</Text>
                        <Text style={[styles.cardDetailsFieldValue, { color: colors.text }]}>{activeCard.billingAddress}</Text>
                      </View>
                    </View>
                    <TouchableOpacity onPress={() => copyToClipboard(activeCard.billingAddress, 'Billing address')} style={styles.cardDetailsActionBtn}>
                      <Copy size={16} color={colors.textMuted} />
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.cardDetailsRow, { borderBottomColor: colors.border }]}>
                    <View style={styles.cardDetailsLeft}>
                      <View style={[styles.cardDetailsIconWrap, { backgroundColor: colors.textMuted + '15' }]}>
                        <Shield size={16} color={colors.textMuted} />
                      </View>
                      <View>
                        <Text style={[styles.cardDetailsFieldLabel, { color: colors.textSecondary }]}>Cardholder</Text>
                        <Text style={[styles.cardDetailsFieldValue, { color: colors.text }]}>{activeCard.holderName}</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.cardDetailsRowLast}>
                    <View style={styles.cardDetailsLeft}>
                      <View style={[styles.cardDetailsIconWrap, { backgroundColor: colors.primary + '15' }]}>
                        <Zap size={16} color={colors.primary} />
                      </View>
                      <View>
                        <Text style={[styles.cardDetailsFieldLabel, { color: colors.textSecondary }]}>Created</Text>
                        <Text style={[styles.cardDetailsFieldValue, { color: colors.text }]}>{activeCard.createdAt}</Text>
                      </View>
                    </View>
                  </View>
                </View>

                <View style={[styles.warningBox, { backgroundColor: colors.warning + '12', borderColor: colors.warning + '30' }]}>
                  <Shield size={16} color={colors.warning} />
                  <Text style={[styles.warningText, { color: colors.warning }]}>
                    Keep your card details private. Never share them with anyone. TENCOINX will never request your card details.
                  </Text>
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Card Manager Modal */}
      <Modal visible={showCardManager} animationType="slide" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Manage Cards</Text>
              <TouchableOpacity onPress={() => setShowCardManager(false)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalBody}>
                <Text style={[styles.cardManagerSubtitle, { color: colors.textSecondary }]}>
                  Lock or unlock individual cards. Locked cards cannot process any transactions.
                </Text>
                {cards.map((card, idx) => (
                  <View
                    key={card.id}
                    style={[
                      styles.cardManagerRow,
                      {
                        backgroundColor: colors.surface,
                        borderColor: card.status === 'active' ? colors.success + '30' : colors.warning + '30',
                      },
                    ]}
                  >
                    <LinearGradient
                      colors={card.status === 'frozen' ? ['#2B3139', '#374151', '#2B3139'] : card.gradientColors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.cardManagerMini}
                    >
                      <Text style={styles.cardManagerMiniType}>{card.type}</Text>
                      <Text style={styles.cardManagerMiniNum}>****{card.lastFour}</Text>
                    </LinearGradient>
                    <View style={styles.cardManagerInfo}>
                      <Text style={[styles.cardManagerName, { color: colors.text }]}>{card.label}</Text>
                      <Text style={[styles.cardManagerBal, { color: colors.textSecondary }]}>${card.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</Text>
                      <View style={[styles.cardManagerStatusBadge, { backgroundColor: card.status === 'active' ? colors.success + '15' : colors.warning + '15' }]}>
                        <View style={[styles.cardManagerStatusDot, { backgroundColor: card.status === 'active' ? colors.success : colors.warning }]} />
                        <Text style={[styles.cardManagerStatusText, { color: card.status === 'active' ? colors.success : colors.warning }]}>
                          {card.status === 'active' ? 'Active' : 'Locked'}
                        </Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      style={[
                        styles.cardManagerToggle,
                        {
                          backgroundColor: card.status === 'active' ? colors.success + '15' : colors.warning + '15',
                        },
                      ]}
                      onPress={() => handleToggleCardLock(idx)}
                    >
                      {card.status === 'active' ? (
                        <Lock size={18} color={colors.success} />
                      ) : (
                        <Snowflake size={18} color={colors.warning} />
                      )}
                      <Text style={[styles.cardManagerToggleText, { color: card.status === 'active' ? colors.success : colors.warning }]}>
                        {card.status === 'active' ? 'Lock' : 'Unlock'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ))}

                <View style={[styles.cardManagerSummary, { backgroundColor: colors.surfaceLight, borderColor: colors.border }]}>
                  <View style={styles.cardManagerSummaryRow}>
                    <Text style={[styles.cardManagerSummaryLabel, { color: colors.textSecondary }]}>Total Cards</Text>
                    <Text style={[styles.cardManagerSummaryValue, { color: colors.text }]}>{cards.length}/5</Text>
                  </View>
                  <View style={[styles.cardManagerSummaryRow, { borderTopWidth: 0.5, borderTopColor: colors.border }]}>
                    <Text style={[styles.cardManagerSummaryLabel, { color: colors.textSecondary }]}>Active</Text>
                    <Text style={[styles.cardManagerSummaryValue, { color: colors.success }]}>{cards.filter(c => c.status === 'active').length}</Text>
                  </View>
                  <View style={[styles.cardManagerSummaryRow, { borderTopWidth: 0.5, borderTopColor: colors.border }]}>
                    <Text style={[styles.cardManagerSummaryLabel, { color: colors.textSecondary }]}>Locked</Text>
                    <Text style={[styles.cardManagerSummaryValue, { color: colors.warning }]}>{cards.filter(c => c.status === 'frozen').length}</Text>
                  </View>
                </View>

                <View style={[styles.warningBox, { backgroundColor: colors.info + '12', borderColor: colors.info + '30' }]}>
                  <Shield size={16} color={colors.info} />
                  <Text style={[styles.warningText, { color: colors.info }]}>
                    Each card has independent permissions, limits, and details. Locking a card instantly blocks all transactions on that card.
                  </Text>
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Close Card Modal */}
      <Modal visible={showCloseModal} animationType="fade" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay, justifyContent: 'center' }]}>
          <View style={[styles.closeModalContent, { backgroundColor: colors.background }]}>
            <View style={[styles.closeModalIcon, { backgroundColor: colors.danger + '12' }]}>
              <AlertTriangle size={36} color={colors.danger} />
            </View>
            <Text style={[styles.closeModalTitle, { color: colors.text }]}>Close Card?</Text>
            <Text style={[styles.closeModalSub, { color: colors.textSecondary }]}>
              This action is permanent and cannot be undone. Card ****{activeCard.lastFour} ({activeCard.label}) will be permanently closed.
            </Text>
            {activeCard.balance > 0 && (
              <View style={[styles.closeBalanceBox, { backgroundColor: colors.warning + '12', borderColor: colors.warning + '30' }]}>
                <Text style={[styles.closeBalanceText, { color: colors.warning }]}>
                  Remaining balance of ${formatUsd(activeCard.balance)} will be returned to your TCX Wallet.
                </Text>
              </View>
            )}
            <View style={styles.closeModalActions}>
              <TouchableOpacity
                style={[styles.closeModalCancel, { borderColor: colors.border }]}
                onPress={() => setShowCloseModal(false)}
              >
                <Text style={[styles.closeModalCancelText, { color: colors.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.closeModalConfirm, { backgroundColor: colors.danger }]}
                onPress={handleCloseCard}
              >
                <Trash2 size={18} color="#FFF" />
                <Text style={styles.closeModalConfirmText}>Close Card</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingVertical: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: '800' as const },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardCount: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  cardCountText: { fontSize: 13, fontWeight: '700' as const },
  scroll: { paddingBottom: 20 },
  cardCarousel: { paddingHorizontal: 20, paddingTop: 4 },
  cardTouchable: { borderRadius: 22, overflow: 'hidden' },
  card: {
    borderRadius: 22,
    padding: 22,
    aspectRatio: 1.65,
    overflow: 'hidden',
  },
  cardShine: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 120,
    height: '100%',
    backgroundColor: '#FFFFFF',
    transform: [{ skewX: '-20deg' }],
  },
  frozenOverlay: {
    position: 'absolute' as const,
    top: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(100,181,246,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    zIndex: 2,
  },
  frozenText: { color: '#64B5F6', fontSize: 10, fontWeight: '700' as const, letterSpacing: 1 },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    zIndex: 1,
  },
  cardTopRight: { alignItems: 'flex-end', gap: 4 },
  nfcIcon: {
    transform: [{ rotate: '90deg' }],
  },
  cardBrand: { color: '#F7931A', fontSize: 13, fontWeight: '800' as const, letterSpacing: 2, marginBottom: 4 },
  cardLabelBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  cardLabelText: { color: 'rgba(255,255,255,0.7)', fontSize: 10, fontWeight: '600' as const },
  cardType: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' as const, letterSpacing: 3 },
  cardChipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
    zIndex: 1,
  },
  chipOuter: {
    width: 42,
    height: 30,
    borderRadius: 6,
    overflow: 'hidden',
  },
  chipInner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipLines: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipLineH: {
    position: 'absolute',
    width: '80%',
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  chipLineV: {
    position: 'absolute',
    width: 1,
    height: '80%',
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  contactlessIcon: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    transform: [{ rotate: '90deg' }],
  },
  contactlessArc: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.3)',
    borderLeftColor: 'transparent',
    borderBottomColor: 'transparent',
    transform: [{ rotate: '45deg' }],
  },
  contactlessArc1: { width: 8, height: 8, borderRadius: 4 },
  contactlessArc2: { width: 14, height: 14, borderRadius: 7 },
  contactlessArc3: { width: 20, height: 20, borderRadius: 10 },
  cardNumber: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600' as const,
    letterSpacing: 3,
    marginTop: 12,
    zIndex: 1,
  },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 'auto',
    zIndex: 1,
  },
  cardInfoCol: {},
  cardDetailLabel: { color: 'rgba(255,255,255,0.4)', fontSize: 8, letterSpacing: 1, fontWeight: '600' as const },
  cardDetailValue: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' as const, marginTop: 2 },
  cardBalanceOverlay: {
    position: 'absolute',
    bottom: 50,
    right: 22,
    alignItems: 'flex-end',
    zIndex: 2,
  },
  cardBalanceLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 9, letterSpacing: 1, fontWeight: '600' as const },
  cardBalanceValue: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' as const, marginTop: 2 },
  requestPreview: { borderRadius: 18, padding: 20, aspectRatio: 1.7, width: '100%' },
  requestPreviewBottom: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 'auto' },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 14, marginBottom: 4 },
  dot: { height: 8, borderRadius: 4 },
  tapHint: { textAlign: 'center' as const, fontSize: 11, marginBottom: 16, fontWeight: '500' as const },
  quickActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginHorizontal: 20,
    marginBottom: 16,
  },
  quickActionItem: { alignItems: 'center', gap: 6 },
  quickActionCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickActionLabel: { fontSize: 11, fontWeight: '600' as const },
  balanceCard: {
    marginHorizontal: 20,
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    marginBottom: 14,
  },
  balanceCardTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  balanceIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  balanceTextBlock: {},
  balLabel: { fontSize: 12, fontWeight: '500' as const },
  balAmount: { fontSize: 24, fontWeight: '800' as const, marginTop: 2 },
  balanceDivider: { height: 1, marginVertical: 14 },
  balanceStats: { flexDirection: 'row', alignItems: 'center' },
  balanceStat: { flex: 1, alignItems: 'center' },
  statLabel: { fontSize: 10, fontWeight: '500' as const, marginBottom: 4 },
  statValue: { fontSize: 13, fontWeight: '700' as const },
  statDivider: { width: 1, height: 30 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginHorizontal: 20,
    marginBottom: 14,
    gap: 12,
  },
  addressIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addressInfo: { flex: 1 },
  addressLabel: { fontSize: 11, fontWeight: '500' as const },
  addressValue: { fontSize: 13, marginTop: 2, fontWeight: '500' as const },
  tabRow: {
    flexDirection: 'row',
    marginBottom: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
  },
  tab: { flex: 1, alignItems: 'center', paddingBottom: 12, position: 'relative' as const },
  tabActive: {},
  tabText: { fontSize: 15, fontWeight: '600' as const },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    height: 3,
    width: 40,
    borderRadius: 2,
  },
  controlCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 14, marginHorizontal: 20 },
  controlRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderBottomWidth: 0.5 },
  controlRowLast: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14 },
  controlLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  controlTextWrap: { flex: 1 },
  controlIcon: { width: 38, height: 38, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  controlTitle: { fontSize: 14, fontWeight: '600' as const },
  controlSub: { fontSize: 11, marginTop: 2 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  statusBadgeDot: { width: 6, height: 6, borderRadius: 3 },
  statusBadgeText: { fontSize: 10, fontWeight: '700' as const },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 14,
  },
  menuGridItem: {
    width: (SCREEN_WIDTH - 50) / 2,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  menuGridIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuGridTitle: { fontSize: 14, fontWeight: '700' as const },
  menuGridSub: { fontSize: 11 },
  newCardBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', marginHorizontal: 20, marginBottom: 10 },
  newCardText: { fontSize: 14, fontWeight: '600' as const },
  closeCardBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 14, borderWidth: 1, marginHorizontal: 20 },
  closeCardText: { fontSize: 14, fontWeight: '600' as const },
  txList: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginHorizontal: 20 },
  txRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  txIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  txInfo: { flex: 1 },
  txMerchant: { fontSize: 14, fontWeight: '600' as const },
  txMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  txDate: { fontSize: 11 },
  txCategoryBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  txCategoryEmoji: { fontSize: 10 },
  txCategoryText: { fontSize: 9, fontWeight: '500' as const },
  txAmountWrap: { alignItems: 'flex-end', gap: 4 },
  txAmount: { fontSize: 14, fontWeight: '700' as const },
  txStatusDot: { width: 6, height: 6, borderRadius: 3 },
  noTxBox: { padding: 40, alignItems: 'center', gap: 10 },
  noTxIcon: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  noTxText: { fontSize: 15, fontWeight: '600' as const },
  noTxSub: { fontSize: 12, textAlign: 'center' as const },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  emptyIcon: { width: 100, height: 100, borderRadius: 50, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  emptyTitle: { fontSize: 20, fontWeight: '700' as const, marginBottom: 8 },
  emptySubtitle: { fontSize: 14, textAlign: 'center' as const, lineHeight: 20, marginBottom: 24 },
  createCardBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 28, paddingVertical: 16, borderRadius: 16 },
  createCardBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' as const },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 40, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1 },
  modalTitle: { fontSize: 18, fontWeight: '700' as const },
  modalBody: { padding: 20 },
  modalLabel: { fontSize: 13, fontWeight: '600' as const, marginBottom: 8 },
  modalInput: { height: 52, borderRadius: 14, borderWidth: 1, paddingHorizontal: 16, fontSize: 16 },
  fundInputRow: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 14, borderWidth: 1 },
  modalCurrency: { fontSize: 22, fontWeight: '700' as const, marginRight: 8 },
  modalInputText: { flex: 1, fontSize: 22, fontWeight: '700' as const },
  modalHint: { fontSize: 13, marginTop: 12, marginBottom: 4 },
  modalBtn: { height: 52, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginTop: 20, flexDirection: 'row', gap: 8 },
  modalBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' as const },
  maxBtn: { alignSelf: 'flex-end' as const, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, marginTop: 8 },
  maxBtnText: { fontSize: 12, fontWeight: '700' as const },
  typeRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  typeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14, borderRadius: 14, borderWidth: 1.5 },
  typeBtnText: { fontSize: 15, fontWeight: '700' as const },
  requestInfo: { borderRadius: 14, borderWidth: 1, overflow: 'hidden', marginBottom: 4 },
  requestInfoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 13 },
  requestInfoLabel: { fontSize: 14 },
  requestInfoValue: { fontSize: 14, fontWeight: '600' as const },
  fundCardPreview: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, marginBottom: 20 },
  fundCardInfo: { flex: 1 },
  fundCardName: { fontSize: 15, fontWeight: '600' as const },
  fundCardNum: { fontSize: 12, marginTop: 2 },
  fundCardBal: { fontSize: 16, fontWeight: '700' as const },
  fundCardBalWrap: { alignItems: 'flex-end' as const },
  fundCardBalLabel: { fontSize: 10, marginBottom: 1 },
  rateRow: { padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 16, alignItems: 'center' as const },
  rateRowText: { fontSize: 13, fontWeight: '700' as const },
  conversionBreakdown: { borderRadius: 14, borderWidth: 1, overflow: 'hidden' as const, marginTop: 12 },
  conversionRow: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const, paddingHorizontal: 16, paddingVertical: 12 },
  conversionLabel: { fontSize: 13 },
  conversionValue: { fontSize: 13, fontWeight: '600' as const },
  conversionLabelBold: { fontSize: 14, fontWeight: '700' as const },
  conversionValueBold: { fontSize: 15, fontWeight: '800' as const },
  conversionHint: { fontSize: 12, marginTop: 6, fontWeight: '500' as const },
  colorRow: { flexDirection: 'row' as const, gap: 10, marginBottom: 8 },
  colorDot: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2.5,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    overflow: 'hidden' as const,
  },
  colorDotInner: { width: '100%', height: '100%', borderRadius: 19 } as any,
  colorDotCheck: {
    position: 'absolute' as const,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  termsRow: { flexDirection: 'row' as const, alignItems: 'flex-start' as const, gap: 10, marginTop: 16, marginBottom: 12 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, justifyContent: 'center' as const, alignItems: 'center' as const, marginTop: 1 },
  termsText: { flex: 1, fontSize: 12, lineHeight: 18 },
  warningBox: { flexDirection: 'row' as const, alignItems: 'flex-start' as const, gap: 10, padding: 12, borderRadius: 12, borderWidth: 1, marginTop: 12 },
  warningText: { flex: 1, fontSize: 12, lineHeight: 18 },
  requestScroll: { maxHeight: '85%' as any },
  pinDisplay: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center' as const,
    marginBottom: 16,
  },
  pinIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    marginBottom: 14,
  },
  pinDisplayLabel: { fontSize: 13, fontWeight: '500' as const, marginBottom: 16 },
  pinDotsRow: { flexDirection: 'row' as const, gap: 12 },
  pinDigitBox: {
    width: 52,
    height: 60,
    borderRadius: 14,
    borderWidth: 1.5,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  pinDigit: { fontSize: 24, fontWeight: '700' as const },
  pinToggle: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    marginTop: 16,
  },
  pinToggleText: { fontSize: 13, fontWeight: '500' as const },
  pinInstructionText: { fontSize: 14, textAlign: 'center' as const, marginBottom: 20 },
  pinInputRow: { flexDirection: 'row' as const, justifyContent: 'center' as const, gap: 12, marginBottom: 16 },
  hiddenPinInput: {
    position: 'absolute' as const,
    opacity: 0,
    height: 1,
    width: 1,
  },
  txDetailHeader: { alignItems: 'center' as const, marginBottom: 20 },
  txDetailIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    marginBottom: 12,
  },
  txDetailAmount: { fontSize: 28, fontWeight: '800' as const, marginBottom: 8 },
  txDetailStatusBadge: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  txDetailStatusDot: { width: 7, height: 7, borderRadius: 4 },
  txDetailStatusText: { fontSize: 12, fontWeight: '600' as const, textTransform: 'capitalize' as const },
  txDetailCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' as const },
  txDetailRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  txDetailLabel: { fontSize: 13 },
  txDetailValue: { fontSize: 13, fontWeight: '600' as const },
  closeModalContent: { borderRadius: 24, margin: 24, padding: 28, alignItems: 'center' },
  closeModalIcon: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  closeModalTitle: { fontSize: 20, fontWeight: '700' as const, marginBottom: 8 },
  closeModalSub: { fontSize: 14, textAlign: 'center' as const, lineHeight: 20, marginBottom: 16 },
  closeBalanceBox: { padding: 12, borderRadius: 12, borderWidth: 1, width: '100%', marginBottom: 20 },
  closeBalanceText: { fontSize: 13, textAlign: 'center' as const },
  closeModalActions: { flexDirection: 'row', gap: 12, width: '100%' },
  closeModalCancel: { flex: 1, height: 48, borderRadius: 12, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  closeModalCancelText: { fontSize: 15, fontWeight: '600' as const },
  closeModalConfirm: { flex: 1, height: 48, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
  closeModalConfirmText: { color: '#FFF', fontSize: 15, fontWeight: '700' as const },
  walletBalanceBanner: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  walletBalanceIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  walletBalanceInfo: { flex: 1 },
  walletBalanceLabel: { fontSize: 11, fontWeight: '500' as const },
  walletBalanceAmount: { fontSize: 18, fontWeight: '800' as const, marginTop: 2 },
  fundLimitHints: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    marginTop: 6,
    marginBottom: 4,
    paddingHorizontal: 4,
  },
  limitHintText: { fontSize: 11, fontWeight: '500' as const },
  cardDetailsMiniCard: {
    borderRadius: 14,
    paddingHorizontal: 20,
    paddingVertical: 16,
    width: '100%',
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
  },
  cardDetailsMiniLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14, fontWeight: '600' as const },
  cardDetailsMiniType: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' as const, letterSpacing: 2 },
  cardDetailsSection: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden' as const,
    marginBottom: 16,
  },
  cardDetailsRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 0.5,
  },
  cardDetailsRowLast: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  cardDetailsLeft: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    flex: 1,
  },
  cardDetailsIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  cardDetailsFieldLabel: { fontSize: 11, fontWeight: '500' as const },
  cardDetailsFieldValue: { fontSize: 14, fontWeight: '600' as const, marginTop: 2 },
  cardDetailsActions: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
  },
  cardDetailsActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  cardDetailsDoubleRow: {
    flexDirection: 'row' as const,
  },
  cardDetailsHalf: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  cardDetailsCvvRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    flex: 1,
  },
  creationFeeBanner: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  creationFeeIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  creationFeeInfo: { flex: 1 },
  creationFeeLabel: { fontSize: 11, fontWeight: '500' as const },
  creationFeeAmount: { fontSize: 16, fontWeight: '700' as const, marginTop: 2 },
  manageBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  manageBtnText: { fontSize: 12, fontWeight: '600' as const },
  cardManagerSubtitle: { fontSize: 13, lineHeight: 19, marginBottom: 16 },
  cardManagerRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  cardManagerMini: {
    width: 56,
    height: 38,
    borderRadius: 8,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 6,
  },
  cardManagerMiniType: { color: 'rgba(255,255,255,0.6)', fontSize: 7, fontWeight: '700' as const, letterSpacing: 1 },
  cardManagerMiniNum: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' as const, marginTop: 1 },
  cardManagerInfo: { flex: 1 },
  cardManagerName: { fontSize: 14, fontWeight: '600' as const },
  cardManagerBal: { fontSize: 12, marginTop: 2 },
  cardManagerStatusBadge: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start' as const,
    marginTop: 4,
  },
  cardManagerStatusDot: { width: 5, height: 5, borderRadius: 3 },
  cardManagerStatusText: { fontSize: 10, fontWeight: '600' as const },
  cardManagerToggle: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  cardManagerToggleText: { fontSize: 10, fontWeight: '700' as const },
  cardManagerSummary: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden' as const,
    marginTop: 6,
    marginBottom: 12,
  },
  cardManagerSummaryRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  cardManagerSummaryLabel: { fontSize: 13 },
  cardManagerSummaryValue: { fontSize: 14, fontWeight: '700' as const },
});
