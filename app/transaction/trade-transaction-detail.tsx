import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { ArrowRight, FileText, Share2 } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import TradeTransactionDetail from '@/components/crypto/trade-transaction-detail';
import { useTheme } from '@/contexts/ThemeContext';
import { TradeTransactionResponseItem } from '@/types/transactions.types';
import { buildReceiptHtml, presentShareMenu } from '@/utils/share-receipt';

export default function TradeTransactionDetailScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{
    id?: string;
    refId?: string;
    reference?: string;
    type?: string;
    status?: string;
    statusLabel?: string;
    cryptoAmount?: string;
    cryptoCurrency?: string;
    fiatAmount?: string;
    fiatCurrency?: string;
    rate?: string;
    network?: string;
    createdAt?: string;
  }>();

  const transaction = useMemo<TradeTransactionResponseItem>(() => ({
    id: params.id || params.refId || '',
    refId: params.refId || params.reference || params.id || '',
    reference: params.reference || params.refId || params.id,
    type: params.type || 'buy',
    title: '',
    sub: '',
    status: (params.status || 'pending') as TradeTransactionResponseItem['status'],
    statusLabel: params.statusLabel,
    amount: params.cryptoAmount || '0',
    cryptoAmount: params.cryptoAmount || '0',
    cryptoCurrency: params.cryptoCurrency || 'CRYPTO',
    tokenSymbol: params.cryptoCurrency || 'CRYPTO',
    fiatAmount: params.fiatAmount,
    fiatCurrency: params.fiatCurrency,
    rate: params.rate,
    blockchain: params.network,
    network: params.network,
    createdAt: params.createdAt,
  }), [params]);
  const isBuy = String(transaction.type || '').toLowerCase().includes('buy');
  const cryptoSymbol = transaction.cryptoCurrency || transaction.tokenSymbol || 'CRYPTO';
  const fiatSymbol = transaction.fiatCurrency || transaction.currency || 'FIAT';
  const cryptoAmount = transaction.cryptoAmount || transaction.amount || '0';
  const fiatAmount = transaction.fiatAmount || transaction.amountLocal || '0';
  const status = transaction.statusLabel || transaction.status || 'Pending';
  const date = transaction.createdAt || transaction.date;
  const dateLabel = date && !Number.isNaN(new Date(date).getTime())
    ? new Date(date).toLocaleString()
    : 'Not available';
  const reference = transaction.reference || transaction.refId || transaction.id;

  const handleShare = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const source = isBuy
      ? `${fiatAmount} ${fiatSymbol}`
      : `${cryptoAmount} ${cryptoSymbol}`;
    const destination = isBuy
      ? `${cryptoAmount} ${cryptoSymbol}`
      : `${fiatAmount} ${fiatSymbol}`;
    const title = isBuy ? `Buy ${cryptoSymbol}` : `Sell ${cryptoSymbol}`;
    const rows = [
      { label: 'Trade type', value: isBuy ? 'Buy' : 'Sell' },
      { label: 'From', value: source },
      { label: 'To', value: destination },
      { label: 'Status', value: status },
      ...(transaction.rate
        ? [{ label: 'Exchange rate', value: `1 ${cryptoSymbol} = ${fiatSymbol} ${transaction.rate}` }]
        : []),
      ...(transaction.network || transaction.blockchain
        ? [{ label: 'Network', value: transaction.network || transaction.blockchain || '' }]
        : []),
      { label: 'Transaction ID', value: reference },
      { label: 'Date & Time', value: dateLabel },
    ];
    const message = [
      'Trade Receipt — TenCoinX',
      '',
      `Transaction ID: ${reference}`,
      `Type: ${title}`,
      `From: ${source}`,
      `To: ${destination}`,
      `Status: ${status}`,
      `Date: ${dateLabel}`,
      '',
      'This trade was securely processed on TCX.',
    ].join('\n');
    const html = buildReceiptHtml({
      title: `${title} Receipt`,
      txId: reference,
      amount: `${source} → ${destination}`,
      status,
      rows,
      brand: 'TENCOINX TRADE',
    });

    presentShareMenu({
      message,
      html,
      fileName: `trade-receipt-${reference}.pdf`,
      title: 'Share Receipt',
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: 'Trade Details',
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.text,
          headerRight: () => (
            <TouchableOpacity onPress={handleShare} style={styles.headerButton} accessibilityLabel="Share trade receipt">
              <Share2 size={20} color={colors.primary} />
            </TouchableOpacity>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <TradeTransactionDetail transaction={transaction} colors={colors} />
        <TouchableOpacity
          style={[styles.shareButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={handleShare}
          activeOpacity={0.7}
        >
          <View style={[styles.shareIcon, { backgroundColor: colors.primary + '15' }]}>
            <FileText size={18} color={colors.primary} />
          </View>
          <View style={styles.shareInfo}>
            <Text style={[styles.shareTitle, { color: colors.text }]}>Share Receipt</Text>
            <Text style={[styles.shareSubtitle, { color: colors.textSecondary }]}>
              Share trade details
            </Text>
          </View>
          <ArrowRight size={16} color={colors.textMuted} />
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  headerButton: {
    padding: 8,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderWidth: 1,
    borderRadius: 14,
    marginBottom: 12,
    gap: 12,
  },
  shareIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareInfo: {
    flex: 1,
  },
  shareTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  shareSubtitle: {
    fontSize: 12,
    marginTop: 3,
  },
});
