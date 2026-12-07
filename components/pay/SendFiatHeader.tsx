import React from 'react';
import { View, Text } from 'react-native';
import { Send, Globe, TrendingUp, Zap } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { styles } from '@/components/pay/send-fiat.styles';

interface Props {
  currencyCode: string;
  currencySymbol: string;
  currencyFlag: string;
  formattedEffectiveRate: string;
}

export default function SendFiatHeader({
  currencyCode,
  currencySymbol,
  currencyFlag,
  formattedEffectiveRate,
}: Props) {
  const { colors } = useTheme();

  return (
    <>
      <View
        style={[
          styles.heroCard,
          { backgroundColor: colors.primary + '10', borderColor: colors.primary + '25' },
        ]}
      >
        <View style={[styles.heroIconCircle, { backgroundColor: colors.primary + '20' }]}>
          <Send size={22} color={colors.primary} />
        </View>
        <View style={styles.heroTextArea}>
          <Text style={[styles.heroTitle, { color: colors.text }]}>Member-to-Member Transfer</Text>
          <Text style={[styles.heroSub, { color: colors.textSecondary }]}>
            Send {currencyCode} instantly to any TENCOINX member worldwide. Zero fees, real-time FX.
          </Text>
        </View>
      </View>

      <View style={[styles.detectionBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.detectionItem}>
          <Globe size={14} color={colors.primary} />
          <Text style={[styles.detectionLabel, { color: colors.textSecondary }]}>Your Currency</Text>
          <Text style={[styles.detectionValue, { color: colors.text }]}>
            {currencyFlag} {currencyCode}
          </Text>
        </View>
        <View style={[styles.detectionDivider, { backgroundColor: colors.border }]} />
        <View style={styles.detectionItem}>
          <TrendingUp size={14} color={colors.info} />
          <Text style={[styles.detectionLabel, { color: colors.textSecondary }]}>Rate</Text>
          <Text style={[styles.detectionValue, { color: colors.text }]}>
            {currencyCode === 'USD' ? '1.00 USD' : `${currencySymbol}${formattedEffectiveRate}`}
          </Text>
        </View>
        <View style={[styles.detectionDivider, { backgroundColor: colors.border }]} />
        <View style={styles.detectionItem}>
          <Zap size={14} color={colors.success} />
          <Text style={[styles.detectionLabel, { color: colors.textSecondary }]}>Speed</Text>
          <Text style={[styles.detectionValue, { color: colors.success }]}>Instant</Text>
        </View>
      </View>
    </>
  );
}
