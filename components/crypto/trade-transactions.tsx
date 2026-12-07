import React from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowLeftRight,
  CheckCircle,
  Clock,
  FileText,
  XCircle,
} from 'lucide-react-native';
import { TradeTransactionResponseItem } from '@/types/transactions.types';

interface TradeTransactionsProps {
  loading?: boolean;
  transactions: TradeTransactionResponseItem[];
  onPress: (transaction: TradeTransactionResponseItem) => void;
  txLoadingOpacity?: Animated.AnimatedInterpolation<string | number>;
  colors: any;
}

const getStatusColor = (status: string, colors: any) => {
  switch (status.toLowerCase()) {
    case 'completed':
    case 'complete':
    case 'success':
      return colors.success;
    case 'processing':
    case 'in_progress':
      return colors.info;
    case 'failed':
    case 'failure':
    case 'cancelled':
    case 'rejected':
      return colors.danger;
    default:
      return colors.warning;
  }
};

const formatAmount = (value: string | number | undefined, currency: string) => {
  const amount = Number(value || 0);
  if (!Number.isFinite(amount)) return `${value || '0'} ${currency}`.trim();
  return `${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  })} ${currency}`.trim();
};

export default function TradeTransactions({
  loading = false,
  transactions,
  onPress,
  txLoadingOpacity,
  colors,
}: TradeTransactionsProps) {
  if (loading) {
    return (
      <View style={[styles.skeletonList, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {[0, 1, 2].map((item) => (
          <Animated.View
            key={item}
            style={[
              styles.row,
              item < 2 && { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
              txLoadingOpacity ? { opacity: txLoadingOpacity } : null,
            ]}
          >
            <View style={[styles.icon, { backgroundColor: colors.primary + '18' }]} />
            <View style={styles.info}>
              <View style={[styles.skeletonLine, styles.skeletonTitle, { backgroundColor: colors.border }]} />
              <View style={[styles.skeletonLine, styles.skeletonSubtitle, { backgroundColor: colors.border }]} />
            </View>
            <View style={styles.trailing}>
              <View style={[styles.skeletonLine, styles.skeletonAmount, { backgroundColor: colors.border }]} />
              <View style={[styles.skeletonLine, styles.skeletonTime, { backgroundColor: colors.border }]} />
            </View>
          </Animated.View>
        ))}
      </View>
    );
  }

  if (transactions.length === 0) {
    return (
      <View style={[styles.emptyState, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.emptyTitle, { color: colors.text }]}>No Trade Transactions</Text>
        <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
          Your crypto buy and sell orders will appear here.
        </Text>
      </View>
    );
  }

  return (
    <>
      {transactions.map((transaction, index) => {
        const isBuy = String(transaction.type || '').toLowerCase().includes('buy');
        const accentColor = isBuy ? colors.success : colors.danger;
        const cryptoSymbol = transaction.cryptoCurrency || transaction.tokenSymbol || 'CRYPTO';
        const cryptoAmount = transaction.cryptoAmount || transaction.amount || '0';
        const fiatSymbol = transaction.fiatCurrency || transaction.currency || '';
        const fiatAmount = transaction.fiatAmount || transaction.amountLocal;
        const status = String(transaction.status || 'pending');
        const statusColor = getStatusColor(status, colors);
        const StatusIcon =
          statusColor === colors.success
            ? CheckCircle
            : statusColor === colors.danger
              ? XCircle
              : Clock;
        const date = transaction.createdAt || transaction.date;
        const timeLabel = date && !Number.isNaN(new Date(date).getTime())
          ? new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
          : transaction.time || '';
        const exchangeLabel = isBuy
          ? `${fiatSymbol || 'Fiat'}  ›  ${cryptoSymbol}`
          : `${cryptoSymbol}  ›  ${fiatSymbol || 'Fiat'}`;

        return (
          <TouchableOpacity
            key={transaction.id || transaction.refId}
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={() => onPress(transaction)}
            activeOpacity={0.7}
            testID={`trade-tx-${transaction.id}`}
          >
            <View style={[styles.icon, { backgroundColor: colors.primary + '15' }]}>
              <ArrowLeftRight size={19} color={colors.primary} />
            </View>
            <View style={styles.info}>
              <View style={styles.titleRow}>
                <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
                  {isBuy ? 'Bought' : 'Sold'} {cryptoSymbol}
                </Text>
              </View>
              <View style={styles.subtitleRow}>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]} numberOfLines={1}>
                  {exchangeLabel}
                </Text>
                <View style={[styles.statusBadge, { backgroundColor: statusColor + '15' }]}>
                  <StatusIcon size={10} color={statusColor} />
                  <Text style={[styles.statusText, { color: statusColor }]}>
                    {transaction.statusLabel || status}
                  </Text>
                </View>
              </View>
            </View>
            <View style={styles.trailing}>
              <Text style={[styles.amount, { color: accentColor }]} numberOfLines={1}>
                {formatAmount(cryptoAmount, cryptoSymbol)}
              </Text>
              <View style={styles.timeRow}>
                <Text style={[styles.time, { color: colors.textMuted }]} numberOfLines={1}>
                  {timeLabel}
                </Text>
                <FileText size={12} color={colors.textMuted} />
              </View>
              {fiatAmount ? (
                <Text style={[styles.fiatAmount, { color: colors.textSecondary }]} numberOfLines={1}>
                  {formatAmount(fiatAmount, fiatSymbol)}
                </Text>
              ) : null}
            </View>
          </TouchableOpacity>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  skeletonList: {
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
    overflow: 'hidden',
    paddingHorizontal: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  info: { flex: 1, minWidth: 0 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
  assetChip: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  assetChipText: { fontSize: 9, fontWeight: '800' },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  subtitle: { fontSize: 11, flexShrink: 1 },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusText: { fontSize: 10, fontWeight: '600' },
  trailing: { alignItems: 'flex-end', marginLeft: 8, maxWidth: '40%' },
  amount: { fontSize: 14, fontWeight: '700' },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  time: { fontSize: 11 },
  fiatAmount: { fontSize: 10, marginTop: 3 },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 24,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700' },
  emptySubtitle: { fontSize: 13, textAlign: 'center', paddingHorizontal: 20 },
  skeletonLine: { borderRadius: 5 },
  skeletonTitle: { width: '68%', height: 13, marginBottom: 9 },
  skeletonSubtitle: { width: '52%', height: 10 },
  skeletonAmount: { width: 72, height: 13, marginBottom: 9 },
  skeletonTime: { width: 54, height: 10 },
});
