import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { ChevronDown, Copy, AlertTriangle, Loader } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useCryptoApi } from '@/contexts/app/CryptoApiContext';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import FeatureRestrictionNotice from '@/components/FeatureRestrictionNotice';
import SupportedTokenSelector from '@/components/SupportedTokenSelector';
import { DisplayToken, SupportedBlockchain } from '@/types/crypto';
import { convertTokensToDisplayTokens } from '@/utils/crypto';

export default function ReceiveScreen() {
  const { colors } = useTheme();
  const { isVerified } = useAuth();

  const { getWalletDepositAddress, getTokensWithChainsData } = useCryptoApi();
  const allTokens = convertTokensToDisplayTokens(getTokensWithChainsData);

  const router = useRouter();
  const { isEnabled, ensureAccess } = useFeatureAccess();
  const depositsBlocked = !isEnabled('cryptoDepositsEnabled');

  useEffect(() => {
    if (depositsBlocked) {
      ensureAccess('cryptoDepositsEnabled', { onDismiss: () => router.back() });
      return;
    }
    if (!isVerified) {
      Alert.alert(
        'Verification Required',
        'You must complete identity verification before receiving crypto.',
        [
          { text: 'Cancel', style: 'cancel', onPress: () => router.back() },
          { text: 'Verify Now', onPress: () => router.replace('/kyc-verification/verification' as any) },
        ]
      );
    }
  }, [isVerified, router, depositsBlocked, ensureAccess]);

  const [selectedToken, setSelectedToken] = useState<DisplayToken>(allTokens?.[0]);
  const [selectedChain, setSelectedChain] = useState<SupportedBlockchain | null>(allTokens?.[0]?.chains?.[0]!);
  const [showTokenSelector, setShowTokenSelector] = useState(false);
  const [showChainPicker, setShowChainPicker] = useState(false);
  const [walletAddress, setWalletAddress] = useState<string>('');
  const [addressLoading, setAddressLoading] = useState(false);
  const [hideAddressComponent, setHideAddressComponent] = useState(false);

  const qrUrl = walletAddress ? `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${walletAddress}&bgcolor=1A1D23&color=EAECEF` : '';

  const loadAddress = useCallback(async (chain: SupportedBlockchain) => {
    setAddressLoading(true);
    try {
      const result = await getWalletDepositAddress(chain?.name!);
      console.log('[Receive] Address:', result.address);
      setWalletAddress(result?.address);
      setHideAddressComponent(false);
    } catch (e) {
      setWalletAddress("...");
      setHideAddressComponent(true);
      console.log('[Receive] Failed to get address:', e);
    } finally {
      setAddressLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (selectedChain) {
      loadAddress(selectedChain);
    }
  }, [selectedChain]);

  const handleTokenSelect = useCallback((token: DisplayToken) => {
    setSelectedToken(token)
    const chains = getTokensWithChainsData?.find((t: any) => t?.symbol === token?.symbol)?.blockchains || [];
    if (chains?.length > 0) {
      setSelectedChain(chains[0]);
    } else {
      setSelectedChain(null);
    }
    setShowTokenSelector(false);
  }, []);

  const copyAddress = useCallback(async () => {
    await Clipboard.setStringAsync(walletAddress);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Copied', 'Wallet address copied to clipboard');
  }, [walletAddress]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ headerStyle: { backgroundColor: colors.headerBg }, headerTintColor: colors.text, title: 'Receive Crypto' }} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <FeatureRestrictionNotice feature="cryptoDepositsEnabled" />
        <Text style={[styles.label, { color: colors.textSecondary }]}>Select Coin</Text>
        <TouchableOpacity
          style={[styles.selector, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => setShowTokenSelector(true)}
        >
          <Image source={{ uri: selectedToken?.logo }} style={styles.coinLogo} contentFit="contain" />
          <View style={styles.coinInfo}>
            <Text style={[styles.coinName, { color: colors.text }]}>{selectedToken?.name}</Text>
            <Text style={[styles.coinSymbol, { color: colors.textSecondary }]}>{selectedToken?.symbol}</Text>
          </View>
          <ChevronDown size={20} color={colors.textMuted} />
        </TouchableOpacity>

        <Text style={[styles.label, { color: colors.textSecondary }]}>Network</Text>
        <TouchableOpacity
          style={[styles.selector, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => setShowChainPicker(!showChainPicker)}
        >
          <Text style={[styles.networkName, { color: colors.text }]}>{selectedChain?.name?.toUpperCase() ?? 'Select Network'}</Text>
          <ChevronDown size={20} color={colors.textMuted} />
        </TouchableOpacity>

        {showChainPicker && (
          <View style={[styles.networkList, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {selectedToken?.chains?.map(n => (
              <TouchableOpacity
                key={n.name}
                style={[styles.networkItem, { borderBottomColor: colors.border }]}
                onPress={() => { setSelectedChain(n); setShowChainPicker(false); }}
              >
                <Text style={[styles.networkItemName, { color: selectedChain?.symbol === n?.symbol ? colors.primary : colors.text }]}>{n?.name?.toUpperCase()}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={[styles.qrCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.qrContainer, { backgroundColor: '#FFFFFF' }]}>
            {(addressLoading || hideAddressComponent) ? <Loader size={32} color={colors.textMuted} /> : <Image source={{ uri: qrUrl }} style={styles.qrImage} contentFit="contain" />}
          </View>
          <Text style={[styles.addressTitle, { color: colors.textSecondary }]}>Your {selectedToken?.symbol} Address</Text>
          <Text style={[styles.addressText, { color: colors.text }]}>{walletAddress}</Text>
          {!hideAddressComponent && <TouchableOpacity style={[styles.copyBtn, { backgroundColor: colors.primary }]} onPress={copyAddress}>
            <Copy size={16} color="#FFF" />
            <Text style={styles.copyText}>Copy Address</Text>
          </TouchableOpacity>}
        </View>

        <View style={[styles.warningBox, { backgroundColor: colors.danger + '12', borderColor: colors.danger + '30' }]}>
          <AlertTriangle size={18} color={colors.danger} />
          <Text style={[styles.warningText, { color: colors.danger }]}>
            Only send {selectedToken?.symbol} to this address on the {selectedChain?.name?.toUpperCase()} network.
            Sending any other cryptocurrency or using a different network may result in permanent loss of funds.
          </Text>
        </View>

        <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Coin</Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>{selectedToken?.name} ({selectedToken?.symbol})</Text>
          </View>
          {selectedChain && (
            <View style={[styles.infoRow, { borderTopColor: colors.border, borderTopWidth: 0.5 }]}>
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Network</Text>
              <Text style={[styles.infoValue, { color: colors.text }]}>{selectedChain?.name?.toUpperCase()}</Text>
            </View>
          )}
        </View>
      </ScrollView>

      <SupportedTokenSelector tokens={allTokens} visible={showTokenSelector} onClose={() => setShowTokenSelector(false)} onSelect={handleTokenSelect} title="Select Crypto to Receive" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 40 },
  label: { fontSize: 14, fontWeight: '600' as const, marginBottom: 8, marginTop: 16 },
  selector: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 14, borderWidth: 1, gap: 12 },
  coinLogo: { width: 40, height: 40, borderRadius: 20 },
  coinInfo: { flex: 1 },
  coinName: { fontSize: 16, fontWeight: '600' as const },
  coinSymbol: { fontSize: 13, marginTop: 2 },
  networkName: { flex: 1, fontSize: 15, fontWeight: '600' as const },
  networkList: { borderRadius: 12, borderWidth: 1, marginTop: 8, overflow: 'hidden' },
  networkItem: { padding: 14, borderBottomWidth: 0.5 },
  networkItemName: { fontSize: 14, fontWeight: '500' as const },
  qrCard: { borderRadius: 20, borderWidth: 1, padding: 24, alignItems: 'center', marginTop: 24 },
  qrContainer: { width: 200, height: 200, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  qrImage: { width: 180, height: 180 },
  addressTitle: { fontSize: 13, marginBottom: 8 },
  addressText: { fontSize: 14, fontWeight: '500' as const, textAlign: 'center', paddingHorizontal: 10 },
  copyBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14, marginTop: 16 },
  copyText: { color: '#FFF', fontSize: 15, fontWeight: '700' as const },
  warningBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 20, padding: 14, borderRadius: 12, borderWidth: 1 },
  warningText: { flex: 1, fontSize: 13, lineHeight: 18 },
  infoCard: { borderRadius: 14, borderWidth: 1, overflow: 'hidden', marginTop: 16 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  infoLabel: { fontSize: 14 },
  infoValue: { fontSize: 14, fontWeight: '600' as const },
});
