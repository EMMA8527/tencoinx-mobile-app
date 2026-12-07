import React, { useState, useCallback, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Info, ChevronDown, X, Zap, Blocks as BlocksIcon, Wallet } from 'lucide-react-native';
//@ts-ignore
import uuid from 'react-native-uuid';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { Coin } from '@/constants/coins';
import CoinSelector from '@/components/CoinSelector';
import ReviewModal from '@/components/ReviewModal';
import PinConfirmModal from '@/components/PinConfirmModal';
import { useApi } from '@/contexts/ApiContext';
import { useRemoteConfig } from '@/contexts/RemoteConfigContext';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { useTradeQuote } from '@/hooks/useTradeQuote';
import FeatureRestrictionNotice from '@/components/FeatureRestrictionNotice';
import { useCryptoApi } from '@/contexts/app/CryptoApiContext';
import { usePayApi } from '@/contexts/app/PayApiContext';
import { CryptoLogo } from '@/utils/crypto';
import { TradeAsset, TradeAssetBlockchain } from '@/types/crypto';
import TradeCoinCard from '@/components/crypto/TradeCoinCard';
import TradeAmountCard from '@/components/crypto/TradeAmountCard';
import TradeReceiveCard from '@/components/crypto/TradeReceiveCard';
import TradeSummaryCard from '@/components/crypto/TradeSummaryCard';
import TradeRateBar from '@/components/crypto/TradeRateBar';

export default function BuyScreen() {
  const { colors, currency } = useTheme();
  const { isVerified } = useAuth();
  const { usdtRate, getLivePrice } = useApi();
  const { payBalance: currentFiatBalance } = usePayApi();
  const {
    buyCrypto,
    buyCryptoPending,
    buyTradeAssetsQuery,
  } = useCryptoApi();
  const [buyTradeAssets, setBuyTradeAssets] = useState<TradeAsset[]>([]);
  const [buyTradeAssetsLoading, setBuyTradeAssetsLoading] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setBuyTradeAssetsLoading(true);
    buyTradeAssetsQuery()
      .then((data) => {
        if (!active) return;
        setBuyTradeAssets(data || []);
      })
      .catch((err) => {
        console.error("Failed to fetch buy trade assets:", err);
      })
      .finally(() => {
        if (active) setBuyTradeAssetsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [buyTradeAssetsQuery]);
  const { platformStatus } = useRemoteConfig();
  const { ensureAccess } = useFeatureAccess();
  const router = useRouter();
  const params = useLocalSearchParams<{ coinId?: string }>();

  const availableCoins: Coin[] = useMemo(
    () =>
      buyTradeAssets.map((asset, index) => ({
        id: asset.symbol.toLowerCase(),
        symbol: asset.symbol,
        name: asset.name,
        price: getLivePrice(asset.symbol) ?? 1,
        change24h: 0,
        volume24h: 0,
        marketCap: 0,
        rank: index + 1,
        logo: asset.logoUrl || CryptoLogo(asset.symbol),
      })),
    [buyTradeAssets, getLivePrice],
  );

  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);

  useEffect(() => {
    if (availableCoins.length === 0) {
      setSelectedSymbol(null);
      return;
    }
    setSelectedSymbol((current) => {
      if (current && availableCoins.some((c) => c.symbol === current)) return current;
      const fromParams = params.coinId
        ? availableCoins.find(
          (c) =>
            c.symbol.toLowerCase() === params.coinId?.toLowerCase() ||
            c.id === params.coinId?.toLowerCase(),
        )
        : undefined;
      return (fromParams || availableCoins.find((c) => c.symbol === 'USDT') || availableCoins[0]).symbol;
    });
  }, [availableCoins, params.coinId]);

  const selectedCoin = useMemo(
    () => availableCoins.find((c) => c.symbol === selectedSymbol) ?? null,
    [availableCoins, selectedSymbol],
  );

  const availableChains: TradeAssetBlockchain[] = useMemo(
    () => buyTradeAssets.find((a) => a.symbol === selectedSymbol)?.blockchains ?? [],
    [buyTradeAssets, selectedSymbol],
  );

  const [selectedChain, setSelectedChain] = useState<TradeAssetBlockchain | null>(null);
  const [showNetworkSelector, setShowNetworkSelector] = useState(false);
  const [fiatAmount, setFiatAmount] = useState('');
  const [showCoinSelector, setShowCoinSelector] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [showPinConfirm, setShowPinConfirm] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => String(uuid.v4()));

  useEffect(() => {
    setSelectedChain(availableChains[0] ?? null);
  }, [availableChains]);

  const coinSymbol = selectedCoin?.symbol ?? '';
  const networkLabel = selectedChain?.displayName ?? 'Select Network';

  const MIN_BUY = platformStatus.cryptoBuyMin;
  const MAX_BUY = platformStatus.cryptoBuyMax;

  const numFiatAmount = parseFloat(fiatAmount) || 0;
  const { quote: quoteData, isQuoting } = useTradeQuote(
    numFiatAmount > 0 && selectedCoin && selectedChain
      ? {
        action: 'buy',
        token: selectedCoin.symbol,
        amount: numFiatAmount,
        network: selectedChain.blockchain,
        amountType: 'fiat',
        currency: currency.code,
      }
      : null,
  );

  const liveRate = quoteData?.exchangeRate ?? usdtRate.buy;
  const livePrice = selectedCoin ? getLivePrice(selectedCoin.symbol) : null;
  const coinUsdPrice = quoteData?.tokenUsdPrice ?? livePrice ?? selectedCoin?.price ?? 1;
  const coinPriceInLocal = quoteData?.tokenPriceInLocal ?? (coinUsdPrice * liveRate);
  const totalCost = quoteData?.total ?? numFiatAmount;
  const cryptoReceived = quoteData?.cryptoAmount ?? (numFiatAmount > 0 && coinPriceInLocal > 0 ? numFiatAmount / coinPriceInLocal : 0);
  const insufficientBalance = numFiatAmount > 0 && totalCost > currentFiatBalance;

  useEffect(() => {
    if (!isVerified) {
      Alert.alert(
        'Verification Required',
        'Complete identity verification before buying crypto.',
        [
          { text: 'Cancel', style: 'cancel', onPress: () => router.back() },
          { text: 'Verify Now', onPress: () => router.replace('/kyc-verification/verification' as any) },
        ],
      );
    }
  }, [isVerified, router]);

  const formatLocal = useCallback(
    (val: number) =>
      `${currency.symbol}${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    [currency],
  );

  const formatCoinUsd = (val: number) =>
    `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: val < 1 ? 6 : 2 })}`;

  const handleBuy = useCallback(() => {
    if (!ensureAccess('tradingEnabled')) return;
    if (!selectedCoin) {
      Alert.alert('Select Token', 'Please select a token to buy.');
      return;
    }
    if (numFiatAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount.');
      return;
    }
    if (numFiatAmount < MIN_BUY) {
      Alert.alert('Amount Too Low', `Minimum buy amount is ${formatLocal(MIN_BUY)}.`);
      return;
    }
    if (numFiatAmount > MAX_BUY) {
      Alert.alert('Amount Too High', `Maximum buy amount is ${formatLocal(MAX_BUY)}.`);
      return;
    }
    if (totalCost > currentFiatBalance) {
      Alert.alert(
        'Insufficient Balance',
        `You need ${formatLocal(totalCost)}, but your wallet has ${formatLocal(currentFiatBalance)}.`,
      );
      return;
    }
    if (!selectedChain) {
      Alert.alert('Select Network', 'Please select a network for this purchase.');
      return;
    }
    setShowReview(true);
  }, [
    ensureAccess,
    selectedCoin,
    numFiatAmount,
    MIN_BUY,
    MAX_BUY,
    totalCost,
    currentFiatBalance,
    selectedChain,
    formatLocal,
  ]);

  const handleConfirmReview = useCallback(() => {
    setShowReview(false);
    setShowPinConfirm(true);
  }, []);

  const handleConfirmPin = useCallback(async (pin: string) => {
    if (!selectedCoin || !selectedChain) return;
    try {
      await buyCrypto({
        idempotencyKey,
        amount: numFiatAmount,
        token: selectedCoin.symbol,
        network: selectedChain.blockchain,
        pin,
      });
      setShowPinConfirm(false);
      setIdempotencyKey(String(uuid.v4()));
      Alert.alert(
        'Purchase Initiated',
        `Your purchase of ${cryptoReceived.toFixed(6)} ${selectedCoin.symbol} has been placed successfully.`,
        [{ text: 'OK', onPress: () => router.replace('/transaction/transactions?category=trade' as any) }],
      );
    } catch (err: any) {
      setShowPinConfirm(false);
      Alert.alert('Purchase Failed', err?.message || 'Could not complete the purchase. Please try again.');
    }
  }, [buyCrypto, idempotencyKey, numFiatAmount, selectedCoin, selectedChain, cryptoReceived, router]);

  const canBuy =
    numFiatAmount > 0 && !insufficientBalance && !!selectedCoin && !!selectedChain && !buyCryptoPending && !isQuoting;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.text,
          title: 'Buy Crypto',
        }}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <FeatureRestrictionNotice feature="tradingEnabled" />

        <TradeRateBar
          rate={liveRate}
          baseLabel="USD"
          currencyCode={currency.code}
          currencySymbol={currency.symbol}
        />

        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Payment Source</Text>
        <View
          style={[
            styles.fiatBalanceCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.fiatBalanceLeft}>
            <View
              style={[
                styles.walletIconCircle,
                { backgroundColor: colors.primary + '18' },
              ]}
            >
              <Wallet size={18} color={colors.primary} />
            </View>
            <View style={styles.fiatBalanceInfo}>
              <Text style={[styles.fiatBalanceLabel, { color: colors.textSecondary }]}>
                TCX WALLET ({currency.code})
              </Text>
              <Text style={[styles.fiatBalanceAmount, { color: colors.text }]}>
                {formatLocal(currentFiatBalance)}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.depositBtn, { backgroundColor: colors.primary + '15' }]}
            onPress={() => {
              if (!ensureAccess("fiatDepositsEnabled")) return;
              router.push({
                pathname: "/pay/deposit-fiat",
                params: { ...currency },
              })
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.depositBtnText, { color: colors.primary }]}>Deposit</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Select Cryptocurrency</Text>
          {selectedCoin ? (
            <TradeCoinCard
              coin={selectedCoin}
              priceText={formatCoinUsd(coinUsdPrice)}
              onPress={() => setShowCoinSelector(true)}
            />
          ) : (
            <View style={[styles.emptyAssets, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {buyTradeAssetsLoading ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text style={[styles.emptyAssetsText, { color: colors.textSecondary }]}>
                  No crypto is available to buy right now.
                </Text>
              )}
            </View>
          )}
          <TouchableOpacity
            style={[styles.selector, styles.networkSelector, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => setShowNetworkSelector(true)}
            disabled={availableChains.length === 0}
          >
            <View style={styles.selectorLeft}>
              <BlocksIcon size={18} color={colors.primary} />
              <View>
                <Text style={[styles.selectorTitle, { color: colors.text }]}>
                  {networkLabel}
                </Text>
                <Text style={[styles.selectorSub, { color: colors.textMuted }]}>
                  {selectedChain ? 'Network' : 'Tap to select a network'}
                </Text>
              </View>
            </View>
            <ChevronDown size={20} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        <TradeAmountCard
          label={`You Pay (${currency.code})`}
          amount={fiatAmount}
          onChangeAmount={setFiatAmount}
          currencyCode={currency.code}
          currencyFlag={currency.symbol}
          minAmount={MIN_BUY}
          maxAmount={MAX_BUY}
          formatLimit={formatLocal}
          balanceText={`Bal: ${formatLocal(currentFiatBalance)}`}
          onMaxPress={() => {
            if (currentFiatBalance > 0) {
              setFiatAmount(Math.floor(Math.min(currentFiatBalance, MAX_BUY)).toString());
            }
          }}
          errorText={
            insufficientBalance
              ? `Insufficient balance. Total is ${formatLocal(totalCost)}.`
              : undefined
          }
        />

        <TradeReceiveCard
          label="You Receive"
          receiveAmountText={`${cryptoReceived.toFixed(6)} ${coinSymbol}`}
          subText={isQuoting ? 'Fetching latest rate…' : `≈ $${(cryptoReceived * coinUsdPrice).toFixed(2)} USD`}
        />

        {/* Summary Breakdown (No wallet address shown) */}
        <TradeSummaryCard
          rows={[
            { label: 'Token Price', value: `${formatLocal(coinPriceInLocal)}` },
            { label: 'Network', value: networkLabel },
            { label: 'Buy Price', value: `${formatLocal(liveRate)} / USD` },
            { label: 'Total Payment', value: formatLocal(totalCost), highlight: true },
          ]}
        />

        {/* Notice */}
        <View style={[styles.infoBanner, { backgroundColor: colors.surfaceLight, borderColor: colors.border }]}>
          <Info size={16} color={colors.info} />
          <Text style={[styles.infoBannerText, { color: colors.textSecondary }]}>
            Payment will be processed and {coinSymbol || 'your crypto'} will be credited to your TenCoinx portfolio upon confirmation.
          </Text>
        </View>

        {/* Buy Action Button */}
        <TouchableOpacity
          style={[
            styles.submitBtn,
            {
              backgroundColor: colors.primary,
              opacity: canBuy ? 1 : 0.45,
            },
          ]}
          onPress={handleBuy}
          disabled={!canBuy}
        >
          {buyCryptoPending ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : isQuoting ? (
            <Text style={styles.submitBtnText}>Getting quote…</Text>
          ) : (
            <Text style={styles.submitBtnText}>
              Buy {coinSymbol || 'Crypto'} • {formatLocal(totalCost)}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Token Selector Modal */}
      <CoinSelector
        visible={showCoinSelector}
        onClose={() => setShowCoinSelector(false)}
        onSelect={(coin) => {
          setSelectedSymbol(coin.symbol);
          setShowCoinSelector(false);
        }}
        coins={availableCoins}
        title="Select Crypto to Buy"
      />

      {/* Dynamic Network Selector Modal */}
      <Modal visible={showNetworkSelector} transparent animationType="slide">
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' }}
          activeOpacity={1}
          onPress={() => setShowNetworkSelector(false)}
        >
          <View style={{ backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 40 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.text }}>Select Network</Text>
              <TouchableOpacity onPress={() => setShowNetworkSelector(false)}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 300 }}>
              {availableChains.map((chain) => (
                <TouchableOpacity
                  key={chain.blockchain}
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingVertical: 16,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                  }}
                  onPress={() => {
                    setSelectedChain(chain);
                    setShowNetworkSelector(false);
                  }}
                >
                  <Text style={{ fontSize: 16, color: colors.text, fontWeight: '600' }}>
                    {chain.displayName}
                  </Text>
                  {selectedChain?.blockchain === chain.blockchain && <Zap size={20} color={colors.primary} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Review Modal (No wallet address shown) */}
      <ReviewModal
        visible={showReview}
        onClose={() => setShowReview(false)}
        onConfirm={handleConfirmReview}
        title="Confirm Crypto Purchase"
        items={[
          { label: 'Asset', value: `${selectedCoin?.name ?? ''} (${coinSymbol})` },
          { label: 'Network', value: networkLabel },
          { label: 'Total Cost', value: formatLocal(totalCost) },
          { label: 'You Receive', value: `${cryptoReceived.toFixed(6)} ${coinSymbol}` },
        ]}
      />

      {/* Transaction PIN Modal */}
      <PinConfirmModal
        visible={showPinConfirm}
        onClose={() => setShowPinConfirm(false)}
        onConfirm={handleConfirmPin}
        title="Confirm Transaction PIN"
        subtitle="Enter your 4-digit PIN to authorize this buy order"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 48 },
  section: { marginBottom: 16 },
  sectionLabel: { fontSize: 13, fontWeight: '600', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  selectorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  networkSelector: { marginTop: 10 },
  selectorTitle: { fontSize: 15, fontWeight: '700' },
  selectorSub: { fontSize: 12, marginTop: 2 },
  emptyAssets: {
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  emptyAssetsText: { fontSize: 13, fontWeight: '600' },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
  },
  infoBannerText: { flex: 1, fontSize: 12, lineHeight: 18 },
  submitBtn: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  submitBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
  fiatBalanceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 18,
  },
  fiatBalanceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  walletIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fiatBalanceInfo: {
    justifyContent: 'center',
  },
  fiatBalanceLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  fiatBalanceAmount: {
    fontSize: 18,
    fontWeight: '800',
  },
  depositBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  depositBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
