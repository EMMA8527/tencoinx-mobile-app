import React, { useState, useCallback, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import {
  Info,
  ChevronDown,
  X,
  Zap,
  Blocks as BlocksIcon,
} from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import SupportedTokenSelector from '@/components/SupportedTokenSelector';
import ReviewModal from '@/components/ReviewModal';
import PinConfirmModal from '@/components/PinConfirmModal';
import { useApi } from '@/contexts/ApiContext';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { useTradeQuote } from '@/hooks/useTradeQuote';
import FeatureRestrictionNotice from '@/components/FeatureRestrictionNotice';
import { useCryptoApi } from '@/contexts/app/CryptoApiContext';
import { CryptoLogo } from '@/utils/crypto';
import TradeRateBar from '@/components/crypto/TradeRateBar';
import TradeSummaryCard from '@/components/crypto/TradeSummaryCard';
import { CryptoWithdrawableAsset, DisplayToken, TradeAsset } from '@/types/crypto';
//@ts-ignore
import uuid from 'react-native-uuid';

const normalizeAssetKey = (value?: string) =>
  String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');

export default function SellScreen() {
  const { colors, currency } = useTheme();
  const { isVerified } = useAuth();
  const { usdtRate, getLivePrice } = useApi();
  const {
    sellCrypto,
    sellCryptoPending,
    withdrawableAssetsData: heldAssets,
    withdrawableAssetsDataLoading,
    sellTradeAssetsQuery,
  } = useCryptoApi();
  const [sellTradeAssets, setSellTradeAssets] = useState<TradeAsset[]>([]);
  const [sellTradeAssetsLoading, setSellTradeAssetsLoading] = useState<boolean>(false);
  const [sellTradeAssetsError, setSellTradeAssetsError] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setSellTradeAssetsLoading(true);
    setSellTradeAssetsError(false);
    sellTradeAssetsQuery()
      .then((data) => {
        if (!active) return;
        setSellTradeAssets(data || []);
      })
      .catch((err) => {
        if (active) {
          setSellTradeAssetsError(true);
          console.error('Failed to fetch sell trade assets:', err);
        }
      })
      .finally(() => {
        if (active) setSellTradeAssetsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sellTradeAssetsQuery]);

  // Only holdings whose token and network are enabled for sell on the backend
  const withdrawableAssetsData: CryptoWithdrawableAsset[] = useMemo(() => {
    return heldAssets
      .map((asset) => {
        const tradeAsset = sellTradeAssets.find(
          (t) => normalizeAssetKey(t.symbol) === normalizeAssetKey(asset.symbol),
        );
        if (!tradeAsset) return null;
        const blockchains = asset.blockchains.filter((chain) =>
          tradeAsset.blockchains.some(
            (t) => normalizeAssetKey(t.blockchain) === normalizeAssetKey(chain.name),
          ),
        );
        return blockchains.length > 0 ? { ...asset, blockchains } : null;
      })
      .filter((asset): asset is CryptoWithdrawableAsset => asset !== null);
  }, [heldAssets, sellTradeAssets]);

  const router = useRouter();
  const params = useLocalSearchParams<{ coinId?: string }>();

  // Use real withdrawable assets just like send.tsx
  const [selectedCoin, setSelectedCoin] = useState<CryptoWithdrawableAsset | null>(null);
  const [selectedChain, setSelectedChain] = useState<{ name: string; balance: string } | null>(null);
  const [showAssetSelector, setShowAssetSelector] = useState(false);
  const [showNetworkSelector, setShowNetworkSelector] = useState(false);
  const [cryptoAmount, setCryptoAmount] = useState('');
  const [showReview, setShowReview] = useState(false);
  const [showPinConfirm, setShowPinConfirm] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => String(uuid.v4()));

  const { ensureAccess } = useFeatureAccess();

  // Initialize selected coin from params or withdrawableAssetsData
  useEffect(() => {
    if (withdrawableAssetsData && withdrawableAssetsData.length > 0) {
      if (params.coinId) {
        const found = withdrawableAssetsData.find(
          (a) => a.symbol?.toLowerCase() === params.coinId?.toLowerCase()
        );
        setSelectedCoin((found || withdrawableAssetsData[0]) as any);
      } else if (!selectedCoin) {
        setSelectedCoin(withdrawableAssetsData[0] as any);
      }
    }
  }, [withdrawableAssetsData, params.coinId]);

  // When selected coin changes, set initial chain to the first blockchain if available
  useEffect(() => {
    if (selectedCoin?.blockchains && selectedCoin.blockchains.length > 0) {
      setSelectedChain(selectedCoin.blockchains[0]);
    } else {
      setSelectedChain(null);
    }
  }, [selectedCoin]);

  const coinBalance = selectedChain ? parseFloat(selectedChain.balance || '0') : 0;
  const numCryptoAmount = parseFloat(cryptoAmount) || 0;

  const { quote: quoteData, isQuoting } = useTradeQuote(
    numCryptoAmount > 0 && selectedCoin
      ? {
        action: 'sell',
        token: selectedCoin.symbol,
        amount: numCryptoAmount,
        network: selectedChain?.name,
        amountType: 'crypto',
        currency: currency.code,
      }
      : null,
  );

  // Rate and pricing
  const liveRate = quoteData?.exchangeRate ?? usdtRate.sell;
  const livePrice = selectedCoin ? getLivePrice(selectedCoin.symbol) : 1;
  const coinUsdPrice = quoteData?.tokenUsdPrice ?? livePrice ?? 1;
  const coinPriceInLocal = quoteData?.tokenPriceInLocal ?? (coinUsdPrice * liveRate);

  const netReceived = quoteData?.netReceived ?? (numCryptoAmount * coinPriceInLocal);
  const insufficientBalance = !!selectedChain && numCryptoAmount > coinBalance;
  const canSell =
    numCryptoAmount > 0 && !!selectedChain && !insufficientBalance && !sellCryptoPending && !isQuoting;

  const formatLocal = useCallback(
    (val: number) =>
      `${currency.symbol}${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    [currency],
  );

  // Available tokens for SupportedTokenSelector (matches send.tsx)
  const displayTokens: DisplayToken[] = useMemo(() => {
    if (!withdrawableAssetsData || withdrawableAssetsData.length === 0) return [];
    return withdrawableAssetsData.map((asset) => ({
      id: asset.symbol,
      symbol: asset.symbol,
      name: asset.name,
      logo: CryptoLogo(asset.symbol),
    }));
  }, [withdrawableAssetsData]);

  // Handle asset select
  const handleAssetSelect = useCallback(
    (token: DisplayToken) => {
      const found = withdrawableAssetsData?.find(
        (a) => normalizeAssetKey(a.symbol) === normalizeAssetKey(token.symbol),
      );
      if (found) {
        setSelectedCoin(found as any);
      }
      setShowAssetSelector(false);
    },
    [withdrawableAssetsData],
  );

  useEffect(() => {
    if (!isVerified) {
      Alert.alert(
        'Verification Required',
        'Complete identity verification before selling crypto.',
        [
          { text: 'Cancel', style: 'cancel', onPress: () => router.back() },
          { text: 'Verify Now', onPress: () => router.replace('/kyc-verification/verification' as any) },
        ],
      );
    }
  }, [isVerified, router]);

  const handleQuickPercent = useCallback(
    (pct: number) => {
      if (coinBalance <= 0) return;
      const amt = (coinBalance * pct) / 100;
      setCryptoAmount(amt.toFixed(6));
    },
    [coinBalance],
  );

  const handleSell = useCallback(() => {
    if (!ensureAccess('tradingEnabled')) return;
    if (!selectedCoin) {
      Alert.alert('Select Token', 'Please select a token to sell.');
      return;
    }
    if (!selectedChain) {
      Alert.alert('Select Network', 'Please select a network to view and sell your balance.');
      return;
    }
    if (numCryptoAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount to sell.');
      return;
    }
    if (numCryptoAmount > coinBalance) {
      Alert.alert('Insufficient Balance', `You only have ${coinBalance.toFixed(6)} ${selectedCoin.symbol} on ${selectedChain.name}.`);
      return;
    }
    setShowReview(true);
  }, [
    ensureAccess,
    selectedCoin,
    selectedChain,
    numCryptoAmount,
    coinBalance,
  ]);

  const handleConfirmReview = useCallback(() => {
    setShowReview(false);
    setShowPinConfirm(true);
  }, []);

  const handleConfirmPin = useCallback(async (pin: string) => {
    if (!selectedCoin || !selectedChain) return;
    try {
      await sellCrypto({
        idempotencyKey,
        amount: numCryptoAmount,
        token: selectedCoin.symbol,
        network: selectedChain.name,
        pin,
      });
      setShowPinConfirm(false);
      setIdempotencyKey(String(uuid.v4()));
      Alert.alert(
        'Sell Order Placed',
        `Successfully submitted sell order for ${numCryptoAmount} ${selectedCoin.symbol}. Funds will credit your fiat wallet upon confirmation.`,
        [{ text: 'OK', onPress: () => router.replace('/transaction/transactions?category=trade' as any) }],
      );
    } catch (err: any) {
      setShowPinConfirm(false);
      Alert.alert('Sell Failed', err?.message || 'Could not execute the sell order. Please try again.');
    }
  }, [selectedCoin, selectedChain, numCryptoAmount, idempotencyKey, sellCrypto, router]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.text,
          title: 'Sell Crypto',
        }}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <FeatureRestrictionNotice feature="tradingEnabled" />

        {/* Real-time Rate Indicator */}
        <TradeRateBar
          rate={liveRate}
          currencyCode={currency.code}
          currencySymbol={currency.symbol}
        />

        {/* Balance Card - Matching Withdrawal Screen (send.tsx) exactly */}
        <View style={[styles.balanceCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.balanceHeader}>
            <Image
              source={{ uri: CryptoLogo(selectedCoin?.symbol || 'USDC') }}
              style={styles.balanceCoinLogo}
              contentFit="contain"
            />
            <View style={styles.balanceInfo}>
              <Text style={[styles.balanceCoinName, { color: colors.text }]}>
                {selectedCoin?.name || 'Select Token'}
              </Text>
              <Text style={[styles.balanceLabel, { color: colors.textSecondary }]}>Available Balance</Text>
            </View>
            <TouchableOpacity
              style={[styles.changeCoinBtn, { backgroundColor: colors.primary + '15' }]}
              onPress={() => setShowAssetSelector(true)}
            >
              <Text style={[styles.changeCoinText, { color: colors.primary }]}>Change</Text>
              <ChevronDown size={14} color={colors.primary} />
            </TouchableOpacity>
          </View>
          <View style={styles.balanceRow}>
            {selectedChain ? (
              <Text style={[styles.balanceAmount, { color: colors.text }]}>
                {coinBalance.toFixed(6)}{' '}
                <Text style={[styles.balanceSymbol, { color: colors.textSecondary }]}>
                  {selectedCoin?.symbol}
                </Text>
              </Text>
            ) : (
              <Text style={[{ fontSize: 14, color: colors.textMuted, fontStyle: 'italic' }]}>
                Select a network to view balance
              </Text>
            )}
          </View>
        </View>

        {/* Dynamic Network Selection - Matching Withdrawal Screen (send.tsx) */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Network</Text>
          <TouchableOpacity
            style={[styles.selector, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => setShowNetworkSelector(true)}
          >
            <View style={styles.selectorLeft}>
              <BlocksIcon size={18} color={colors.primary} />
              <View>
                <Text style={[styles.selectorTitle, { color: colors.text }]}>
                  {selectedChain ? selectedChain.name : 'Select Network'}
                </Text>
                <Text style={[styles.selectorSub, { color: colors.textMuted }]}>
                  {selectedChain ? 'Selected network' : 'Tap to select a network'}
                </Text>
              </View>
            </View>
            <ChevronDown size={20} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Sell Amount Input Card */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Amount to Sell</Text>
          <View style={[styles.amountBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <TextInput
              style={[styles.amountInput, { color: colors.text }]}
              placeholder="0.00"
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
              value={cryptoAmount}
              onChangeText={setCryptoAmount}
            />
            <View style={styles.amountRight}>
              <Text style={[styles.amountSuffix, { color: colors.textSecondary }]}>
                {selectedCoin?.symbol || 'USDT'}
              </Text>
              <TouchableOpacity
                style={[styles.sendMaxBtn, { backgroundColor: colors.primary + '15' }]}
                onPress={() => handleQuickPercent(100)}
              >
                <Zap size={12} color={colors.primary} />
                <Text style={[styles.sendMaxText, { color: colors.primary }]}>MAX</Text>
              </TouchableOpacity>
            </View>
          </View>

          {insufficientBalance && (
            <Text style={[styles.errorText, { color: colors.danger }]}>
              Insufficient balance. Available: {coinBalance.toFixed(6)} {selectedCoin?.symbol}
            </Text>
          )}

          {/* Equivalent in opposite currency (fiat) or dollar */}
          {numCryptoAmount > 0 && (
            <Text style={{ fontSize: 13, color: colors.primary, marginTop: 6, fontWeight: '600' }}>
              ≈ {formatLocal(netReceived)} {currency.code} • ${(numCryptoAmount * coinUsdPrice).toFixed(2)} USD
            </Text>
          )}

          {/* Quick percentage chips */}
          <View style={styles.quickPercentRow}>
            {[25, 50, 75, 100].map((pct) => (
              <TouchableOpacity
                key={pct}
                style={[styles.pctChip, { backgroundColor: colors.surfaceLight, borderColor: colors.border }]}
                onPress={() => handleQuickPercent(pct)}
              >
                <Text style={[styles.pctChipText, { color: colors.textSecondary }]}>{pct}%</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* You Receive (Fiat) */}
        <View style={[styles.receiveCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.receiveLabel, { color: colors.textSecondary }]}>You Receive (Estimated)</Text>
          <Text style={[styles.receiveAmount, { color: colors.text }]}>
            {formatLocal(netReceived)}
          </Text>
          <Text style={[styles.receiveSub, { color: colors.textMuted }]}>
            {isQuoting ? 'Fetching latest rate…' : `Credited directly to your ${currency.code} fiat balance`}
          </Text>
        </View>

        {/* Summary Breakdown */}
        <TradeSummaryCard
          rows={[
            { label: 'Token', value: `${selectedCoin?.name || ''} (${selectedCoin?.symbol || ''})` },
            { label: 'Network', value: selectedChain?.name || 'Not selected' },
            { label: 'Sell Price', value: `${formatLocal(liveRate)} / USD` },
            { label: 'You Receive', value: formatLocal(netReceived), highlight: true },
          ]}
        />

        {/* Notice */}
        <View style={[styles.infoBanner, { backgroundColor: colors.surfaceLight, borderColor: colors.border }]}>
          <Info size={16} color={colors.info} />
          <Text style={[styles.infoBannerText, { color: colors.textSecondary }]}>
            Funds will be deducted from your {selectedChain?.name || 'crypto'} balance and {formatLocal(netReceived)} will be credited to your TenCoinx fiat wallet.
          </Text>
        </View>

        {/* Sell Button */}
        <TouchableOpacity
          style={[
            styles.submitBtn,
            {
              backgroundColor: colors.danger,
              opacity: canSell ? 1 : 0.45,
            },
          ]}
          onPress={handleSell}
          disabled={!canSell}
        >
          {sellCryptoPending ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : isQuoting ? (
            <Text style={styles.submitBtnText}>Getting quote…</Text>
          ) : (
            <Text style={styles.submitBtnText}>
              Sell {selectedCoin?.symbol || 'Crypto'} • {formatLocal(netReceived)}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Supported Token Selector Modal - Matches send.tsx */}
      <SupportedTokenSelector
        visible={showAssetSelector}
        onClose={() => setShowAssetSelector(false)}
        onSelect={handleAssetSelect}
        tokens={displayTokens}
        title="Select Crypto to Sell"
        loading={sellTradeAssetsLoading || withdrawableAssetsDataLoading}
        emptyMessage={
          sellTradeAssetsError
            ? 'Sellable assets could not be loaded. Please try again later.'
            : 'No tradable assets with an available balance.'
        }
      />

      {/* Dynamic Network Selector Modal - Matches send.tsx */}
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
              {selectedCoin?.blockchains?.map((chain) => (
                <TouchableOpacity
                  key={chain.name}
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
                  <View>
                    <Text style={{ fontSize: 16, color: colors.text, fontWeight: '600', marginBottom: 4 }}>
                      {chain.name}
                    </Text>
                    <Text style={{ fontSize: 13, color: colors.textMuted }}>
                      Bal: {parseFloat(chain.balance || '0').toFixed(6)}
                    </Text>
                  </View>
                  {selectedChain?.name === chain.name && <Zap size={20} color={colors.primary} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Review Modal */}
      <ReviewModal
        visible={showReview}
        onClose={() => setShowReview(false)}
        onConfirm={handleConfirmReview}
        title="Confirm Crypto Sell"
        items={[
          { label: 'Asset', value: `${selectedCoin?.name} (${selectedCoin?.symbol})` },
          { label: 'Network', value: selectedChain?.name || '' },
          { label: 'Amount Sold', value: `${numCryptoAmount} ${selectedCoin?.symbol}` },
          { label: 'You Receive', value: formatLocal(netReceived) },
        ]}
      />

      {/* Transaction PIN Modal */}
      <PinConfirmModal
        visible={showPinConfirm}
        onClose={() => setShowPinConfirm(false)}
        onConfirm={handleConfirmPin}
        title="Confirm Transaction PIN"
        subtitle="Enter your 4-digit PIN to authorize this sell order"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 48 },

  balanceCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  balanceCoinLogo: { width: 40, height: 40, borderRadius: 20 },
  balanceInfo: { flex: 1, marginLeft: 12 },
  balanceCoinName: { fontSize: 16, fontWeight: '700' },
  balanceLabel: { fontSize: 12, marginTop: 2 },
  changeCoinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  changeCoinText: { fontSize: 13, fontWeight: '600' },
  balanceRow: { marginLeft: 52 },
  balanceAmount: { fontSize: 22, fontWeight: '700' },
  balanceSymbol: { fontSize: 16, fontWeight: '500' },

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
  selectorTitle: { fontSize: 15, fontWeight: '700' },
  selectorSub: { fontSize: 12, marginTop: 2 },

  amountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  amountInput: {
    flex: 1,
    fontSize: 22,
    fontWeight: '700',
  },
  amountRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  amountSuffix: {
    fontSize: 14,
    fontWeight: '700',
  },
  sendMaxBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  sendMaxText: {
    fontSize: 11,
    fontWeight: '800',
  },
  errorText: { fontSize: 12, fontWeight: '500', marginTop: 6 },
  quickPercentRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  pctChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 0.5,
  },
  pctChipText: {
    fontSize: 12,
    fontWeight: '600',
  },

  receiveCard: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  receiveLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  receiveAmount: { fontSize: 24, fontWeight: '800', marginBottom: 4 },
  receiveSub: { fontSize: 12 },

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
});
