import React, {
  useState,
  useCallback,
  useRef,
  useEffect,
  useMemo,
} from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Animated,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import secureStorage from "@/utils/secureStorage";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import {
  User,
  Info,
  Search,
  Mail,
  Phone,
  Shield,
  Hash,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { useRemoteConfig } from "@/contexts/RemoteConfigContext";
import { useFeatureAccess } from "@/hooks/useFeatureAccess";
import FeatureRestrictionNotice from "@/components/FeatureRestrictionNotice";
import { CurrencyInfo, getCurrencyForCountry } from "@/constants/currencies";
import { MemberProfile } from "@/mocks/members";
import { showMessage } from "react-native-flash-message";
import { usePayApi } from "@/contexts/app/PayApiContext";
import { PayoutRecipientInfo, RecipientCurrency } from "@/types/pay.types";
import PinConfirmModal from "@/components/PinConfirmModal";
import BeneficiarySelector from "@/components/pay/BeneficiarySelector";
import SelectedRecipientCard from "@/components/pay/SelectedRecipientCard";
import SendAmountSection from "@/components/pay/SendAmountSection";
import SendFiatHeader from "@/components/pay/SendFiatHeader";
import SendReviewModal from "@/components/pay/SendReviewModal";
import TransferTips from "@/components/pay/TransferTips";
import { styles } from "@/components/pay/send-fiat.styles";
import { formatUserName } from "@/utils";

const DEFAULT_SEND_FEE_PERCENT = 0;
const DEFAULT_PLATFORM_FEE_PERCENT = 0;
const RATE_LOCK_SECONDS = 30;
const RECENT_KEY = "tcx_recent_recipients";

type SearchMode = "username" | "email" | "phone" | "uid";

function memberToRecipient(m: MemberProfile): PayoutRecipientInfo {
  const displayName = formatUserName(m);
  return {
    firstName: m.firstName,
    lastName: m.lastName,
    otherName: m.otherName,
    username: m.username,
    uid: m.uid,
    id: m.id,
    countryCode: m.countryCode,
    country: m.countryName,
    flag: m.flag,
    currency: getCurrencyForCountry(m.countryCode),
    verified: m.isVerified,
    profileInitial: displayName
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase(),
    email: m.email,
    phone: m.phone,
    accountType: m.accountType,
  };
}

export default function SendFiatScreen() {
  const { colors, formatAmount, formatFiatAmount } = useTheme();
  const { userLocation, verifyPin, isVerified } = useAuth();
  const {
    findRecipient,
    usdToLocal,
    payBalance,
    paySend,
    paySending
  } = usePayApi();
  const { platformStatus } = useRemoteConfig();
  const { ensureAccess } = useFeatureAccess();

  const MIN_SEND = platformStatus.fiatSendMin;
  const MAX_SEND = platformStatus.fiatSendMax;
  const router = useRouter();
  const params = useLocalSearchParams<{
    code: string;
    name: string;
    symbol: string;
    flag: string;
    rate?: string;
    sendTo?: string;
  }>();
  const currency = params as unknown as RecipientCurrency;

  const SEND_FEE_PERCENT = DEFAULT_SEND_FEE_PERCENT;
  const PLATFORM_FEE_PERCENT = DEFAULT_PLATFORM_FEE_PERCENT;

  useEffect(() => {
    if (!isVerified) {
      Alert.alert(
        "Verification Required",
        "You must complete identity verification before sending money to other members.",
        [
          { text: "Cancel", style: "cancel", onPress: () => router.back() },
          {
            text: "Verify Now",
            onPress: () => router.replace("/kyc-verification/verification" as any),
          },
        ],
      );
    }
  }, [isVerified, router]);

  const [searchMode, setSearchMode] = useState<SearchMode>("username");
  const [searchQuery, setSearchQuery] = useState(currency?.sendTo || "");
  const [amount, setAmount] = useState("");
  const [showReview, setShowReview] = useState(false);
  const [recipient, setRecipient] = useState<PayoutRecipientInfo | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [liveSuggestions, setLiveSuggestions] = useState<PayoutRecipientInfo[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [rateLockTimer, setRateLockTimer] = useState<number>(0);
  const [isRateLocked, setIsRateLocked] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [recentRecipients, setRecentRecipients] = useState<string[]>([]);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const recipientAnim = useRef(new Animated.Value(0)).current;
  const conversionAnim = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const numAmount = parseFloat(amount) || 0;
  const senderCurrency = currency;
  const recipientCurrency = recipient?.currency ?? currency!;
  const isCrossBorder = recipient
    ? recipient?.currency?.code !== senderCurrency.code
    : false;
  const isSameCountry = recipient
    ? recipient.countryCode === (userLocation?.countryCode ?? "")
    : false;

  const saveRecent = useCallback(
    async (username: string) => {
      const updated = [
        username,
        ...recentRecipients.filter((r) => r !== username),
      ].slice(0, 10);
      setRecentRecipients(updated);
      await secureStorage.setItem(RECENT_KEY, JSON.stringify(updated));
    },
    [recentRecipients],
  );

  const effectiveRate = usdToLocal || 0;
  const formattedEffectiveRate =
    effectiveRate > 0
      ? effectiveRate.toLocaleString("en-US", { minimumFractionDigits: 2 })
      : "--";
  const exchangeRate = useMemo(() => {
    if (!isCrossBorder || !recipient) return 1;
    return effectiveRate;
  }, [isCrossBorder, recipient, effectiveRate]);

  const recipientAmount = numAmount * exchangeRate;
  const usdEquivalent = effectiveRate > 0 ? numAmount / effectiveRate : 0;

  const formatLocal = useCallback(
    (val: number, cur?: CurrencyInfo): string => {
      const c = cur ?? currency;
      if (c.code === "USD") {
        return `$${val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      }
      return `${c.symbol}${val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    },
    [currency],
  );

  useEffect(() => {
    if (recipient) {
      Animated.spring(recipientAnim, {
        toValue: 1,
        tension: 60,
        friction: 8,
        useNativeDriver: true,
      }).start();
      Animated.timing(conversionAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    } else {
      recipientAnim.setValue(0);
      conversionAnim.setValue(0);
    }
  }, [recipient, recipientAnim, conversionAnim]);

  useEffect(() => {
    if (numAmount > 0 && isCrossBorder) {
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.03,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [numAmount, isCrossBorder, pulseAnim]);

  const lockRate = useCallback(() => {
    if (isRateLocked) return;
    setIsRateLocked(true);
    setRateLockTimer(RATE_LOCK_SECONDS);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setRateLockTimer((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setIsRateLocked(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [isRateLocked]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  }, []);

  const handleSearch = useCallback(
    async (text: string) => {
      if (!text.trim()) return;
      setIsSearching(true);
      setSearchError("");
      setLiveSuggestions([]);
      setRecipient(null);
      setShowSuggestions(false);

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      try {
        const query = text.trim().toLowerCase().replace("@", "");
        const results = await findRecipient.mutateAsync({
          searchBy: searchMode,
          query,
        });

        if (results?.data?.length > 0) {
          setLiveSuggestions(results.map(memberToRecipient));
          setShowSuggestions(true);
          setSearchError("");
        } else {
          setLiveSuggestions([results?.data].map(memberToRecipient));
          setShowSuggestions(true);
          setSearchError("");
        }
      } catch (error: any) {
        setLiveSuggestions([]);
        setShowSuggestions(false);
        const errorMessage = error?.message || error?.Message;
        setSearchError(errorMessage);
      } finally {
        setIsSearching(false);
      }
    },
    [findRecipient, searchMode],
  );

  const selectRecipient = useCallback(
    (r: PayoutRecipientInfo) => {
      setRecipient(r);
      setLiveSuggestions([]);
      setShowSuggestions(false);
      setSearchError("");
      setSearchQuery("@" + r.username);
      void saveRecent(r.username);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    },
    [saveRecent],
  );

  const handleSend = useCallback(() => {
    if (!ensureAccess("fiatSendEnabled")) return;
    if (!recipient) {
      Alert.alert(
        "No Recipient",
        "Please search and select a recipient first.",
      );
      return;
    }
    if (numAmount < MIN_SEND) {
      Alert.alert(
        "Below Minimum",
        `Minimum send amount is ${formatLocal(MIN_SEND)}.`,
      );
      return;
    }
    if (numAmount > MAX_SEND) {
      Alert.alert(
        "Exceeds Limit",
        `Maximum send amount per transaction is ${formatLocal(MAX_SEND)}.`,
      );
      return;
    }
    if (numAmount > payBalance) {
      Alert.alert(
        "Insufficient Balance",
        `Your available balance is ${formatLocal(payBalance)}.`,
      );
      return;
    }
    setShowReview(true);
  }, [recipient, numAmount, payBalance, formatLocal, MIN_SEND, MAX_SEND, ensureAccess]);

  const handleSubmit = useCallback(async (pin: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const payload = {
        receiverId: recipient?.id!,
        amount: amount,
        note: "",
        pin: pin
      };

      setShowPinModal(false);
      await paySend(payload);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      showMessage({
        message: "Transfer Successful!",
        type: "success",
      });

      setSearchQuery("");
      setAmount("");
      setRecipient(null);
    } catch (err: any) {
      setShowReview(false);
      setSearchQuery("");
      setAmount("");
      setRecipient(null);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showMessage({
        message: err?.message || err?.Message,
        // description: "This is our second message",
        type: "danger",
      });
    }
  }, [
    paySend,
    amount,
    numAmount,
    recipient,
    formatLocal,
    usdEquivalent,
    router,
    isCrossBorder,
    recipientAmount,
    recipientCurrency,
    senderCurrency,
    exchangeRate,
  ]);

  const searchModes: { key: SearchMode; icon: typeof User; label: string }[] = [
    { key: "username", icon: User, label: "Username" },
    { key: "email", icon: Mail, label: "Email" },
    { key: "phone", icon: Phone, label: "Phone" },
    { key: "uid", icon: Hash, label: "UID" },
  ];

  const getPlaceholder = useCallback(() => {
    switch (searchMode) {
      case "username":
        return "Search by username...";
      case "email":
        return "Search by email...";
      case "phone":
        return "Search by phone number...";
      case "uid":
        return "Search by UID (e.g. TCX-100001)...";
    }
  }, [searchMode]);

  const insufficientBalance = numAmount > payBalance;
  const canSend =
    numAmount >= MIN_SEND && numAmount <= MAX_SEND && !insufficientBalance && !!recipient;

  return (
    <View
      style={[styles.container, { backgroundColor: colors.background }]}
      testID="send-fiat-screen"
    >
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.text,
          title: "Send to Member",
        }}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <FeatureRestrictionNotice feature="fiatSendEnabled" />
        <SendFiatHeader
          currencyCode={currency.code}
          currencySymbol={currency.symbol}
          currencyFlag={currency.flag}
          formattedEffectiveRate={formattedEffectiveRate}
        />

        <View style={styles.sectionRow}>
          <View
            style={[styles.sectionDot, { backgroundColor: colors.primary }]}
          />
          <Text style={[styles.sectionLabel, { color: colors.text }]}>
            Find Recipient
          </Text>
        </View>

        <View style={styles.searchModeRow}>
          {searchModes.map((mode) => (
            <TouchableOpacity
              key={mode.key}
              style={[
                styles.searchModeBtn,
                {
                  backgroundColor:
                    searchMode === mode.key
                      ? colors.primary + "15"
                      : colors.surface,
                  borderColor:
                    searchMode === mode.key ? colors.primary : colors.border,
                },
              ]}
              onPress={() => {
                setSearchMode(mode.key);
                setRecipient(null);
                setSearchError("");
                setSearchQuery("");
                setLiveSuggestions([]);
                setShowSuggestions(false);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
            >
              <mode.icon
                size={14}
                color={
                  searchMode === mode.key ? colors.primary : colors.textMuted
                }
              />
              <Text
                style={[
                  styles.searchModeLabel,
                  {
                    color:
                      searchMode === mode.key
                        ? colors.primary
                        : colors.textSecondary,
                  },
                ]}
              >
                {mode.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View
          style={[
            styles.searchRow,
            {
              backgroundColor: colors.surface,
              borderColor: showSuggestions ? colors.primary : colors.border,
            },
          ]}
        >
          <Search size={18} color={colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder={getPlaceholder()}
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={(text) => setSearchQuery(text)}
            autoCapitalize="none"
            returnKeyType="search"
            testID="recipient-search-input"
          />
          <TouchableOpacity
            style={[
              styles.searchBtn,
              {
                backgroundColor: colors.primary,
                opacity: isSearching || !searchQuery.trim() ? 0.5 : 1,
              },
            ]}
            disabled={isSearching || !searchQuery.trim()}
            onPress={() => handleSearch(searchQuery)}
          >
            {isSearching ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Text style={styles.searchBtnText}>Find</Text>
            )}
          </TouchableOpacity>
        </View>

        {!recipient && (
          <BeneficiarySelector
            liveSuggestions={liveSuggestions}
            recentRecipients={recentRecipients}
            searchMode={searchMode}
            onSelectRecipient={selectRecipient}
            onSelectRecent={(username) => {
              setSearchQuery(username);
              handleSearch(username);
            }}
            isSearching={isSearching}
            searchError={searchError}
            searchQuery={searchQuery}
          />
        )}

        {(recipient) && (
          <SelectedRecipientCard
            recipient={recipient}
            recipientAnim={recipientAnim}
            onClear={() => {
              setRecipient(null);
              setSearchQuery("");
              setAmount("");
            }}
            isCrossBorder={isCrossBorder}
            senderCurrency={senderCurrency}
            recipientCurrency={recipientCurrency}
            exchangeRate={exchangeRate}
          />
        )}

        {recipient && (
          <>
            <SendAmountSection
              currency={currency}
              amount={amount}
              setAmount={setAmount}
              MIN_SEND={MIN_SEND}
              MAX_SEND={MAX_SEND}
              numAmount={numAmount}
              isCrossBorder={isCrossBorder}
              pulseAnim={pulseAnim}
              isRateLocked={isRateLocked}
              rateLockTimer={rateLockTimer}
              lockRate={lockRate}
              senderCurrency={senderCurrency}
              recipientAmount={recipientAmount}
              recipientCurrency={recipientCurrency}
              exchangeRate={exchangeRate}
              usdEquivalent={usdEquivalent}
              formatLocal={formatLocal}
              availableBalance={payBalance}
            />

            <TouchableOpacity
              style={[
                styles.sendBtn,
                {
                  backgroundColor: colors.primary,
                  opacity: canSend ? 1 : 0.45,
                },
              ]}
              onPress={handleSend}
              disabled={!canSend}
              activeOpacity={0.8}
              testID="send-button"
            >
              <Shield size={18} color="#FFF" />
              {paySending ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Text style={styles.sendBtnText}>
                  {isCrossBorder
                    ? `Send ${formatLocal(numAmount)} \u2192 ${formatLocal(recipientAmount, recipientCurrency)}`
                    : `Send ${formatLocal(numAmount)}`}
                </Text>)}
            </TouchableOpacity>
          </>
        )}

        {!recipient && <TransferTips />}

        <View style={{ height: 30 }} />
      </ScrollView>

      <SendReviewModal
        visible={showReview}
        isLoading={paySending}
        onClose={() => setShowReview(false)}
        onConfirm={() => {
          setShowReview(false);
          setShowPinModal(true);
        }}
        recipient={recipient}
        numAmount={numAmount}
        isCrossBorder={isCrossBorder}
        recipientAmount={recipientAmount}
        recipientCurrency={recipientCurrency}
        senderCurrency={senderCurrency}
        exchangeRate={exchangeRate}
        currency={currency}
        usdEquivalent={usdEquivalent}
        formatLocal={formatLocal}
      />

      <PinConfirmModal
        visible={showPinModal}
        onClose={() => setShowPinModal(false)}
        onConfirm={handleSubmit}
        title="Confirm Transaction PIN"
        subtitle="Enter your 4-digit PIN to authorize this transfer"
      />

    </View>
  );
}
