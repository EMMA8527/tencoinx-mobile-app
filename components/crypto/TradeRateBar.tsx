import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';

interface TradeRateBarProps {
  rate: number;
  currencyCode: string;
  currencySymbol: string;
  /** Unit the rate is quoted against, e.g. "USDT". */
  baseLabel?: string;
}

export default React.memo(function TradeRateBar({
  rate,
  currencyCode,
  currencySymbol,
  baseLabel = 'USD',
}: TradeRateBarProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.rateBar, { backgroundColor: colors.success + '12' }]}>
      <View style={[styles.rateDot, { backgroundColor: colors.success }]} />
      <Text style={[styles.rateBarText, { color: colors.success }]}>
        1 {baseLabel} = {currencySymbol}
        {rate > 0
          ? rate.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })
          : '--'}{' '}
        {currencyCode}
      </Text>
      <Text style={[styles.rateBarLive, { color: colors.textSecondary }]}> LIVE</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  rateBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 20,
    alignSelf: 'flex-start',
  },
  rateDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  rateBarText: {
    fontSize: 13,
    fontWeight: '600',
  },
  rateBarLive: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
