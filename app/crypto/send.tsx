import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  Platform,
  Animated,
} from 'react-native';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import {
  ChevronDown,
  AlertTriangle,
  QrCode,
  X,
  Info,
  Camera,
  Zap,
  ArrowUpRight,
  BlocksIcon,
  Loader,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import PinConfirmModal from '@/components/PinConfirmModal';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import FeatureRestrictionNotice from '@/components/FeatureRestrictionNotice';
import { useCryptoApi } from '@/contexts/app/CryptoApiContext';
import { CryptoWithdrawableAsset, DisplayToken } from '@/types/crypto';
import { CryptoLogo } from '@/utils/crypto';
import SupportedTokenSelector from '@/components/SupportedTokenSelector';
import { useWithdrawFeeEstimate } from '@/hooks/useWithdrawFeeEstimate';
//@ts-ignore
import uuid from 'react-native-uuid';

export default function SendScreen() {
  const { colors, formatUsd } = useTheme();
  const { isVerified } = useAuth();
  const formatAmount = formatUsd;
  const { ensureAccess } = useFeatureAccess();
  const { withdrawableAssetsData, withdrawableAssetsDataLoading, withdrawCrypto, withdrawCryptoPending } = useCryptoApi();

  const router = useRouter();
  const { coinId } = useLocalSearchParams<{ coinId: string }>();

  useEffect(() => {
    if (!isVerified) {
      Alert.alert(
        'Verification Required',
        'You must complete identity verification before sending crypto.',
        [
          { text: 'Cancel', style: 'cancel', onPress: () => router.back() },
          { text: 'Verify Now', onPress: () => router.replace('/kyc-verification/verification' as any) },
        ]
      );
    }
  }, [isVerified, router]);

  const [selectedCoin, setSelectedCoin] = useState<CryptoWithdrawableAsset | null>(null);
  const [selectedChain, setSelectedChain] = useState<{ name: string, balance: string } | null>(null);
  const [amount, setAmount] = useState('');
  const [usdAmount, setUsdAmount] = useState('');
  const [inputMode, setInputMode] = useState<'crypto' | 'usd'>('usd');
  const [recipient, setRecipient] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(uuid.v4());
  const [showAssetSelector, setShowAssetSelector] = useState(false);
  const [showNetworkSelector, setShowNetworkSelector] = useState(false);
  const [showPinConfirm, setShowPinConfirm] = useState(false);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [scannedOnce, setScannedOnce] = useState<boolean>(false);

  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {

    if (withdrawableAssetsData?.length > 0) {
      const defaultCoin = withdrawableAssetsData[0] as any;
      if (coinId) {
        const found = withdrawableAssetsData?.find(a => a.symbol?.toLocaleLowerCase() === coinId?.toLocaleLowerCase());
        setSelectedCoin(found || defaultCoin);
      } else {
        setSelectedCoin(defaultCoin);
      }
    }

  }, [withdrawableAssetsData]);

  useEffect(() => {

    if (selectedCoin) {
      setSelectedChain(null);
    } else {
      setSelectedChain(null);
    }
  }, [selectedCoin, withdrawableAssetsData]);

  const coinBalance = selectedChain ? parseFloat(selectedChain.balance) || 0 : 0;
  // TODO: Use real fiat price if available
  const coinPrice = 1;

  const numAmount = parseFloat(amount) || 0;
  const usdValue = numAmount * coinPrice;
  const insufficientBalance = !!selectedChain && numAmount > coinBalance;

  // OpenXSwitch takes the network fee out of the amount sent, so the balance drops by exactly `numAmount`
  const { estimate: feeEstimate, isEstimating: isEstimatingFee, error: feeError } = useWithdrawFeeEstimate(
    selectedCoin && selectedChain && numAmount > 0 && !insufficientBalance && recipient.trim()
      ? { token: selectedCoin.symbol, chain: selectedChain.name, address: recipient.trim(), amount: String(numAmount) }
      : null,
  );
  const networkFee = feeEstimate?.fee ?? 0;
  const feeToken = feeEstimate?.feeToken ?? selectedCoin?.symbol;
  const recipientReceives = feeEstimate?.receiveAmount ?? numAmount;
  const totalSend = numAmount;

  const displayTokens = useMemo(() => {
    if (withdrawableAssetsData?.length > 0) {
      return withdrawableAssetsData?.map(asset => ({
        id: asset.symbol,
        symbol: asset.symbol,
        name: asset.name,
        logo: CryptoLogo(asset.symbol),
      } as DisplayToken));
    }
    return []
  }, [withdrawableAssetsData]);

  const handleCryptoAmountChange = useCallback((val: string) => {
    setAmount(val);
    const num = parseFloat(val) || 0;
    setUsdAmount(num > 0 ? (num * coinPrice).toFixed(2) : '');
  }, [coinPrice]);

  const handleUsdAmountChange = useCallback((val: string) => {
    setUsdAmount(val);
    const num = parseFloat(val) || 0;
    setAmount(num > 0 ? (num / coinPrice).toFixed(8) : '');
  }, [coinPrice]);

  const handleSendMax = useCallback(() => {
    if (!selectedChain) {
      Alert.alert('Select Network', 'Please select a network first.');
      return;
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const maxAmount = Math.max(0, coinBalance);
    setAmount(maxAmount.toFixed(8));
    setUsdAmount((maxAmount * coinPrice).toFixed(2));

    Animated.sequence([
      Animated.timing(pulseAnim, { toValue: 1.05, duration: 100, useNativeDriver: true }),
      Animated.timing(pulseAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();
  }, [coinBalance, coinPrice, pulseAnim, selectedChain]);

  const handleAssetSelect = useCallback((token: DisplayToken) => {
    if (withdrawableAssetsData?.length) {
      const asset = withdrawableAssetsData?.find(a => a.symbol === token.id);
      if (asset) setSelectedCoin(asset as any);
      setAmount('');
      setUsdAmount('');
    }
  }, [withdrawableAssetsData]);

  const handleSend = useCallback(() => {
    if (!ensureAccess('cryptoWithdrawalsEnabled')) return;
    if (numAmount <= 0) { Alert.alert('Invalid Amount', 'Please enter a valid amount.'); return; }
    if (!recipient.trim()) { Alert.alert('Missing Recipient', 'Please enter a recipient address.'); return; }
    if (!selectedCoin) { Alert.alert('Select Asset', 'Please select an asset.'); return; }
    if (!selectedChain) { Alert.alert('Select Network', 'Please select a network first.'); return; }
    if (numAmount > coinBalance) {
      Alert.alert('Insufficient Balance', `You don't have enough ${selectedCoin.symbol} on ${selectedChain.name}. Available: ${coinBalance.toFixed(6)}`);
      return;
    }

    setShowPinConfirm(true);
  }, [numAmount, recipient, selectedCoin, selectedChain, coinBalance, ensureAccess]);

  const handleConfirm = useCallback(async (pin: string) => {
    setShowPinConfirm(false);
    if (!selectedCoin || !selectedChain) return;

    try {
      await withdrawCrypto({
        idempotencyKey,
        token: selectedCoin.symbol,
        chain: selectedChain.name,
        address: recipient,
        amount: totalSend.toString(),
        pin: pin,
      });

      router.push({
        pathname: '/transaction/transaction-success' as any,
        params: {
          type: 'send',
          title: 'Withdrawal Initiated!',
          subtitle: `${selectedCoin.symbol} sent to wallet ${recipient?.slice(0, 6)}...`,
          amount: `-${totalSend.toFixed(6)} ${selectedCoin.symbol}`,
        },
      });

      setAmount('');
      setUsdAmount('');
      setRecipient('');
    } catch (error: any) {
      Alert.alert('Withdrawal Failed', error?.message || 'An error occurred during withdrawal.');
    }
  }, [totalSend, selectedCoin, selectedChain, recipient, withdrawCrypto, router]);

  const handleQRScan = useCallback(async () => {
    if (Platform.OS === 'web') {
      Alert.alert('QR Scanner', 'QR code scanning is not available on web. Please paste the address manually.');
      return;
    }
    if (!cameraPermission?.granted) {
      const res = await requestCameraPermission();
      if (!res.granted) {
        Alert.alert('Permission Required', 'Please grant camera access to scan QR codes.');
        return;
      }
    }
    setScannedOnce(false);
    setShowQRScanner(true);
  }, [cameraPermission, requestCameraPermission]);

  const canSend =
    numAmount > 0 && !!recipient.trim() && !!selectedChain && !insufficientBalance && !isEstimatingFee && !withdrawCryptoPending;

  const toggleInputMode = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setInputMode(prev => prev === 'crypto' ? 'usd' : 'crypto');
  }, []);

  if (withdrawableAssetsDataLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ headerStyle: { backgroundColor: colors.headerBg }, headerTintColor: colors.text, title: 'Send Crypto' }} />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Loader size={40} color="#FFFFFF" strokeWidth={2.5} />
        </View>
      </View>
    )
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ headerStyle: { backgroundColor: colors.headerBg }, headerTintColor: colors.text, title: 'Send Crypto' }} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <FeatureRestrictionNotice feature="cryptoWithdrawalsEnabled" />
        <View style={[styles.balanceCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.balanceHeader}>
            <Image source={{ uri: CryptoLogo(selectedCoin?.symbol || "USDC") }} style={styles.balanceCoinLogo} contentFit="contain" />
            <View style={styles.balanceInfo}>
              <Text style={[styles.balanceCoinName, { color: colors.text }]}>{selectedCoin?.name}</Text>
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
                {coinBalance.toFixed(6)} <Text style={[styles.balanceSymbol, { color: colors.textSecondary }]}>{selectedCoin?.symbol}</Text>
              </Text>
            ) : (
              <Text style={[{ fontSize: 14, color: colors.textMuted, fontStyle: 'italic' }]}>Select a network to view balance</Text>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Network</Text>
          <TouchableOpacity
            style={[styles.selector, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => setShowNetworkSelector(true)}
          >
            <View style={styles.selectorLeft}>
              <BlocksIcon size={18} color={colors.primary} />
              <View>
                <Text style={[styles.selectorTitle, { color: colors.text }]}>{selectedChain ? selectedChain.name : "Select Network"}</Text>
                <Text style={[styles.selectorSub, { color: colors.textMuted }]}>{selectedChain ? "Selected network" : "Tap to select a network"}</Text>
              </View>
            </View>
            <ChevronDown size={20} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <View style={styles.labelRow}>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
              Recipient Address
            </Text>
          </View>
          <View style={[styles.inputRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <TextInput
              style={[styles.textInput, { color: colors.text }]}
              placeholder={'Enter wallet address'}
              placeholderTextColor={colors.textMuted}
              value={recipient}
              onChangeText={setRecipient}
              autoCapitalize="none"
              testID="recipient-input"
            />
            <TouchableOpacity style={[styles.qrBtn, { backgroundColor: colors.primary }]} onPress={handleQRScan}>
              <Camera size={18} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.labelRow}>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Amount</Text>
            <TouchableOpacity onPress={toggleInputMode} style={[styles.modeSwitcher, { backgroundColor: colors.surfaceLight }]}>
              <Text style={[styles.modeSwitcherText, { color: colors.primary }]}>
                {inputMode === 'crypto' ? selectedCoin?.symbol : 'USD'}
              </Text>
            </TouchableOpacity>
          </View>

          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            <View style={[styles.amountBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <TextInput
                style={[styles.amountInput, { color: colors.text }]}
                placeholder="0.00"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                value={inputMode === 'crypto' ? amount : usdAmount}
                onChangeText={inputMode === 'crypto' ? handleCryptoAmountChange : handleUsdAmountChange}
                testID="amount-input"
              />
              <View style={styles.amountRight}>
                <Text style={[styles.amountSuffix, { color: colors.textSecondary }]}>
                  {inputMode === 'crypto' ? selectedCoin?.symbol : 'USD'}
                </Text>
                <TouchableOpacity
                  style={[styles.sendMaxBtn, { backgroundColor: colors.primary + '15' }]}
                  onPress={handleSendMax}
                >
                  <Zap size={12} color={colors.primary} />
                  <Text style={[styles.sendMaxText, { color: colors.primary }]}>MAX</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>

          <View style={styles.conversionRow}>
            <Text style={[styles.conversionText, { color: colors.textMuted }]}>
              {inputMode === 'crypto'
                ? `≈ ${formatAmount(usdValue)}`
                : `≈ ${(parseFloat(amount) || 0).toFixed(8)} ${selectedCoin?.symbol}`
              }
            </Text>
          </View>
          {insufficientBalance && (
            <Text style={[styles.errorText, { color: colors.danger }]}>
              Insufficient balance. Available: {coinBalance.toFixed(6)} {selectedCoin?.symbol}
            </Text>
          )}
        </View>

        <View style={[styles.feeCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.feeHeader, { borderBottomColor: colors.border }]}>
            <Info size={16} color={colors.primary} />
            <Text style={[styles.feeHeaderText, { color: colors.text }]}>Fee Breakdown</Text>
          </View>
          <View style={styles.feeRow}>
            <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>Amount</Text>
            <Text style={[styles.feeValue, { color: colors.text }]}>{numAmount.toFixed(6)} {selectedCoin?.symbol}</Text>
          </View>
          <View style={[styles.feeRow, styles.feeBorder, { borderTopColor: colors.border }]}>
            <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>Network Fee</Text>
            <Text style={[styles.feeValue, { color: colors.warning }]}>
              {isEstimatingFee
                ? 'Estimating…'
                : feeEstimate
                  ? `${networkFee.toFixed(6)} ${feeToken} (≈ ${formatAmount(feeEstimate.feeInUsd)})`
                  : recipient.trim() ? '--' : 'Enter an address'}
            </Text>
          </View>
          <View style={[styles.feeRow, styles.feeBorder, { borderTopColor: colors.border }]}>
            <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>Recipient Receives</Text>
            <Text style={[styles.feeValue, { color: colors.success }]}>
              {feeEstimate ? `${recipientReceives.toFixed(6)} ${selectedCoin?.symbol}` : '--'}
            </Text>
          </View>
          {Boolean(feeError) && (
            <Text style={[styles.feeErrorText, { color: colors.danger }]}>
              {feeError} The network fee will be deducted from the amount sent.
            </Text>
          )}
          <View style={[styles.feeTotalRow, { borderTopColor: colors.border, backgroundColor: colors.primary + '08' }]}>
            <Text style={[styles.feeTotalLabel, { color: colors.text }]}>Total Deduction</Text>
            <View style={styles.feeTotalValues}>
              <Text style={[styles.feeTotalAmount, { color: colors.primary }]}>{totalSend.toFixed(6)} {selectedCoin?.symbol}</Text>
            </View>
          </View>
        </View>

        <View style={[styles.warningBox, { backgroundColor: colors.warning + '10', borderColor: colors.warning + '25' }]}>
          <AlertTriangle size={18} color={colors.warning} />
          <Text style={[styles.warningText, { color: colors.warning }]}>
            Ensure the recipient address and network are correct. Sending to the wrong address or network may result in permanent loss of funds.
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.sendBtn, { backgroundColor: colors.primary, opacity: canSend ? 1 : 0.4 }]}
          onPress={handleSend}
          disabled={!canSend}
          testID="send-button"
        >
          {withdrawCryptoPending ? (
            <Loader size={20} color="#FFF" />
          ) : (
            <>
              <ArrowUpRight size={20} color="#FFF" />
              <Text style={styles.sendBtnText}>Withdraw {selectedCoin?.symbol}</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>

      <SupportedTokenSelector
        visible={showAssetSelector}
        onClose={() => setShowAssetSelector(false)}
        onSelect={handleAssetSelect}
        tokens={displayTokens}
        title="Select Asset to Send"
      />

      <PinConfirmModal
        visible={showPinConfirm}
        onClose={() => setShowPinConfirm(false)}
        onConfirm={handleConfirm}
        title="Confirm Transaction PIN"
        subtitle="Enter your 4-digit PIN to authorize this withdrawal"
      />

      <Modal visible={showQRScanner} animationType="slide" transparent={false}>
        <View style={[styles.scannerContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.scannerHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.scannerTitle, { color: colors.text }]}>Scan QR Code</Text>
            <TouchableOpacity onPress={() => setShowQRScanner(false)}>
              <X size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <View style={styles.scannerBody}>
            <View style={[styles.scannerPlaceholder, { backgroundColor: colors.surface, borderColor: colors.border, overflow: 'hidden' as const, padding: 0 }]}>
              {Platform.OS !== 'web' && cameraPermission?.granted ? (
                <CameraView
                  style={{ width: '100%', height: '100%' }}
                  facing="back"
                  barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                  onBarcodeScanned={(result: BarcodeScanningResult) => {
                    if (scannedOnce) return;
                    setScannedOnce(true);
                    const data = (result?.data ?? '').trim();
                    let parsed = data;
                    try {
                      if (data.includes(':')) {
                        const afterScheme = data.split(':')[1] ?? '';
                        parsed = afterScheme.split('?')[0] ?? afterScheme;
                      }
                    } catch { }
                    if (parsed) {
                      setRecipient(parsed);
                      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    }
                    setShowQRScanner(false);
                  }}
                />
              ) : (
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 }}>
                  <QrCode size={64} color={colors.textMuted} />
                  <Text style={[styles.scannerText, { color: colors.textSecondary }]}>Point your camera at a QR code</Text>
                  <Text style={[styles.scannerSubText, { color: colors.textMuted }]}>Camera access is required for QR scanning</Text>
                  <TouchableOpacity
                    style={[styles.pasteBtn, { backgroundColor: colors.primary }]}
                    onPress={() => {
                      setShowQRScanner(false);
                      Alert.alert('Paste Address', 'Please paste the wallet address in the recipient field.');
                    }}
                  >
                    <Text style={styles.pasteBtnText}>Paste Address Instead</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showNetworkSelector} animationType="slide" transparent>
        <TouchableOpacity style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' }} activeOpacity={1} onPress={() => setShowNetworkSelector(false)}>
          <View style={{ backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 40 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.text }}>Select Network</Text>
              <TouchableOpacity onPress={() => setShowNetworkSelector(false)}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 300 }}>
              {selectedCoin?.blockchains.map(chain => (
                <TouchableOpacity
                  key={chain.name}
                  style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.border }}
                  onPress={() => { setSelectedChain(chain); setShowNetworkSelector(false); }}
                >
                  <View>
                    <Text style={{ fontSize: 16, color: colors.text, fontWeight: '600', marginBottom: 4 }}>{chain.name}</Text>
                    <Text style={{ fontSize: 13, color: colors.textMuted }}>Bal: {parseFloat(chain.balance).toFixed(6)}</Text>
                  </View>
                  {selectedChain?.name === chain.name && <Zap size={20} color={colors.primary} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 40 },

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
  balanceCoinName: { fontSize: 16, fontWeight: '700' as const },
  balanceLabel: { fontSize: 12, marginTop: 2 },
  changeCoinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  changeCoinText: { fontSize: 13, fontWeight: '600' as const },
  balanceRow: { marginLeft: 52 },
  balanceAmount: { fontSize: 22, fontWeight: '700' as const },
  balanceSymbol: { fontSize: 16, fontWeight: '500' as const },

  section: { marginBottom: 20 },
  sectionLabel: { fontSize: 13, fontWeight: '600' as const, marginBottom: 8, textTransform: 'uppercase' as const, letterSpacing: 0.5 },

  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },

  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  selectorLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  selectorTitle: { fontSize: 15, fontWeight: '600' as const },
  selectorSub: { fontSize: 12, marginTop: 2 },

  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    gap: 8,
  },
  textInput: { flex: 1, fontSize: 14 },
  qrBtn: { width: 38, height: 38, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },

  amountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  amountInput: { flex: 1, fontSize: 24, fontWeight: '700' as const },
  amountRight: { alignItems: 'flex-end', gap: 6 },
  amountSuffix: { fontSize: 14, fontWeight: '600' as const },
  sendMaxBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  sendMaxText: { fontSize: 11, fontWeight: '800' as const },
  modeSwitcher: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  modeSwitcherText: { fontSize: 12, fontWeight: '700' as const },

  conversionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingHorizontal: 2,
  },
  conversionText: { fontSize: 13 },
  errorText: { fontSize: 12, fontWeight: '500', marginTop: 6 },
  feeErrorText: { fontSize: 12, lineHeight: 17, paddingHorizontal: 16, paddingBottom: 12 },

  feeCard: { borderRadius: 14, borderWidth: 1, overflow: 'hidden', marginBottom: 16 },
  feeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  feeHeaderText: { fontSize: 14, fontWeight: '600' as const },
  feeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  feeBorder: { borderTopWidth: 0.5 },
  feeLabel: { fontSize: 13 },
  feeValue: { fontSize: 13, fontWeight: '600' as const },
  feeTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  feeTotalLabel: { fontSize: 15, fontWeight: '700' as const },
  feeTotalValues: { alignItems: 'flex-end' },
  feeTotalAmount: { fontSize: 15, fontWeight: '700' as const },

  warningBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 20 },
  warningText: { flex: 1, fontSize: 12, lineHeight: 18 },

  sendBtn: {
    height: 56,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
  },
  sendBtnText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' as const },

  scannerContainer: { flex: 1 },
  scannerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingTop: 60, borderBottomWidth: 1 },
  scannerTitle: { fontSize: 20, fontWeight: '700' as const },
  scannerBody: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  scannerPlaceholder: { width: '100%', padding: 40, borderRadius: 24, borderWidth: 2, borderStyle: 'dashed', alignItems: 'center', gap: 16 },
  scannerText: { fontSize: 16, fontWeight: '600' as const, textAlign: 'center' as const },
  scannerSubText: { fontSize: 13, textAlign: 'center' as const },
  pasteBtn: { paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14, marginTop: 8 },
  pasteBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' as const },
});
