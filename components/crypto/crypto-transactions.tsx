import React, { useCallback } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle,
  Clock,
  FileText,
  TrendingDown,
  TrendingUp,
  XCircle,
} from 'lucide-react-native';
import { CryptoTransactionResponseItem, TxStatus } from '@/types/transactions.types';
import { getTypeIcon } from '@/utils';

export interface CryptoTransactionsProps {
  cryptoTransLoading?: boolean;
  transactions?: CryptoTransactionResponseItem[];
  handleViewReceipt: (tx: CryptoTransactionResponseItem) => void;
  txLoadingOpacity?: Animated.AnimatedInterpolation<string | number>;
  colors: any;
  statusConfig?: any;
  formatLocal?: (amount: number) => string;
  emptyTitle?: string;
  emptySubtitle?: string;
}

const DEFAULT_STATUS_CONFIG: Record<
  string,
  { color: string; icon: typeof CheckCircle; label: string }
> = {
  pending: { color: 'warning', icon: Clock, label: 'Pending' },
  processing: { color: 'info', icon: Clock, label: 'Processing' },
  completed: { color: 'success', icon: CheckCircle, label: 'Completed' },
  failed: { color: 'danger', icon: XCircle, label: 'Failed' },
  cancelled: { color: 'danger', icon: XCircle, label: 'Cancelled' },
};

export default function CryptoTransactions({
  cryptoTransLoading = false,
  transactions,
  handleViewReceipt,
  txLoadingOpacity,
  colors,
  statusConfig = DEFAULT_STATUS_CONFIG,
}: CryptoTransactionsProps) {
  const items = transactions || [];

  const getStatusColor = useCallback(
    (status?: string): string => {
      const key = status ? status.toLowerCase() : 'pending';
      const config = statusConfig[key] || DEFAULT_STATUS_CONFIG[key] || DEFAULT_STATUS_CONFIG.pending;
      const colorProp = config.color;
      return (colors as any)[colorProp] || colors.textMuted;
    },
    [colors, statusConfig],
  );

  const getCryptoIcon = useCallback((type?: string) => {
    const t = String(type || '').toLowerCase();
    if (t === 'deposit' || t === 'receive') return ArrowDownLeft;
    if (t === 'withdraw' || t === 'send') return ArrowUpRight;
    if (t === 'buy' || t === 'buy_crypto') return TrendingUp;
    if (t === 'sell' || t === 'sell_crypto') return TrendingDown;
    return getTypeIcon(t);
  }, []);

  if (cryptoTransLoading) {
    return (
      <View
        style={[
          styles.txSkeletonList,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        {[0, 1, 2].map((item) => (
          <Animated.View
            key={item}
            style={[
              styles.txSkeletonRow,
              item < 2 && {
                borderBottomColor: colors.border,
                borderBottomWidth: 0.5,
              },
              txLoadingOpacity ? { opacity: txLoadingOpacity } : null,
            ]}
          >
            <View
              style={[
                styles.txSkeletonIcon,
                { backgroundColor: colors.primary + '18' },
              ]}
            />
            <View style={styles.txSkeletonInfo}>
              <View
                style={[
                  styles.txSkeletonLine,
                  styles.txSkeletonTitle,
                  { backgroundColor: colors.border },
                ]}
              />
              <View
                style={[
                  styles.txSkeletonLine,
                  styles.txSkeletonSubtitle,
                  { backgroundColor: colors.border },
                ]}
              />
            </View>
            <View style={styles.txSkeletonRight}>
              <View
                style={[
                  styles.txSkeletonLine,
                  styles.txSkeletonAmount,
                  { backgroundColor: colors.border },
                ]}
              />
              <View
                style={[
                  styles.txSkeletonLine,
                  styles.txSkeletonTime,
                  { backgroundColor: colors.border },
                ]}
              />
            </View>
          </Animated.View>
        ))}
      </View>
    );
  }

  if (items.length === 0) {
    return (
      <View
        style={[
          styles.txState,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.txStateTitle, { color: colors.text }]}>
          No crypto transactions yet
        </Text>
        <Text style={[styles.txStateText, { color: colors.textMuted }]}>
          Your crypto deposits, withdrawals, and trade activity will appear here.
        </Text>
      </View>
    );
  }

  return (
    <>
      {items.map((tx, idx) => {
        const Icon = getCryptoIcon(tx.txType || tx.type);
        const isPositive = tx.txType === 'incoming';
        const statusKey = String(tx.status || 'pending').toLowerCase();
        const statusColor = getStatusColor(tx.status);
        const config = statusConfig[statusKey] || DEFAULT_STATUS_CONFIG[statusKey] || DEFAULT_STATUS_CONFIG.pending;
        const StatusIcon = config.icon || CheckCircle;

        const tokenBadge = tx.tokenSymbol || 'CRYPTO';
        const networkBadge = tx.blockchain || tx.network;

        const rawAmount = Math.abs(parseFloat(String(tx.amountLocal || tx.amount || '0'))) || 0;
        const amountText =
          tx.formattedAmount ||
          `${isPositive ? '+' : '-'}${rawAmount} ${tokenBadge}`;

        return (
          <TouchableOpacity
            key={tx.id}
            style={[
              styles.txRow,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
              idx < items.length - 1 && {
                borderBottomWidth: 0.5,
                borderBottomColor: colors.border,
              },
            ]}
            onPress={() => handleViewReceipt(tx)}
            activeOpacity={0.7}
            testID={`crypto-tx-${tx.id}`}
          >
            <View
              style={[
                styles.txIcon,
                {
                  backgroundColor: isPositive
                    ? colors.success + '15'
                    : colors.danger + '15',
                },
              ]}
            >
              <Icon
                size={18}
                color={isPositive ? colors.success : colors.danger}
              />
            </View>
            <View style={styles.txInfo}>
              <View style={styles.txTitleRow}>
                <Text
                  style={[styles.txTitle, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {tx.title}
                </Text>
                <View
                  style={[
                    styles.tokenChip,
                    { backgroundColor: colors.primary + '14' },
                  ]}
                >
                  <Text style={[styles.tokenChipText, { color: colors.primary }]}>
                    {tokenBadge}
                  </Text>
                </View>
                {networkBadge && (
                  <View
                    style={[
                      styles.networkChip,
                      { backgroundColor: colors.info + '14' },
                    ]}
                  >
                    <Text
                      style={[styles.networkChipText, { color: colors.info }]}
                      numberOfLines={1}
                    >
                      {networkBadge}
                    </Text>
                  </View>
                )}
              </View>
              <View style={styles.txSubRow}>
                <Text
                  style={[styles.txSub, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  {tx.sub}
                </Text>
                <View
                  style={[
                    styles.txStatusBadge,
                    { backgroundColor: statusColor + '15' },
                  ]}
                >
                  <StatusIcon size={10} color={statusColor} />
                  <Text style={[styles.txStatusText, { color: statusColor }]}>
                    {tx.statusLabel || config.label}
                  </Text>
                </View>
              </View>
            </View>
            <View style={styles.txRight}>
              <Text
                style={[
                  styles.txAmount,
                  { color: isPositive ? colors.success : colors.danger },
                ]}
              >
                {amountText}
              </Text>
              <View style={styles.txTimeRow}>
                <Text style={[styles.txTime, { color: colors.textMuted }]}>
                  {tx.time}
                </Text>
                <FileText size={12} color={colors.textMuted} />
              </View>
            </View>
          </TouchableOpacity>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  txIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  txInfo: { flex: 1 },
  txTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  txTitle: { fontSize: 15, fontWeight: '600' as const, maxWidth: '60%' },
  tokenChip: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tokenChipText: { fontSize: 9, fontWeight: '800' as const },
  networkChip: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  networkChipText: { fontSize: 9, fontWeight: '700' as const },
  txSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  txSub: { fontSize: 12, maxWidth: '65%' },
  txStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  txStatusText: { fontSize: 10, fontWeight: '600' as const },
  txRight: { alignItems: 'flex-end' as const, marginLeft: 8 },
  txAmount: { fontSize: 14, fontWeight: '700' as const },
  txTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  txTime: { fontSize: 11 },
  txState: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 24,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  txStateTitle: { fontSize: 15, fontWeight: '700' as const },
  txStateText: { fontSize: 13, textAlign: 'center' as const, paddingHorizontal: 20 },
  txSkeletonList: {
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
    overflow: 'hidden',
    paddingHorizontal: 14,
  },
  txSkeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  txSkeletonIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    marginRight: 12,
  },
  txSkeletonInfo: { flex: 1 },
  txSkeletonRight: { alignItems: 'flex-end' as const, width: 92 },
  txSkeletonLine: { borderRadius: 5 },
  txSkeletonTitle: { width: '68%', height: 13, marginBottom: 9 },
  txSkeletonSubtitle: { width: '44%', height: 10 },
  txSkeletonAmount: { width: 72, height: 13, marginBottom: 9 },
  txSkeletonTime: { width: 54, height: 10 },
});
