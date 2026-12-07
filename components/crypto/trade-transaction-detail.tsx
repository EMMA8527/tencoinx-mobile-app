import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  ArrowDown,
  CheckCircle,
  Clock,
  Coins,
  XCircle,
} from 'lucide-react-native';
import { TradeTransactionResponseItem } from '@/types/transactions.types';

interface TradeTransactionDetailProps {
  transaction: TradeTransactionResponseItem;
  colors: any;
}

const isBuyTransaction = (transaction: TradeTransactionResponseItem) =>
  String(transaction.type || '').toLowerCase().includes('buy');

const formatAmount = (value: string | number | undefined, currency: string) => {
  const amount = Number(value || 0);
  const displayAmount = Number.isFinite(amount)
    ? amount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 8,
      })
    : String(value || '0');
  return `${displayAmount} ${currency}`.trim();
};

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

export default function TradeTransactionDetail({
  transaction,
  colors,
}: TradeTransactionDetailProps) {
  const isBuy = isBuyTransaction(transaction);
  const cryptoAmount = transaction.cryptoAmount || transaction.amount || '0';
  const cryptoSymbol = transaction.cryptoCurrency || transaction.tokenSymbol || 'CRYPTO';
  const fiatSymbol = transaction.fiatCurrency || transaction.currency || 'FIAT';
  const fiatAmount = transaction.fiatAmount || transaction.amountLocal || '0';
  const source = isBuy
    ? {
        label: 'You paid',
        account: `${fiatSymbol} wallet`,
        amount: formatAmount(fiatAmount, fiatSymbol),
      }
    : {
        label: 'You sold',
        account: `${cryptoSymbol} wallet`,
        amount: formatAmount(cryptoAmount, cryptoSymbol),
      };
  const destination = isBuy
    ? {
        label: 'You received',
        account: `${cryptoSymbol} wallet`,
        amount: formatAmount(cryptoAmount, cryptoSymbol),
      }
    : {
        label: 'You received',
        account: `${fiatSymbol} wallet`,
        amount: formatAmount(fiatAmount, fiatSymbol),
      };
  const status = String(transaction.statusLabel || transaction.status || 'Pending');
  const statusColor = getStatusColor(status, colors);
  const StatusIcon =
    statusColor === colors.success
      ? CheckCircle
      : statusColor === colors.danger
        ? XCircle
        : Clock;
  const createdAt = transaction.createdAt || transaction.date;
  const dateLabel =
    createdAt && !Number.isNaN(new Date(createdAt).getTime())
      ? new Date(createdAt).toLocaleString()
      : 'Not available';

  const rows = [
    ...(transaction.rate
      ? [{ label: 'Exchange rate', value: `1 ${cryptoSymbol} = ${fiatSymbol} ${transaction.rate}` }]
      : []),
    ...(transaction.network || transaction.blockchain
      ? [{ label: 'Network', value: transaction.network || transaction.blockchain || '' }]
      : []),
    { label: 'Reference', value: transaction.reference || transaction.refId || transaction.id },
    { label: 'Date', value: dateLabel },
  ];

  return (
    <>
      <View style={[styles.heroCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.heroHeader}>
          <View style={[styles.tradeIcon, { backgroundColor: colors.primary + '15' }]}>
            <Coins size={22} color={colors.primary} />
          </View>
          <View style={styles.heroTitleBlock}>
            <Text style={[styles.heroTitle, { color: colors.text }]}>
              {isBuy ? 'Crypto purchase' : 'Crypto sale'}
            </Text>
            <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
              {isBuy ? `Buy ${cryptoSymbol}` : `Sell ${cryptoSymbol}`}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusColor + '15' }]}>
            <StatusIcon size={13} color={statusColor} />
            <Text style={[styles.statusText, { color: statusColor }]}>{status}</Text>
          </View>
        </View>

        <View style={styles.flow}>
          <View style={[styles.flowCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <Text style={[styles.flowCaption, { color: colors.textMuted }]}>{source.label}</Text>
            <Text style={[styles.flowAmount, { color: colors.text }]} numberOfLines={1}>
              {source.amount}
            </Text>
            <Text style={[styles.flowAccount, { color: colors.textSecondary }]} numberOfLines={1}>
              {source.account}
            </Text>
          </View>

          <View style={styles.flowConnector}>
            <View style={[styles.connectorLine, { backgroundColor: colors.border }]} />
            <View style={[styles.arrowBadge, { backgroundColor: colors.primary + '15' }]}>
              <ArrowDown size={17} color={colors.primary} />
            </View>
            <View style={[styles.connectorLine, { backgroundColor: colors.border }]} />
          </View>

          <View style={[styles.flowCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <Text style={[styles.flowCaption, { color: colors.textMuted }]}>{destination.label}</Text>
            <Text style={[styles.flowAmount, { color: colors.success }]} numberOfLines={1}>
              {destination.amount}
            </Text>
            <Text style={[styles.flowAccount, { color: colors.textSecondary }]} numberOfLines={1}>
              {destination.account}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.detailsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Trade details</Text>
        <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
          <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Trade type</Text>
          <Text style={[styles.detailValue, { color: colors.text }]}>{isBuy ? 'Buy' : 'Sell'}</Text>
        </View>
        <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
          <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>From</Text>
          <Text style={[styles.detailValue, { color: colors.text }]}>{source.account}</Text>
        </View>
        <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
          <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>To</Text>
          <Text style={[styles.detailValue, { color: colors.text }]}>{destination.account}</Text>
        </View>
        {rows.map((row) => (
          <View key={row.label} style={[styles.detailRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>{row.label}</Text>
            <Text style={[styles.detailValue, { color: colors.text }]} selectable>
              {row.value}
            </Text>
          </View>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 18,
  },
  tradeIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitleBlock: { flex: 1 },
  heroTitle: { fontSize: 16, fontWeight: '700' },
  heroSubtitle: { fontSize: 12, marginTop: 3 },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusText: { fontSize: 11, fontWeight: '700' },
  flow: { gap: 8 },
  flowCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  flowCaption: { fontSize: 11, fontWeight: '600' },
  flowAmount: { fontSize: 18, fontWeight: '800', marginTop: 5 },
  flowAccount: { fontSize: 12, marginTop: 3 },
  flowConnector: {
    height: 38,
    flexDirection: 'column',
    alignItems: 'center',
  },
  connectorLine: { flex: 1, width: StyleSheet.hairlineWidth },
  arrowBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  detailsCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
    marginBottom: 20,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', marginBottom: 4 },
  detailRow: {
    minHeight: 48,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  detailLabel: { fontSize: 12 },
  detailValue: { fontSize: 13, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
});
