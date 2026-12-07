import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { ChevronDown, ArrowDownUp, AlertTriangle } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { topCoins, Coin } from '@/constants/coins';
import CoinSelector from '@/components/CoinSelector';
import ReviewModal from '@/components/ReviewModal';
import { useApi } from '@/contexts/ApiContext';
import { useRemoteConfig } from '@/contexts/RemoteConfigContext';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import FeatureRestrictionNotice from '@/components/FeatureRestrictionNotice';

export default function ConvertScreen() {
  const { colors, t } = useTheme();
  const { isVerified } = useAuth();
  const { convertCrypto, getCoinBalance, getLivePrice } = useApi();
  const router = useRouter();

  useEffect(() => {
    if (!isVerified) {
      Alert.alert(
        'Verification Required',
        'You must complete identity verification before converting crypto.',
        [
          { text: 'Cancel', style: 'cancel', onPress: () => router.back() },
          { text: 'Verify Now', onPress: () => router.replace('/kyc-verification/verification' as any) },
        ]
      );
    }
  }, [isVerified, router]);
  const [fromCoin, setFromCoin] = useState<Coin>(topCoins.find((c: Coin) => c.symbol === 'USDT') || topCoins[0]);
  const [toCoin, setToCoin] = useState<Coin>(topCoins.find((c: Coin) => c.symbol === 'BTC') || topCoins[1]);
  const [amount, setAmount] = useState('');
  const [selectorTarget, setSelectorTarget] = useState<'from' | 'to'>('from');
  const [showCoinSelector, setShowCoinSelector] = useState(false);
  const [showReview, setShowReview] = useState(false);

  const { platformStatus } = useRemoteConfig();
  const { ensureAccess } = useFeatureAccess();

  const MIN_CONVERT = platformStatus.cryptoConvertMin;
  const MAX_CONVERT = platformStatus.cryptoConvertMax;

  const numAmount = parseFloat(amount) || 0;
  const fromLivePrice = getLivePrice(fromCoin.symbol) ?? fromCoin.price;
  const toLivePrice = getLivePrice(toCoin.symbol) ?? toCoin.price;
  const conversionRate = fromLivePrice / toLivePrice;
  const feePercent = 0.5;
  const feeAmount = numAmount * (feePercent / 100);
  const netFromAmount = numAmount - feeAmount;
  const convertedAmount = netFromAmount * conversionRate;

  const fromBalance = getCoinBalance(fromCoin.symbol) || (fromCoin.symbol === 'USDT' ? 2500 : fromCoin.symbol === 'BTC' ? 0.045 : 1.25);
  const toBalance = getCoinBalance(toCoin.symbol) || (toCoin.symbol === 'USDT' ? 2500 : toCoin.symbol === 'BTC' ? 0.045 : 1.25);

  const handleSwap = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const temp = fromCoin;
    setFromCoin(toCoin);
    setToCoin(temp);
    setAmount('');
  }, [fromCoin, toCoin]);

  const usdValue = numAmount * fromLivePrice;

  const handleConvert = useCallback(() => {
    if (!ensureAccess('tradingEnabled')) return;
    if (numAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount.');
      return;
    }
    if (usdValue < MIN_CONVERT) {
      Alert.alert('Below Minimum', `Minimum conversion value is ${MIN_CONVERT.toLocaleString()}.`);
      return;
    }
    if (usdValue > MAX_CONVERT) {
      Alert.alert('Exceeds Limit', `Maximum conversion value per transaction is ${MAX_CONVERT.toLocaleString()}.`);
      return;
    }
    setShowReview(true);
  }, [numAmount, usdValue, MIN_CONVERT, MAX_CONVERT, ensureAccess]);

  const handleConfirm = useCallback(async () => {
    setShowReview(false);
    console.log('[Convert] Executing conversion...');
    const result = await convertCrypto.mutateAsync({
      from: fromCoin.symbol,
      to: toCoin.symbol,
      amount: numAmount,
    });
    console.log('[Convert] Result:', result);
    const details = JSON.stringify([
      { label: 'From', value: `${numAmount} ${fromCoin.symbol}` },
      { label: 'To', value: `${(result.toAmount || convertedAmount).toFixed(6)} ${toCoin.symbol}`, highlight: true },
      { label: 'Rate', value: `1 ${fromCoin.symbol} = ${(result.rate || conversionRate).toFixed(6)} ${toCoin.symbol}` },
      { label: `Fee (${feePercent}%)`, value: `${(result.fee || feeAmount).toFixed(6)} ${fromCoin.symbol}` },
      { label: 'Source', value: 'TENCOINX' },
    ]);
    router.push({
      pathname: '/transaction/transaction-success' as any,
      params: {
        type: 'convert',
        title: 'Conversion Successful!',
        subtitle: `${fromCoin.symbol} → ${toCoin.symbol}`,
        amount: `+${(result.toAmount || convertedAmount).toFixed(6)} ${toCoin.symbol}`,
        details,
      },
    });
    setAmount('');
  }, [numAmount, fromCoin, toCoin, convertedAmount, conversionRate, feePercent, feeAmount, router, convertCrypto]);

  const openSelector = (target: 'from' | 'to') => {
    setSelectorTarget(target);
    setShowCoinSelector(true);
  };

  const handleCoinSelect = useCallback((coin: Coin) => {
    if (selectorTarget === 'from') setFromCoin(coin);
    else setToCoin(coin);
  }, [selectorTarget]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ headerStyle: { backgroundColor: colors.headerBg }, headerTintColor: colors.text, title: 'Convert' }} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <FeatureRestrictionNotice feature="tradingEnabled" />

        <View style={[styles.platformFeeBar, { backgroundColor: colors.warning + '10', borderColor: colors.warning + '30' }]}>
          <Text style={[styles.platformFeeLabel, { color: colors.warning }]}>{t('platformFee')}: {feePercent}%</Text>
          <Text style={[styles.platformFeeNote, { color: colors.textMuted }]}>{t('chargedOn')}</Text>
        </View>

        <View style={[styles.coinCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardLabel, { color: colors.textSecondary }]}>From</Text>
          <TouchableOpacity style={styles.coinRow} onPress={() => openSelector('from')}>
            <Image source={{ uri: fromCoin.logo }} style={styles.coinLogo} contentFit="contain" />
            <View style={styles.coinInfo}>
              <Text style={[styles.coinName, { color: colors.text }]}>{fromCoin.symbol}</Text>
              <Text style={[styles.coinBalance, { color: colors.textSecondary }]}>Balance: {fromBalance.toLocaleString()}</Text>
            </View>
            <ChevronDown size={20} color={colors.textMuted} />
          </TouchableOpacity>
          <TextInput
            style={[styles.amountInput, { color: colors.text }]}
            placeholder="0.00"
            placeholderTextColor={colors.textMuted}
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
          />
          <View style={styles.limitsRow}>
            <Text style={[styles.limitsText, { color: colors.textMuted }]}>Min: ${MIN_CONVERT} USD equiv.</Text>
            <Text style={[styles.limitsText, { color: colors.textMuted }]}>Max: ${MAX_CONVERT.toLocaleString()} USD equiv.</Text>
          </View>
          {usdValue > 0 && usdValue < MIN_CONVERT && (
            <Text style={[styles.limitWarning, { color: colors.danger }]}>Minimum conversion value is ${MIN_CONVERT.toLocaleString()}.</Text>
          )}
          {usdValue > MAX_CONVERT && (
            <Text style={[styles.limitWarning, { color: colors.danger }]}>Maximum conversion value is ${MAX_CONVERT.toLocaleString()}.</Text>
          )}
        </View>

        <View style={styles.swapContainer}>
          <TouchableOpacity style={[styles.swapBtn, { backgroundColor: colors.primary }]} onPress={handleSwap}>
            <ArrowDownUp size={20} color="#FFF" />
          </TouchableOpacity>
        </View>

        <View style={[styles.coinCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardLabel, { color: colors.textSecondary }]}>To</Text>
          <TouchableOpacity style={styles.coinRow} onPress={() => openSelector('to')}>
            <Image source={{ uri: toCoin.logo }} style={styles.coinLogo} contentFit="contain" />
            <View style={styles.coinInfo}>
              <Text style={[styles.coinName, { color: colors.text }]}>{toCoin.symbol}</Text>
              <Text style={[styles.coinBalance, { color: colors.textSecondary }]}>Balance: {toBalance.toLocaleString()}</Text>
            </View>
            <ChevronDown size={20} color={colors.textMuted} />
          </TouchableOpacity>
          <Text style={[styles.resultAmount, { color: colors.text }]}>
            {convertedAmount > 0 ? convertedAmount.toFixed(6) : '0.00'}
          </Text>
        </View>

        <View style={[styles.rateCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.rateRow}>
            <Text style={[styles.rateLabel, { color: colors.textSecondary }]}>Rate</Text>
            <Text style={[styles.rateValue, { color: colors.text }]}>
              1 {fromCoin.symbol} = {conversionRate.toFixed(6)} {toCoin.symbol}
            </Text>
          </View>
          <View style={[styles.rateDivider, { backgroundColor: colors.border }]} />
          <View style={styles.rateRow}>
            <Text style={[styles.rateLabel, { color: colors.textSecondary }]}>Fee ({feePercent}%)</Text>
            <Text style={[styles.rateValue, { color: colors.warning }]}>
              ~{feeAmount.toFixed(4)} {fromCoin.symbol}
            </Text>
          </View>
          <View style={[styles.rateDivider, { backgroundColor: colors.border }]} />
          <View style={styles.rateRow}>
            <Text style={[styles.rateLabelBold, { color: colors.text }]}>You Receive</Text>
            <Text style={[styles.rateValueBold, { color: colors.text }]}>
              {convertedAmount > 0 ? convertedAmount.toFixed(6) : '0.00000'} {toCoin.symbol}
            </Text>
          </View>
        </View>

        <View style={[styles.warningBox, { backgroundColor: colors.warning + '12', borderColor: colors.warning + '30' }]}>
          <AlertTriangle size={16} color={colors.warning} />
          <Text style={[styles.warningText, { color: colors.warning }]}>
            Conversion rates are live and may change. Final amount calculated at confirmation.
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: colors.primary, opacity: numAmount > 0 && usdValue >= MIN_CONVERT && usdValue <= MAX_CONVERT ? 1 : 0.5 }]}
          onPress={handleConvert}
          disabled={numAmount <= 0 || usdValue < MIN_CONVERT || usdValue > MAX_CONVERT}
        >
          <Text style={styles.actionBtnText}>Review Convert</Text>
        </TouchableOpacity>
      </ScrollView>

      <CoinSelector visible={showCoinSelector} onClose={() => setShowCoinSelector(false)} onSelect={handleCoinSelect} title={selectorTarget === 'from' ? 'Convert From' : 'Convert To'} />
      <ReviewModal
        visible={showReview}
        onClose={() => setShowReview(false)}
        onConfirm={handleConfirm}
        title="Confirm Conversion"
        items={[
          { label: 'From', value: `${numAmount} ${fromCoin.symbol}`, highlight: true },
          { label: 'To', value: `${convertedAmount.toFixed(6)} ${toCoin.symbol}`, highlight: true },
          { label: 'Rate', value: `1 ${fromCoin.symbol} = ${conversionRate.toFixed(6)} ${toCoin.symbol}` },
          { label: `Fee (${feePercent}%)`, value: `${feeAmount.toFixed(6)} ${fromCoin.symbol}` },
          { label: 'You Receive', value: `${convertedAmount.toFixed(6)} ${toCoin.symbol}` },
        ]}
        warning="Conversion is instant and irreversible. Please confirm the details above."
        confirmText="Confirm Convert"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 40 },
  coinCard: { borderRadius: 16, borderWidth: 1, padding: 18 },
  cardLabel: { fontSize: 13, fontWeight: '500' as const, marginBottom: 12 },
  coinRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  coinLogo: { width: 44, height: 44, borderRadius: 22 },
  coinInfo: { flex: 1 },
  coinName: { fontSize: 18, fontWeight: '700' as const },
  coinBalance: { fontSize: 13, marginTop: 2 },
  amountInput: { fontSize: 30, fontWeight: '700' as const },
  limitsRow: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, marginTop: 8, paddingHorizontal: 2 },
  limitsText: { fontSize: 11 },
  limitWarning: { fontSize: 12, marginTop: 4, paddingHorizontal: 2 },
  resultAmount: { fontSize: 30, fontWeight: '700' as const },
  swapContainer: { alignItems: 'center', marginVertical: 10 },
  swapBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  rateCard: { borderRadius: 14, borderWidth: 1, padding: 4, marginTop: 24 },
  rateRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 13 },
  rateDivider: { height: 0.5, marginHorizontal: 16 },
  rateLabel: { fontSize: 14 },
  rateValue: { fontSize: 14, fontWeight: '600' as const },
  rateLabelBold: { fontSize: 14, fontWeight: '700' as const },
  rateValueBold: { fontSize: 14, fontWeight: '700' as const },
  warningBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 16, padding: 14, borderRadius: 12, borderWidth: 1 },
  warningText: { flex: 1, fontSize: 12, lineHeight: 18 },
  actionBtn: { height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginTop: 24 },
  actionBtnText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' as const },
  platformFeeBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 10, borderWidth: 1, marginBottom: 16 },
  platformFeeLabel: { fontSize: 13, fontWeight: '700' as const },
  platformFeeNote: { fontSize: 11 },
});
