import React, { useEffect, useRef, useCallback } from 'react';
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
  CheckCircle,
  Clock,
  XCircle,
  Copy,
  ExternalLink,
  Share2,
  MessageCircle,
  StickyNote,
  Globe,
  AlertTriangle,
  Ban,
  Loader,
  ArrowRight,
  Shield,
  Zap,
  User,
  Lock,
  Wallet,
  Send,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '@/contexts/ThemeContext';
import {
  MOCK_TRANSACTIONS,
  TX_STATUS_CONFIG,
  TxStatus,
  getBlockExplorerUrl,
  getTxCategory,
  getTxTypeLabel,
} from '@/constants/transactions';
import { presentShareMenu, buildReceiptHtml } from '@/utils/share-receipt';

export default function TransactionDetailScreen() {
  const { colors, formatAmount } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ txId?: string }>();

  const tx = MOCK_TRANSACTIONS.find(t => t.id === params.txId);
  const isFiat = tx ? getTxCategory(tx.type) === 'fiat' : false;

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, tension: 60, friction: 8, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 80, friction: 12, useNativeDriver: true }),
    ]).start();
  }, [scaleAnim, fadeAnim, slideAnim]);

  const handleCopy = useCallback(async (text: string, label: string) => {
    await Clipboard.setStringAsync(text);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Copied', `${label} copied to clipboard`);
  }, []);

  const handleShare = useCallback(async () => {
    if (!tx) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const txId = `TCX-${tx.id.toUpperCase()}`;
    const explorerUrl = getBlockExplorerUrl(tx.network, tx.txHash);
    const rows: { label: string; value: string }[] = [
      { label: 'Type', value: getTxTypeLabel(tx.type) },
      { label: 'Asset', value: tx.currency },
      { label: 'Amount', value: tx.amount },
      { label: 'Status', value: TX_STATUS_CONFIG[tx.status].label },
      { label: 'Date', value: tx.date },
    ];
    if (tx.network) rows.push({ label: 'Network', value: tx.network });
    if (tx.fee) rows.push({ label: 'Network Fee', value: tx.fee });
    if (tx.note) rows.push({ label: 'Note', value: tx.note });
    if (tx.txHash) rows.push({ label: 'TX Hash', value: tx.txHash });
    if (explorerUrl) rows.push({ label: 'Explorer', value: explorerUrl });

    let message = `TENCOINX — Transaction Receipt\n\nID: ${txId}\nType: ${tx.title}\nAmount: ${tx.amount}\nStatus: ${TX_STATUS_CONFIG[tx.status].label}\nDate: ${tx.date}`;
    if (tx.network) message += `\nNetwork: ${tx.network}`;
    if (tx.note) message += `\nNote: ${tx.note}`;
    if (explorerUrl) message += `\n\nView on Explorer: ${explorerUrl}`;
    message += '\n\n🔒 Securely processed on TENCOINX';

    const html = buildReceiptHtml({
      title: `${tx.title} Receipt`,
      txId,
      amount: tx.amount,
      status: `${TX_STATUS_CONFIG[tx.status].emoji} ${TX_STATUS_CONFIG[tx.status].label}`,
      rows,
    });
    presentShareMenu({ message, html, fileName: `tencoinx-${txId}.pdf`, title: 'Share Transaction' });
  }, [tx]);

  const handleViewExplorer = useCallback(() => {
    if (!tx) return;
    const url = getBlockExplorerUrl(tx.network, tx.txHash);
    if (url) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      void Linking.openURL(url);
    }
  }, [tx]);

  const handleContactSupport = useCallback(() => {
    if (!tx) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({
      pathname: '/support/contact-support',
      params: { txRef: `TCX-${tx.id.toUpperCase()}` },
    } as any);
  }, [tx, router]);

  if (!tx) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ headerShown: true, title: 'Transaction Detail', headerStyle: { backgroundColor: colors.headerBg }, headerTintColor: colors.text }} />
        <View style={styles.notFound}>
          <AlertTriangle size={48} color={colors.textMuted} />
          <Text style={[styles.notFoundText, { color: colors.text }]}>Transaction not found</Text>
          <TouchableOpacity style={[styles.backBtn, { backgroundColor: colors.primary }]} onPress={() => router.back()}>
            <Text style={styles.backBtnText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const status = tx.status;
  const txId = `TCX-${tx.id.toUpperCase()}`;
  const explorerUrl = getBlockExplorerUrl(tx.network, tx.txHash);

  const getStatusIconComponent = (s: TxStatus) => {
    switch (s) {
      case 'pending': return Clock;
      case 'processing': return Loader;
      case 'completed': return CheckCircle;
      case 'failed': return XCircle;
      case 'suspended': return Ban;
      default: return Clock;
    }
  };

  const getStatusColor = (s: TxStatus): string => {
    const config = TX_STATUS_CONFIG[s];
    switch (config.colorKey) {
      case 'warning': return colors.warning;
      case 'info': return colors.info;
      case 'success': return colors.success;
      case 'danger': return colors.danger;
      case 'textMuted': return colors.textMuted;
      default: return colors.textMuted;
    }
  };

  const statusColor = getStatusColor(status);
  const StatusIcon = getStatusIconComponent(status);

  const timelineSteps = [
    {
      label: 'Initiated',
      detail: 'Transaction created',
      completed: true,
      active: status === 'pending',
    },
    {
      label: 'Processing',
      detail: tx.confirmations
        ? `Waiting for confirmations (${tx.confirmations.current}/${tx.confirmations.required})`
        : 'Verifying transaction',
      completed: status === 'processing' || status === 'completed' || status === 'failed' || status === 'suspended',
      active: status === 'processing',
    },
    {
      label: 'Confirmed',
      detail: tx.confirmations
        ? `${Math.min(tx.confirmations.current, tx.confirmations.required)}/${tx.confirmations.required} confirmations`
        : 'Network confirmation received',
      completed: status === 'completed',
      active: false,
    },
    {
      label: status === 'failed' ? 'Failed' : status === 'suspended' ? 'Suspended' : 'Completed',
      detail: status === 'failed'
        ? tx.statusDetail || 'Transaction failed'
        : status === 'suspended'
          ? tx.statusDetail || 'Under review'
          : 'Transaction successful',
      completed: status === 'completed' || status === 'failed' || status === 'suspended',
      active: false,
      isFailed: status === 'failed',
      isSuspended: status === 'suspended',
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{
        headerShown: true,
        title: 'Transaction Detail',
        headerStyle: { backgroundColor: colors.headerBg },
        headerTintColor: colors.text,
        headerRight: () => (
          <TouchableOpacity onPress={handleShare} style={styles.headerBtn}>
            <Share2 size={20} color={colors.primary} />
          </TouchableOpacity>
        ),
      }} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <Animated.View style={[styles.statusSection, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
          <View style={[styles.statusIconOuter, { backgroundColor: statusColor + '15' }]}>
            <View style={[styles.statusIconInner, { backgroundColor: statusColor }]}>
              <StatusIcon size={30} color="#FFFFFF" strokeWidth={2.5} />
            </View>
          </View>
          <Text style={[styles.statusLabel, { color: statusColor }]}>
            {TX_STATUS_CONFIG[status].emoji} {TX_STATUS_CONFIG[status].label}
          </Text>
          {tx.statusDetail && (
            <Text style={[styles.statusDetail, { color: colors.textSecondary }]}>{tx.statusDetail}</Text>
          )}
          <Text style={[styles.txTitle, { color: colors.text }]}>{tx.title}</Text>
          <Text style={[styles.txAmount, { color: colors.text }]}>{tx.amount}</Text>
          {tx.amountUsd > 0 && (
            <Text style={[styles.txUsd, { color: colors.textSecondary }]}>≈ {formatAmount(tx.amountUsd)}</Text>
          )}
        </Animated.View>

        {tx.geoRestricted && (
          <Animated.View style={[styles.geoWarning, { backgroundColor: colors.danger + '10', borderColor: colors.danger + '25', opacity: fadeAnim }]}>
            <Globe size={16} color={colors.danger} />
            <View style={styles.geoWarningText}>
              <Text style={[styles.geoWarningTitle, { color: colors.danger }]}>Geo-Restricted Transaction</Text>
              <Text style={[styles.geoWarningDesc, { color: colors.textSecondary }]}>
                {tx.restrictedRegion || 'This transaction involves a restricted jurisdiction'}
              </Text>
            </View>
          </Animated.View>
        )}

        {tx.note && (
          <Animated.View style={[styles.noteCard, { backgroundColor: colors.primary + '08', borderColor: colors.primary + '20', opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <StickyNote size={16} color={colors.primary} />
            <View style={styles.noteContent}>
              <Text style={[styles.noteLabel, { color: colors.primary }]}>Transaction Note</Text>
              <Text style={[styles.noteValue, { color: colors.text }]}>{tx.note}</Text>
            </View>
          </Animated.View>
        )}

        {(tx.username || tx.uid) && (
          <Animated.View style={[styles.userInfoCard, { backgroundColor: colors.surface, borderColor: colors.border, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <View style={styles.userInfoHeader}>
              <User size={16} color={colors.primary} />
              <Text style={[styles.userInfoTitle, { color: colors.text }]}>User Info</Text>
            </View>
            {tx.username && (
              <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Username</Text>
                <Text style={[styles.detailValue, { color: colors.text }]}>@{tx.username}</Text>
              </View>
            )}
            {tx.uid && (
              <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>UID</Text>
                <TouchableOpacity style={styles.copyRow} onPress={() => handleCopy(tx.uid!, 'UID')}>
                  <Text style={[styles.detailValueSmall, { color: colors.text }]} numberOfLines={1}>{tx.uid}</Text>
                  <Copy size={13} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            )}
            {tx.userType && (
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>User Type</Text>
                <View style={[styles.userTypeBadge, { backgroundColor: colors.primary + '15' }]}>
                  <Text style={[styles.userTypeBadgeText, { color: colors.primary }]}>{tx.userType}</Text>
                </View>
              </View>
            )}
          </Animated.View>
        )}

        <Animated.View style={[styles.detailsCard, { backgroundColor: colors.surface, borderColor: colors.border, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Transaction Type</Text>
            <View style={styles.typeValueRow}>
              <Text style={[styles.detailValue, { color: colors.text }]}>{getTxTypeLabel(tx.type)}</Text>
              {isFiat && (
                <View style={[styles.fiatBadge, { backgroundColor: colors.info + '15' }]}>
                  <Text style={[styles.fiatBadgeText, { color: colors.info }]}>FIAT</Text>
                </View>
              )}
            </View>
          </View>
          <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>{isFiat ? 'Currency' : 'Crypto Asset'}</Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>{tx.currency}</Text>
          </View>
          {tx.network ? (
            <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Network</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>{tx.network}</Text>
            </View>
          ) : null}
          <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Amount</Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>{tx.amount}</Text>
          </View>
          {tx.amountUsd > 0 && (
            <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Fiat Value</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>{formatAmount(tx.amountUsd)}</Text>
            </View>
          )}
          <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Date & Time</Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>{tx.date}</Text>
          </View>
          <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Status</Text>
            <View style={[styles.statusBadge, { backgroundColor: statusColor + '15' }]}>
              <StatusIcon size={12} color={statusColor} />
              <Text style={[styles.statusBadgeText, { color: statusColor }]}>
                {TX_STATUS_CONFIG[status].label}
              </Text>
            </View>
          </View>
          <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Transaction ID</Text>
            <TouchableOpacity style={styles.copyRow} onPress={() => handleCopy(txId, 'Transaction ID')}>
              <Text style={[styles.detailValueSmall, { color: colors.text }]} numberOfLines={1}>{txId}</Text>
              <Copy size={13} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
          {tx.txHash ? (
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>TX Hash</Text>
              <TouchableOpacity style={styles.copyRow} onPress={() => handleCopy(tx.txHash!, 'Transaction hash')}>
                <Text style={[styles.detailValueSmall, { color: colors.text }]} numberOfLines={1}>
                  {tx.txHash.substring(0, 12)}...{tx.txHash.substring(tx.txHash.length - 8)}
                </Text>
                <Copy size={13} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          ) : null}
        </Animated.View>

        {(tx.senderAddress || tx.receiverAddress || tx.walletAddress) && (
          <Animated.View style={[styles.walletCard, { backgroundColor: colors.surface, borderColor: colors.border, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <View style={styles.walletHeader}>
              <Wallet size={16} color={colors.info} />
              <Text style={[styles.walletTitle, { color: colors.text }]}>Wallet Details</Text>
            </View>
            {tx.senderAddress && (
              <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Sender Address</Text>
                <TouchableOpacity style={styles.copyRow} onPress={() => handleCopy(tx.senderAddress!, 'Sender address')}>
                  <Text style={[styles.detailValueSmall, { color: colors.text }]} numberOfLines={1}>{tx.senderAddress}</Text>
                  <Copy size={13} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            )}
            {tx.receiverAddress && (
              <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Receiver Address</Text>
                <TouchableOpacity style={styles.copyRow} onPress={() => handleCopy(tx.receiverAddress!, 'Receiver address')}>
                  <Text style={[styles.detailValueSmall, { color: colors.text }]} numberOfLines={1}>{tx.receiverAddress}</Text>
                  <Copy size={13} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            )}
            {tx.walletAddress && !tx.senderAddress && !tx.receiverAddress && (
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Wallet Address</Text>
                <TouchableOpacity style={styles.copyRow} onPress={() => handleCopy(tx.walletAddress!, 'Wallet address')}>
                  <Text style={[styles.detailValueSmall, { color: colors.text }]} numberOfLines={1}>{tx.walletAddress}</Text>
                  <Copy size={13} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            )}
          </Animated.View>
        )}

        {(tx.fee || tx.feeAmount) && (
          <Animated.View style={[styles.feeCard, { backgroundColor: colors.surface, borderColor: colors.border, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <View style={styles.feeHeader}>
              <Zap size={16} color={colors.warning} />
              <Text style={[styles.feeTitle, { color: colors.text }]}>Fee Breakdown</Text>
            </View>
            {tx.fee && (
              <View style={[styles.feeRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>Network Fee</Text>
                <Text style={[styles.feeValue, { color: colors.text }]}>{tx.fee}</Text>
              </View>
            )}
            {tx.feeAmount !== undefined && tx.feeAmount > 0 && (
              <View style={styles.feeRow}>
                <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>Fee (USD equiv.)</Text>
                <Text style={[styles.feeValue, { color: colors.warning }]}>{formatAmount(tx.feeAmount)}</Text>
              </View>
            )}
          </Animated.View>
        )}

        {tx.confirmations && (
          <Animated.View style={[styles.confirmCard, { backgroundColor: colors.surface, borderColor: colors.border, opacity: fadeAnim }]}>
            <View style={styles.confirmHeader}>
              <Shield size={16} color={colors.info} />
              <Text style={[styles.confirmTitle, { color: colors.text }]}>Transaction Monitoring</Text>
            </View>
            <View style={styles.confirmBarBg}>
              <View style={[styles.confirmBarBgInner, { backgroundColor: colors.surfaceLight }]} />
              <View
                style={[
                  styles.confirmBarFill,
                  {
                    backgroundColor: tx.confirmations.current >= tx.confirmations.required ? colors.success : colors.info,
                    width: `${Math.min(100, (tx.confirmations.current / tx.confirmations.required) * 100)}%` as any,
                  },
                ]}
              />
            </View>
            <View style={styles.confirmLabels}>
              <Text style={[styles.confirmLabelText, { color: colors.textSecondary }]}>
                {tx.confirmations.current >= tx.confirmations.required
                  ? 'Fully confirmed'
                  : `Waiting for confirmations (${tx.confirmations.current}/${tx.confirmations.required})`}
              </Text>
              <Text style={[styles.confirmCount, { color: tx.confirmations.current >= tx.confirmations.required ? colors.success : colors.info }]}>
                {tx.confirmations.current}/{tx.confirmations.required}
              </Text>
            </View>
          </Animated.View>
        )}

        <Animated.View style={{ opacity: fadeAnim }}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Status Timeline</Text>

          <View style={[styles.timelineCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {timelineSteps.map((step, idx) => {
              const isLast = idx === timelineSteps.length - 1;
              const stepColor = step.completed
                ? step.isFailed ? colors.danger
                  : step.isSuspended ? colors.textMuted
                    : colors.success
                : step.active ? colors.info
                  : colors.textMuted + '40';
              return (
                <View key={idx} style={styles.timelineStep}>
                  <View style={styles.timelineDotCol}>
                    <View style={[styles.timelineDot, { backgroundColor: stepColor }]}>
                      {step.completed && !step.isFailed && !step.isSuspended && <CheckCircle size={13} color="#FFF" />}
                      {step.isFailed && <XCircle size={13} color="#FFF" />}
                      {step.isSuspended && <Ban size={13} color="#FFF" />}
                      {step.active && !step.completed && <Loader size={13} color="#FFF" />}
                    </View>
                    {!isLast && (
                      <View style={[styles.timelineLine, { backgroundColor: step.completed ? stepColor : colors.border }]} />
                    )}
                  </View>
                  <View style={styles.timelineContent}>
                    <Text style={[
                      styles.timelineLabel,
                      { color: step.completed || step.active ? colors.text : colors.textMuted },
                      (step.completed || step.active) && { fontWeight: '600' as const },
                    ]}>
                      {step.label}
                    </Text>
                    <Text style={[styles.timelineDetail, { color: colors.textSecondary }]}>{step.detail}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </Animated.View>

        <Animated.View style={[styles.actionsSection, { opacity: fadeAnim }]}>
          {explorerUrl && (
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={handleViewExplorer}
              activeOpacity={0.7}
            >
              <View style={[styles.actionIcon, { backgroundColor: colors.info + '15' }]}>
                <ExternalLink size={18} color={colors.info} />
              </View>
              <View style={styles.actionInfo}>
                <Text style={[styles.actionTitle, { color: colors.text }]}>View on Explorer</Text>
                <Text style={[styles.actionSub, { color: colors.textSecondary }]}>
                  {tx.network ? `${tx.network} blockchain` : 'View on blockchain'}
                </Text>
              </View>
              <ArrowRight size={16} color={colors.textMuted} />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={handleShare}
            activeOpacity={0.7}
          >
            <View style={[styles.actionIcon, { backgroundColor: colors.primary + '15' }]}>
              <Share2 size={18} color={colors.primary} />
            </View>
            <View style={styles.actionInfo}>
              <Text style={[styles.actionTitle, { color: colors.text }]}>Share Transaction</Text>
              <Text style={[styles.actionSub, { color: colors.textSecondary }]}>Share details via deep link</Text>
            </View>
            <ArrowRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={handleContactSupport}
            activeOpacity={0.7}
          >
            <View style={[styles.actionIcon, { backgroundColor: colors.success + '15' }]}>
              <MessageCircle size={18} color={colors.success} />
            </View>
            <View style={styles.actionInfo}>
              <Text style={[styles.actionTitle, { color: colors.text }]}>Contact Support</Text>
              <Text style={[styles.actionSub, { color: colors.textSecondary }]}>TX ID auto-attached: {txId}</Text>
            </View>
            <ArrowRight size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </Animated.View>

        {isFiat && tx.type === 'fiat_send' && tx.username && (
          <Animated.View style={[styles.transferCard, { backgroundColor: colors.surface, borderColor: colors.border, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <View style={styles.transferHeader}>
              <Send size={16} color={colors.info} />
              <Text style={[styles.transferTitle, { color: colors.text }]}>Transfer Details</Text>
            </View>
            <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Recipient</Text>
              <Text style={[styles.detailValue, { color: colors.primary }]}>@{tx.username}</Text>
            </View>
            <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Transfer Type</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>Internal (TCX User)</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Transfer Fee</Text>
              <Text style={[styles.detailValue, { color: colors.success }]}>FREE</Text>
            </View>
          </Animated.View>
        )}

        {isFiat && (tx.type === 'withdraw') && (
          <Animated.View style={[styles.withdrawInfoCard, { backgroundColor: colors.surface, borderColor: colors.border, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <View style={styles.withdrawInfoHeader}>
              <ArrowRight size={16} color={colors.danger} />
              <Text style={[styles.withdrawInfoTitle, { color: colors.text }]}>Withdrawal Info</Text>
            </View>
            <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Method</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>
                {tx.description.includes('MoMo') ? 'Mobile Money' : 'Bank Transfer'}
              </Text>
            </View>
            <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Destination</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>{tx.description.replace('To ', '')}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Est. Arrival</Text>
              <Text style={[styles.detailValue, { color: colors.info }]}>
                {tx.description.includes('MoMo') ? '1-15 minutes' : '1-24 hours'}
              </Text>
            </View>
          </Animated.View>
        )}

        {isFiat && (tx.type === 'deposit') && (
          <Animated.View style={[styles.depositInfoCard, { backgroundColor: colors.surface, borderColor: colors.border, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <View style={styles.depositInfoHeader}>
              <ArrowRight size={16} color={colors.success} />
              <Text style={[styles.depositInfoTitle, { color: colors.text }]}>Deposit Info</Text>
            </View>
            <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Method</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>
                {tx.description.includes('MoMo') ? 'Mobile Money' : tx.description.includes('Virtual') ? 'Virtual Account' : 'Bank Transfer'}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Credited To</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>TCX Wallet (Fiat)</Text>
            </View>
          </Animated.View>
        )}

        <Animated.View style={[styles.securityNote, { backgroundColor: colors.success + '08', borderColor: colors.success + '20', opacity: fadeAnim }]}>
          <Lock size={14} color={colors.success} />
          <Text style={[styles.securityNoteText, { color: colors.textSecondary }]}>
            {isFiat
              ? 'This transaction was securely processed and monitored by TCX compliance.'
              : 'This transaction is recorded on the blockchain and secured by TCX.'}
          </Text>
        </Animated.View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20 },
  headerBtn: { padding: 8, marginRight: 4 },
  statusSection: { alignItems: 'center', paddingVertical: 20 },
  statusIconOuter: { width: 88, height: 88, borderRadius: 44, justifyContent: 'center', alignItems: 'center' },
  statusIconInner: { width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center' },
  statusLabel: { fontSize: 15, fontWeight: '700' as const, marginTop: 14, letterSpacing: 0.5 },
  statusDetail: { fontSize: 13, marginTop: 6, textAlign: 'center' as const, paddingHorizontal: 20 },
  txTitle: { fontSize: 20, fontWeight: '700' as const, marginTop: 10 },
  txAmount: { fontSize: 28, fontWeight: '800' as const, marginTop: 4 },
  txUsd: { fontSize: 15, marginTop: 4 },
  geoWarning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  geoWarningText: { flex: 1 },
  geoWarningTitle: { fontSize: 13, fontWeight: '700' as const },
  geoWarningDesc: { fontSize: 12, marginTop: 4 },
  noteCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  noteContent: { flex: 1 },
  noteLabel: { fontSize: 12, fontWeight: '600' as const },
  noteValue: { fontSize: 14, marginTop: 4 },
  detailsCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 16 },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 0.5,
  },
  detailLabel: { fontSize: 13 },
  detailValue: { fontSize: 14, fontWeight: '600' as const },
  detailValueSmall: { fontSize: 13, fontWeight: '500' as const, maxWidth: 170 },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeText: { fontSize: 12, fontWeight: '600' as const },
  copyRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  feeCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  feeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  feeTitle: { fontSize: 15, fontWeight: '700' as const },
  feeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 0.5,
  },
  feeLabel: { fontSize: 13 },
  feeValue: { fontSize: 14, fontWeight: '600' as const },
  confirmCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 20,
  },
  confirmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  confirmTitle: { fontSize: 15, fontWeight: '700' as const },
  confirmBarBg: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    position: 'relative' as const,
  },
  confirmBarBgInner: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 4,
  },
  confirmBarFill: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    bottom: 0,
    borderRadius: 4,
  },
  confirmLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  confirmLabelText: { fontSize: 12, flex: 1 },
  confirmCount: { fontSize: 14, fontWeight: '700' as const },
  sectionTitle: { fontSize: 17, fontWeight: '700' as const, marginBottom: 12 },
  timelineCard: { borderRadius: 16, borderWidth: 1, padding: 18, marginBottom: 20 },
  timelineStep: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  timelineDotCol: { alignItems: 'center' },
  timelineDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timelineLine: { width: 2, height: 32 },
  timelineContent: { flex: 1, paddingBottom: 16 },
  timelineLabel: { fontSize: 14, paddingTop: 3 },
  timelineDetail: { fontSize: 12, marginTop: 3 },
  actionsSection: { gap: 8, marginTop: 4 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  actionIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionInfo: { flex: 1 },
  actionTitle: { fontSize: 15, fontWeight: '600' as const },
  actionSub: { fontSize: 12, marginTop: 2 },
  notFound: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, padding: 40 },
  notFoundText: { fontSize: 18, fontWeight: '700' as const },
  backBtn: { paddingHorizontal: 28, paddingVertical: 14, borderRadius: 14 },
  backBtnText: { color: '#FFF', fontSize: 15, fontWeight: '600' as const },
  userInfoCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 16 },
  userInfoHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 16, paddingBottom: 4 },
  userInfoTitle: { fontSize: 15, fontWeight: '700' as const },
  userTypeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  userTypeBadgeText: { fontSize: 12, fontWeight: '600' as const },
  walletCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 16 },
  walletHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 16, paddingBottom: 4 },
  walletTitle: { fontSize: 15, fontWeight: '700' as const },
  securityNote: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 14, borderWidth: 1, marginTop: 8 },
  securityNoteText: { flex: 1, fontSize: 12, lineHeight: 18 },
  typeValueRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  fiatBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  fiatBadgeText: { fontSize: 10, fontWeight: '700' as const },
  transferCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 16 },
  transferHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 16, paddingBottom: 4 },
  transferTitle: { fontSize: 15, fontWeight: '700' as const },
  withdrawInfoCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 16 },
  withdrawInfoHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 16, paddingBottom: 4 },
  withdrawInfoTitle: { fontSize: 15, fontWeight: '700' as const },
  depositInfoCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 16 },
  depositInfoHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 16, paddingBottom: 4 },
  depositInfoTitle: { fontSize: 15, fontWeight: '700' as const },
});
