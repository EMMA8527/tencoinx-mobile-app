import React, { useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Alert,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import {
  CheckCircle,
  Clock,
  XCircle,
  Copy,
  Share2,
  MessageCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Send,
  Shield,
  FileText,
  Wallet,
  ArrowRight,
  RefreshCw,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { presentShareMenu, buildReceiptHtml } from '@/utils/share-receipt';
import { formatUserName, getTypeIcon } from "@/utils"

type TxStatus = 'pending' | 'processing' | 'completed' | 'failed';
type TxType = 'deposit' | 'withdraw' | 'send' | 'debit' | 'credit' | 'request' | 'receive' | 'card_fund';

const STATUS_CONFIG: Record<TxStatus, { label: string; colorKey: string; emoji: string }> = {
  pending: { label: 'Pending', colorKey: 'warning', emoji: '⏳' },
  processing: { label: 'Processing', colorKey: 'info', emoji: '⚙️' },
  completed: { label: 'Completed', colorKey: 'success', emoji: '✅' },
  failed: { label: 'Failed', colorKey: 'danger', emoji: '❌' },
};

const normalizeStatus = (status?: string): TxStatus => {
  const value = String(status || '').toLowerCase();
  if (value === 'completed' || value === 'complete' || value === 'success') return 'completed';
  if (value === 'processing' || value === 'in_progress') return 'processing';
  if (value === 'failed' || value === 'failure' || value === 'cancelled') return 'failed';
  return 'pending';
};

export default function FiatReceiptScreen() {
  const { colors, currency } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  let params = useLocalSearchParams<{
    txId?: string;
    type?: string;
    title?: string;
    amount?: string;
    fee?: string;
    totalAmount?: string;
    status?: string;
    date?: string;
    method?: string;
    sub?: string;
    direction?: string;
    currencyCode?: string;
    currencySymbol?: string;
    formattedAmount?: string;
    statusLabel?: string;
    relativeTime?: string;
    hasReceipt?: string;
  }>();

  const txId = params.txId || `TCX-${Date.now().toString(36).toUpperCase()}`;
  const type = (params.type?.toLowerCase() || 'deposit') as TxType;
  const title = params.title || 'Transaction';
  const amount = parseFloat(params.amount || '0');
  const totalAmount = parseFloat(params.totalAmount || '0');
  const fee = parseFloat(params.fee || '0');
  const status = normalizeStatus(params.status);
  const date = params.date || new Date().toLocaleDateString();
  const method = params.method || 'Bank Transfer';
  const sub = params.sub || '';
  const direction = params.direction || type;
  const currencyCode = params.currencyCode || currency.code;
  const currencySymbol = params.currencySymbol || currency.symbol;
  const formattedAmount = params.formattedAmount;
  const relativeTime = params.relativeTime;
  const hasReceipt = params.hasReceipt;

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

  const formatLocal = useCallback((val: number): string => {
    if (currency.code === 'USD') {
      return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    return `${currencySymbol}${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }, [currency.code, currencySymbol]);

  const statusConf = STATUS_CONFIG[status];
  const statusLabel = params.statusLabel || statusConf.label;
  const getStatusColor = useCallback((): string => {
    switch (statusConf.colorKey) {
      case 'warning': return colors.warning;
      case 'info': return colors.info;
      case 'success': return colors.success;
      case 'danger': return colors.danger;
      default: return colors.textMuted;
    }
  }, [statusConf, colors]);

  const statusColor = getStatusColor();

  const getStatusIcon = useCallback(() => {
    switch (status) {
      case 'completed': return CheckCircle;
      case 'failed': return XCircle;
      default: return Clock;
    }
  }, [status]);

  const TypeIcon = getTypeIcon(type);
  const StatusIcon = getStatusIcon();

  const isPositive = formattedAmount ? !formattedAmount.trim().startsWith('-') : type === 'deposit' || type === 'credit' || type === 'receive' || type === 'request';
  const typeLabel = type === 'deposit' || type === 'credit' || type === 'receive' || type === 'request'
    ? 'Deposit'
    : type === 'withdraw' || type === 'debit' || type === 'card_fund'
      ? 'Withdrawal'
      : 'Transfer';
  const displayAmount = formattedAmount || `${isPositive ? '+' : '-'}${formatLocal(totalAmount)}`;

  const handleCopy = useCallback(async (text: string, label: string) => {
    await Clipboard.setStringAsync(text);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Copied', `${label} copied to clipboard`);
  }, []);

  const handleShare = useCallback(async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const message = [
      `Transaction Receipt — TenCoinX`,
      ``,
      `Transaction ID: ${txId}`,
      `Type: ${typeLabel}`,
      `Title: ${title}`,
      `Amount: ${displayAmount}`,
      `Fee: ${fee > 0 ? formatLocal(fee) : 'Free'}`,
      `Net Amount: ${formatLocal(amount)}`,
      `Status: ${statusConf.emoji} ${statusLabel}`,
      `Method: ${method}`,
      `Direction: ${direction}`,
      `Date: ${date}`,
      relativeTime ? `Time: ${relativeTime}` : '',
      ``,
      `User: ${formatUserName(user) || 'N/A'}`,
      `Currency: ${currencyCode}`,
      ``,
      `🔒 This transaction was securely processed on TCX.`,
    ].join('\n');

    const html = buildReceiptHtml({
      title: `${typeLabel} Receipt`,
      txId,
      amount: displayAmount,
      status: `${statusConf.emoji} ${statusLabel}`,
      rows: [
        { label: 'Title', value: title },
        { label: 'Transaction Type', value: typeLabel },
        { label: 'Amount', value: formatLocal(totalAmount) },
        { label: 'Fee', value: fee > 0 ? formatLocal(fee) : 'FREE' },
        { label: isPositive ? 'Credited' : 'Net Amount', value: formatLocal(amount) },
        { label: 'Method', value: method },
        { label: 'Currency', value: `${currency.flag} ${currencyCode}` },
        { label: 'Direction', value: direction },
        { label: 'Date', value: date },
        ...(relativeTime ? [{ label: 'Time', value: relativeTime }] : []),
        { label: 'User', value: formatUserName(user) || 'N/A' },
        { label: 'Username', value: user?.username ? `@${user.username}` : 'N/A' },
      ],
    });
    presentShareMenu({ message, html, fileName: `receipt-${txId}.pdf`, title: 'Share Receipt' });
  }, [txId, typeLabel, title, displayAmount, amount, fee, totalAmount, statusConf, statusLabel, method, direction, date, relativeTime, user, currency.flag, currencyCode, formatLocal, isPositive]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{
        headerShown: true,
        title: 'Transaction Receipt',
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
            {statusConf.emoji} {statusLabel}
          </Text>
          <View style={styles.typeRow}>
            <View style={[styles.typeChip, { backgroundColor: isPositive ? colors.success + '15' : colors.danger + '15' }]}>
              <TypeIcon size={14} color={isPositive ? colors.success : colors.danger} />
              <Text style={[styles.typeChipText, { color: isPositive ? colors.success : colors.danger }]}>{typeLabel}</Text>
            </View>
          </View>
          <Text style={[styles.txAmount, { color: colors.text }]}>
            {displayAmount}
          </Text>
          {sub ? <Text style={[styles.txSub, { color: colors.textSecondary }]}>{sub}</Text> : null}
        </Animated.View>

        <Animated.View style={[styles.receiptCard, { backgroundColor: colors.surface, borderColor: colors.border, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.receiptHeader}>
            <FileText size={16} color={colors.primary} />
            <Text style={[styles.receiptHeaderText, { color: colors.text }]}>Receipt Details</Text>
          </View>

          <View style={[styles.receiptRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.receiptLabel, { color: colors.textSecondary }]}>Title</Text>
            <Text style={[styles.receiptValue, { color: colors.text }]}>{title}</Text>
          </View>

          <View style={[styles.receiptRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.receiptLabel, { color: colors.textSecondary }]}>Transaction Type</Text>
            <Text style={[styles.receiptValue, { color: colors.text }]}>{typeLabel}</Text>
          </View>

          <View style={[styles.receiptRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.receiptLabel, { color: colors.textSecondary }]}>Transaction ID</Text>
            <TouchableOpacity style={styles.copyRow} onPress={() => handleCopy(txId, 'Transaction ID')}>
              <Text style={[styles.receiptValueSmall, { color: colors.text }]} numberOfLines={1}>{txId}</Text>
              <Copy size={13} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <View style={[styles.receiptRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.receiptLabel, { color: colors.textSecondary }]}>Status</Text>
            <View style={[styles.statusBadge, { backgroundColor: statusColor + '15' }]}>
              <StatusIcon size={12} color={statusColor} />
              <Text style={[styles.statusBadgeText, { color: statusColor }]}>{statusLabel}</Text>
            </View>
          </View>

          <View style={[styles.receiptRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.receiptLabel, { color: colors.textSecondary }]}>Method</Text>
            <Text style={[styles.receiptValue, { color: colors.text }]}>{method}</Text>
          </View>

          <View style={[styles.receiptRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.receiptLabel, { color: colors.textSecondary }]}>Direction</Text>
            <Text style={[styles.receiptValue, { color: colors.text }]}>{direction}</Text>
          </View>

          <View style={[styles.receiptRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.receiptLabel, { color: colors.textSecondary }]}>Date & Time</Text>
            <Text style={[styles.receiptValue, { color: colors.text }]}>{date}</Text>
          </View>

          {relativeTime ? (
            <View style={[styles.receiptRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.receiptLabel, { color: colors.textSecondary }]}>Time</Text>
              <Text style={[styles.receiptValue, { color: colors.text }]}>{relativeTime}</Text>
            </View>
          ) : null}

          <View style={[styles.receiptRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.receiptLabel, { color: colors.textSecondary }]}>Currency</Text>
            <Text style={[styles.receiptValue, { color: colors.text }]}>{currency.flag} {currencyCode}</Text>
          </View>

          {hasReceipt ? (
            <View style={[styles.receiptRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.receiptLabel, { color: colors.textSecondary }]}>Receipt</Text>
              <Text style={[styles.receiptValue, { color: colors.text }]}>
                {hasReceipt === 'true' ? 'Available' : 'Unavailable'}
              </Text>
            </View>
          ) : null}
        </Animated.View>

        <Animated.View style={[styles.userCard, { backgroundColor: colors.surface, borderColor: colors.border, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.userCardHeader}>
            <Wallet size={16} color={colors.primary} />
            <Text style={[styles.userCardTitle, { color: colors.text }]}>User Details</Text>
          </View>
          <View style={[styles.receiptRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.receiptLabel, { color: colors.textSecondary }]}>Full Name</Text>
            <Text style={[styles.receiptValue, { color: colors.text }]}>{formatUserName(user) || 'N/A'}</Text>
          </View>
          <View style={[styles.receiptRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.receiptLabel, { color: colors.textSecondary }]}>Username</Text>
            <Text style={[styles.receiptValue, { color: colors.text }]}>@{user?.username || 'N/A'}</Text>
          </View>
          <View style={styles.receiptRow}>
            <Text style={[styles.receiptLabel, { color: colors.textSecondary }]}>Description</Text>
            <Text style={[styles.receiptValue, { color: colors.text }]}>{title}</Text>
          </View>
        </Animated.View>

        <Animated.View style={[styles.feeCard, { backgroundColor: colors.surface, borderColor: colors.border, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.feeCardHeader}>
            <Text style={[styles.feeCardTitle, { color: colors.text }]}>Transaction Breakdown</Text>
          </View>
          <View style={[styles.feeRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>Amount</Text>
            <Text style={[styles.feeValue, { color: colors.text }]}>{formatLocal(amount)}</Text>
          </View>
          <View style={[styles.feeRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>Fee</Text>
            <Text style={[styles.feeValue, { color: fee > 0 ? colors.warning : colors.success }]}>
              {fee > 0 ? formatLocal(fee) : 'FREE'}
            </Text>
          </View>
          <View style={styles.feeRow}>
            <Text style={[styles.feeLabelBold, { color: colors.text }]}>
              {isPositive ? 'Credited' : 'Net Amount'}
            </Text>
            <Text style={[styles.feeValueBold, { color: colors.success }]}>{formatLocal(amount)}</Text>
          </View>
        </Animated.View>

        <View style={[styles.securityNote, { backgroundColor: colors.primary + '08', borderColor: colors.primary + '18' }]}>
          <Shield size={14} color={colors.primary} />
          <Text style={[styles.securityNoteText, { color: colors.textSecondary }]}>
            This transaction was securely processed and recorded on TCX. All transactions are monitored for security.
          </Text>
        </View>

        <Animated.View style={[styles.actionsSection, { opacity: fadeAnim }]}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={handleShare}
            activeOpacity={0.7}
          >
            <View style={[styles.actionIcon, { backgroundColor: colors.primary + '15' }]}>
              <Share2 size={18} color={colors.primary} />
            </View>
            <View style={styles.actionInfo}>
              <Text style={[styles.actionTitle, { color: colors.text }]}>Share Receipt</Text>
              <Text style={[styles.actionSub, { color: colors.textSecondary }]}>Share transaction details</Text>
            </View>
            <ArrowRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          {status === 'failed' && (
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                router.back();
              }}
              activeOpacity={0.7}
            >
              <View style={[styles.actionIcon, { backgroundColor: colors.warning + '15' }]}>
                <RefreshCw size={18} color={colors.warning} />
              </View>
              <View style={styles.actionInfo}>
                <Text style={[styles.actionTitle, { color: colors.text }]}>Retry Transaction</Text>
                <Text style={[styles.actionSub, { color: colors.textSecondary }]}>Try this transaction again</Text>
              </View>
              <ArrowRight size={16} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </Animated.View>

        <View style={{ height: 30 }} />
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
  typeRow: { marginTop: 8 },
  typeChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 10 },
  typeChipText: { fontSize: 13, fontWeight: '600' as const },
  txAmount: { fontSize: 32, fontWeight: '800' as const, marginTop: 10 },
  txSub: { fontSize: 14, marginTop: 4 },
  receiptCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 12 },
  receiptHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 10 },
  receiptHeaderText: { fontSize: 15, fontWeight: '700' as const },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 0.5,
  },
  receiptLabel: { fontSize: 13 },
  receiptValue: { fontSize: 14, fontWeight: '600' as const },
  receiptValueSmall: { fontSize: 13, fontWeight: '500' as const, maxWidth: 180 },
  copyRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeText: { fontSize: 12, fontWeight: '600' as const },
  userCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 12 },
  userCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 10 },
  userCardTitle: { fontSize: 15, fontWeight: '700' as const },
  feeCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 12 },
  feeCardHeader: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 10 },
  feeCardTitle: { fontSize: 15, fontWeight: '700' as const },
  feeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 0.5,
  },
  feeLabel: { fontSize: 13 },
  feeValue: { fontSize: 14, fontWeight: '600' as const },
  feeLabelBold: { fontSize: 14, fontWeight: '700' as const },
  feeValueBold: { fontSize: 14, fontWeight: '700' as const },
  securityNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 12, borderRadius: 10, borderWidth: 1, marginBottom: 16 },
  securityNoteText: { flex: 1, fontSize: 11, lineHeight: 16 },
  actionsSection: { gap: 8, marginBottom: 20 },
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
  doneBtn: { height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  doneBtnText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' as const },
});
