import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Linking,
  Alert,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  Share2,
  Shield,
  Wallet,
  XCircle,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '@/contexts/ThemeContext';
import { useCryptoApi } from '@/contexts/app/CryptoApiContext';
import { CryptoTransactionResponseItem, TxStatus } from '@/types/transactions.types';
import { buildReceiptHtml, presentShareMenu } from '@/utils/share-receipt';

function truncateHash(val?: string | null, left = 8, right = 8): string {
  if (!val) return '';
  if (val.length <= left + right) return val;
  return `${val.slice(0, left)}...${val.slice(-right)}`;
}

function resolveExplorerUrl(blockchain?: string | null, hash?: string | null): string | null {
  if (!hash) return null;
  const chain = String(blockchain || '').toUpperCase();
  if (chain.includes('BSC') || chain.includes('BINANCE')) {
    return `https://bscscan.com/tx/${hash}`;
  }
  if (chain.includes('ETH') || chain.includes('ETHEREUM')) {
    return `https://etherscan.io/tx/${hash}`;
  }
  if (chain.includes('POLYGON') || chain.includes('MATIC')) {
    return `https://polygonscan.com/tx/${hash}`;
  }
  if (chain.includes('TRON') || chain.includes('TRX')) {
    return `https://tronscan.org/#/transaction/${hash}`;
  }
  if (chain.includes('SOL') || chain.includes('SOLANA')) {
    return `https://solscan.io/tx/${hash}`;
  }
  if (chain.includes('BTC') || chain.includes('BITCOIN')) {
    return `https://mempool.space/tx/${hash}`;
  }
  return `https://etherscan.io/tx/${hash}`;
}

export default function CryptoTransactionDetailScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{
    id?: string;
    refId?: string;
    txHash?: string;
    fromAddress?: string;
    toAddress?: string;
    tokenSymbol?: string;
    tokenName?: string;
    blockchain?: string;
    network?: string;
    amount?: string;
    fee?: string;
    txType?: 'incoming' | 'outgoing';
    status?: string;
    statusLabel?: string;
    formattedAmount?: string;
    createdAt?: string;
    note?: string;
    contractAddress?: string;
    confirmation?: string;
  }>();

  const { getCryptoTransaction } = useCryptoApi();
  const [detail, setDetail] = useState<CryptoTransactionResponseItem | null>(null);
  const [loadingLive, setLoadingLive] = useState(false);

  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, tension: 70, friction: 9, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
  }, [scaleAnim, fadeAnim]);

  // Load latest on-chain details if refId is provided
  useEffect(() => {
    const ref = params.refId || params.id;
    if (ref && getCryptoTransaction) {
      setLoadingLive(true);
      void getCryptoTransaction(ref)
        .then((res: any) => {
          if (res) {
            setDetail(res);
          }
        })
        .catch(() => { })
        .finally(() => {
          setLoadingLive(false);
        });
    }
  }, [params.refId, params.id, getCryptoTransaction]);

  // Merge params and live details
  const tx: CryptoTransactionResponseItem = {
    id: detail?.id || params.id || '',
    refId: detail?.refId || params.refId || params.id || '',
    txHash: detail?.txHash || params.txHash || detail?.hash || '',
    fromAddress: detail?.fromAddress || params.fromAddress || null,
    toAddress: detail?.toAddress || params.toAddress || null,
    tokenSymbol: detail?.tokenSymbol || params.tokenSymbol || 'CRYPTO',
    tokenName: detail?.tokenName || params.tokenName || '',
    blockchain: detail?.blockchain || params.blockchain || params.network || 'Blockchain',
    network: detail?.network || params.network || detail?.blockchain || 'Crypto',
    amount: detail?.amount || params.amount || '0',
    fee: detail?.fee || params.fee || '0',
    txType: (detail?.txType || params.txType || 'incoming') as 'incoming' | 'outgoing',
    status: (detail?.status || params.status || 'completed') as TxStatus,
    statusLabel: detail?.statusLabel || params.statusLabel || 'Completed',
    formattedAmount: detail?.formattedAmount || params.formattedAmount,
    createdAt: detail?.createdAt || params.createdAt || new Date().toISOString(),
    note: detail?.note || params.note,
    contractAddress: detail?.contractAddress || params.contractAddress,
    confirmation: detail?.confirmation || params.confirmation || 'Confirmed on-chain',
    title: detail?.title || `${params.tokenSymbol || 'Crypto'} Transaction`,
    sub: detail?.sub || '',
  };

  const isIncoming = tx.txType === 'incoming';
  const isCompleted = tx.status === 'completed';
  const isFailed = tx.status === 'failed';

  const statusColor = isCompleted
    ? colors.success
    : isFailed
      ? colors.danger
      : colors.warning;

  const StatusIcon = isCompleted ? CheckCircle : isFailed ? XCircle : Clock;
  const TypeIcon = isIncoming ? ArrowDownLeft : ArrowUpRight;

  const explorerUrl = resolveExplorerUrl(tx.blockchain, tx.txHash);

  const handleCopy = useCallback(async (text: string, label: string) => {
    if (!text) return;
    await Clipboard.setStringAsync(text);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Copied', `${label} copied to clipboard.`);
  }, []);

  const handleOpenExplorer = useCallback(async () => {
    if (!explorerUrl) {
      Alert.alert('Unavailable', 'Block explorer link is not available for this transaction.');
      return;
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const supported = await Linking.canOpenURL(explorerUrl);
    if (supported) {
      await Linking.openURL(explorerUrl);
    } else {
      Alert.alert('Error', 'Unable to open browser.');
    }
  }, [explorerUrl]);

  const handleShare = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const txId = tx.refId || tx.id;
    const rows = [
      { label: 'Asset', value: `${tx.tokenName ? `${tx.tokenName} ` : ''}(${tx.tokenSymbol})` },
      { label: 'Blockchain', value: tx.blockchain || 'N/A' },
      { label: 'Direction', value: isIncoming ? 'Incoming (Deposit)' : 'Outgoing (Withdrawal)' },
      { label: 'Amount', value: `${tx.amount} ${tx.tokenSymbol}` },
      { label: 'Network Fee', value: `${tx.fee} ${tx.tokenSymbol}` },
      { label: 'Status', value: tx.statusLabel || tx.status },
      { label: 'Sender Address', value: tx.fromAddress || 'N/A' },
      { label: 'Receiver Address', value: tx.toAddress || 'N/A' },
      { label: 'TX Hash', value: tx.txHash || 'N/A' },
      { label: 'Date', value: new Date(tx.createdAt || Date.now()).toLocaleString() },
    ];

    const message = [
      `TENCOINX — Crypto Transaction Receipt`,
      `Reference: ${txId}`,
      `Asset: ${tx.tokenSymbol}`,
      `Amount: ${isIncoming ? '+' : '-'}${tx.amount} ${tx.tokenSymbol}`,
      `Network: ${tx.blockchain}`,
      `Status: ${tx.statusLabel || tx.status}`,
      tx.fromAddress ? `Sender: ${tx.fromAddress}` : '',
      tx.toAddress ? `Receiver: ${tx.toAddress}` : '',
      tx.txHash ? `TX Hash: ${tx.txHash}` : '',
      explorerUrl ? `Block Explorer: ${explorerUrl}` : '',
      ``,
      `🔒 Verified on blockchain via TENCOINX`,
    ]
      .filter(Boolean)
      .join('\n');

    const html = buildReceiptHtml({
      title: `${tx.tokenSymbol} Transaction Receipt`,
      txId,
      amount: `${isIncoming ? '+' : '-'}${tx.amount} ${tx.tokenSymbol}`,
      status: tx.statusLabel || tx.status,
      rows,
      brand: 'TENCOINX CRYPTO',
    });

    presentShareMenu({
      message,
      html,
      fileName: `crypto-tx-${txId}.pdf`,
      title: 'Crypto Transaction Receipt',
    });
  }, [tx, isIncoming, explorerUrl]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: 'Transaction Details',
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.text,
          headerRight: () => (
            <View style={styles.headerRight}>
              <TouchableOpacity onPress={handleShare} style={styles.headerBtn}>
                <Share2 size={20} color={colors.text} />
              </TouchableOpacity>
              {explorerUrl && (
                <TouchableOpacity onPress={handleOpenExplorer} style={styles.headerBtn}>
                  <ExternalLink size={20} color={colors.primary} />
                </TouchableOpacity>
              )}
            </View>
          ),
        }}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Animated.View
          style={[
            styles.heroCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              transform: [{ scale: scaleAnim }],
              opacity: fadeAnim,
            },
          ]}
        >
          <View
            style={[
              styles.heroIconBadge,
              {
                backgroundColor: (isIncoming ? colors.success : colors.danger) + '15',
              },
            ]}
          >
            <TypeIcon
              size={28}
              color={isIncoming ? colors.success : colors.danger}
            />
          </View>

          <Text
            style={[
              styles.amountText,
              { color: isIncoming ? colors.success : colors.danger },
            ]}
          >
            {isIncoming ? '+' : '-'}{tx.amount} {tx.tokenSymbol}
          </Text>

          <View style={styles.heroMetaRow}>
            <View
              style={[
                styles.badge,
                { backgroundColor: (isIncoming ? colors.success : colors.info) + '15' },
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  { color: isIncoming ? colors.success : colors.info },
                ]}
              >
                {isIncoming ? 'Incoming Deposit' : 'Outgoing Transfer'}
              </Text>
            </View>

            <View
              style={[
                styles.badge,
                { backgroundColor: statusColor + '15' },
              ]}
            >
              <StatusIcon size={12} color={statusColor} />
              <Text style={[styles.badgeText, { color: statusColor }]}>
                {tx.statusLabel || tx.status}
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* WALLET DETAILS SECTION (Sender & Receiver Addresses) */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Wallet size={16} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Wallet Details
            </Text>
          </View>

          <View
            style={[
              styles.detailsCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {/* Sender Address - fromAddress */}
            <View style={[styles.infoRow, { borderBottomColor: colors.border }]}>
              <View style={styles.infoLabelCol}>
                <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>
                  Sender Address
                </Text>
                <Text style={[styles.infoSubLabel, { color: colors.textMuted }]}>
                  fromAddress
                </Text>
              </View>
              <View style={styles.addressContainer}>
                <Text
                  style={[styles.addressText, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {tx.fromAddress ? truncateHash(tx.fromAddress, 10, 8) : 'Not specified'}
                </Text>
                {tx.fromAddress && (
                  <TouchableOpacity
                    onPress={() => handleCopy(tx.fromAddress!, 'Sender Address')}
                    style={[styles.copyBtn, { backgroundColor: colors.primary + '12' }]}
                  >
                    <Copy size={13} color={colors.primary} />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Receiver Address - toAddress */}
            <View
              style={[
                styles.infoRow,
                tx.contractAddress ? { borderBottomColor: colors.border } : { borderBottomWidth: 0 },
              ]}
            >
              <View style={styles.infoLabelCol}>
                <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>
                  Receiver Address
                </Text>
                <Text style={[styles.infoSubLabel, { color: colors.textMuted }]}>
                  toAddress
                </Text>
              </View>
              <View style={styles.addressContainer}>
                <Text
                  style={[styles.addressText, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {tx.toAddress ? truncateHash(tx.toAddress, 10, 8) : 'Not specified'}
                </Text>
                {tx.toAddress && (
                  <TouchableOpacity
                    onPress={() => handleCopy(tx.toAddress!, 'Receiver Address')}
                    style={[styles.copyBtn, { backgroundColor: colors.primary + '12' }]}
                  >
                    <Copy size={13} color={colors.primary} />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        </View>

        {/* ON-CHAIN & NETWORK DETAILS */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Globe size={16} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              On-Chain Details
            </Text>
          </View>

          <View
            style={[
              styles.detailsCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {/* Blockchain / Network */}
            <View style={[styles.infoRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>
                Token
              </Text>
              <Text style={[styles.infoValue, { color: colors.text }]}>
                {tx.tokenSymbol}
              </Text>
            </View>

            {/* Blockchain / Network */}
            <View style={[styles.infoRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>
                Blockchain Network
              </Text>
              <View style={[styles.chainChip, { backgroundColor: colors.primary + '15' }]}>
                <Text style={[styles.chainChipText, { color: colors.primary }]}>
                  {tx.blockchain}
                </Text>
              </View>
            </View>

            {/* TX Hash */}
            <View style={[styles.infoRow, { borderBottomColor: colors.border }]}>
              <View style={styles.infoLabelCol}>
                <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>
                  Transaction Hash
                </Text>
                <Text style={[styles.infoSubLabel, { color: colors.textMuted }]}>
                  txHash
                </Text>
              </View>
              <View style={styles.addressContainer}>
                <Text
                  style={[styles.addressText, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {tx.txHash ? truncateHash(tx.txHash, 8, 6) : 'Pending on-chain'}
                </Text>
                {tx.txHash && (
                  <TouchableOpacity
                    onPress={() => handleCopy(tx.txHash!, 'Transaction Hash')}
                    style={[styles.copyBtn, { backgroundColor: colors.primary + '12' }]}
                  >
                    <Copy size={13} color={colors.primary} />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Network / Gas Fee */}
            <View style={[styles.infoRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>
                Network / Gas Fee
              </Text>
              <Text style={[styles.infoValue, { color: colors.text }]}>
                {tx.fee ? `${tx.fee} ${tx.tokenSymbol}` : '0.00'}
              </Text>
            </View>

            {/* Confirmations */}
            <View style={[styles.infoRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>
                Confirmations
              </Text>
              <View style={styles.confirmationRow}>
                <Shield size={13} color={colors.success} />
                <Text style={[styles.infoValue, { color: colors.success }]}>
                  {tx.confirmation || 'Confirmed'}
                </Text>
              </View>
            </View>

            {/* Reference ID */}
            <View style={[styles.infoRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>
                TCX ID
              </Text>
              <View style={styles.addressContainer}>
                <Text style={[styles.addressText, { color: colors.text }]}>
                  {truncateHash(tx.refId, 6, 4)}
                </Text>
                <TouchableOpacity
                  onPress={() => handleCopy(tx.refId, 'Reference ID')}
                  style={[styles.copyBtn, { backgroundColor: colors.primary + '12' }]}
                >
                  <Copy size={13} color={colors.primary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Timestamp */}
            <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>
                Date & Time
              </Text>
              <Text style={[styles.infoValue, { color: colors.text }]}>
                {new Date(tx.createdAt || Date.now()).toLocaleString()}
              </Text>
            </View>
          </View>
        </View>

        {/* ACTION BUTTONS */}
        <View style={styles.actionButtonsCol}>
          {explorerUrl && (
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: colors.primary }]}
              onPress={handleOpenExplorer}
              activeOpacity={0.8}
            >
              <ExternalLink size={18} color="#FFF" />
              <Text style={styles.actionBtnText}>View on Block Explorer</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[
              styles.actionBtnOutline,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={handleShare}
            activeOpacity={0.8}
          >
            <FileText size={18} color={colors.text} />
            <Text style={[styles.actionBtnOutlineText, { color: colors.text }]}>
              Share Transaction Receipt
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 40 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headerBtn: { padding: 6 },
  heroCard: {
    alignItems: 'center',
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 20,
  },
  heroIconBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  amountText: {
    fontSize: 28,
    fontWeight: '800' as const,
    marginBottom: 10,
    letterSpacing: -0.5,
  },
  heroMetaRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  badgeText: { fontSize: 12, fontWeight: '700' as const },
  section: { marginBottom: 18 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  sectionTitle: { fontSize: 14, fontWeight: '700' as const },
  detailsCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 0.5,
  },
  infoLabelCol: { flex: 1, marginRight: 8 },
  infoLabel: { fontSize: 13, fontWeight: '600' as const },
  infoSubLabel: { fontSize: 10, marginTop: 1 },
  infoValue: { fontSize: 13, fontWeight: '600' as const },
  addressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: '65%',
    justifyContent: 'flex-end',
  },
  addressText: {
    fontSize: 13,
    fontWeight: '500' as const,
    fontFamily: 'monospace',
  },
  copyBtn: {
    padding: 6,
    borderRadius: 6,
  },
  chainChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  chainChipText: { fontSize: 12, fontWeight: '700' as const },
  confirmationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionButtonsCol: {
    gap: 10,
    marginTop: 8,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 14,
  },
  actionBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' as const },
  actionBtnOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 14,
    borderWidth: 1,
  },
  actionBtnOutlineText: { fontSize: 15, fontWeight: '600' as const },
});
