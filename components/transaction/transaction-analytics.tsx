import React from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  BarChart3,
  ChevronRight,
  TrendingDown,
  TrendingUp,
} from 'lucide-react-native';
import { DatePeriod, PERIOD_LABELS, TransactionAnalytics } from '@/types/transactions.types';

export interface TransactionAnalyticsProps {
  showAnalytics: boolean;
  toggleAnalytics: () => void;
  analyticsHeight: Animated.Value;
  analyticsOpacity: Animated.Value;
  analytics: TransactionAnalytics;
  isTrade?: boolean;
  datePeriod: DatePeriod;
  colors: any;
  formatLocal: (amount: number) => string;
}

export default function TransactionAnalyticsCard({
  showAnalytics,
  toggleAnalytics,
  analyticsHeight,
  analyticsOpacity,
  analytics,
  isTrade = false,
  datePeriod,
  colors,
  formatLocal,
}: TransactionAnalyticsProps) {
  const animatedMaxHeight = analyticsHeight.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 240],
  });

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[
          styles.analyticsToggle,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
        onPress={toggleAnalytics}
        activeOpacity={0.7}
      >
        <View
          style={[
            styles.analyticsToggleIcon,
            { backgroundColor: colors.primary + '15' },
          ]}
        >
          <BarChart3 size={18} color={colors.primary} />
        </View>
        <View style={styles.analyticsToggleInfo}>
          <Text style={[styles.analyticsToggleTitle, { color: colors.text }]}>
            Analytics
          </Text>
          <Text
            style={[styles.analyticsToggleSub, { color: colors.textSecondary }]}
          >
            {showAnalytics
              ? 'Tap to collapse'
              : isTrade
                ? 'View buy, sell & net trade flow'
                : 'View sent, received & net flow'}
          </Text>
        </View>
        <ChevronRight
          size={18}
          color={colors.textMuted}
          style={{ transform: [{ rotate: showAnalytics ? '90deg' : '0deg' }] }}
        />
      </TouchableOpacity>

      <Animated.View
        style={[
          {
            maxHeight: animatedMaxHeight,
            opacity: analyticsOpacity,
            overflow: 'hidden' as const,
          },
        ]}
      >
        <View
          style={[
            styles.analyticsCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.periodRow}>
            <Text
              style={[styles.periodSummaryText, { color: colors.textSecondary }]}
            >
              Showing analytics for {PERIOD_LABELS[datePeriod].toLowerCase()}
            </Text>
          </View>

          <View style={styles.statsGrid}>
            <View
              style={[
                styles.statBox,
                {
                  backgroundColor: colors.success + '10',
                  borderColor: colors.success + '25',
                },
              ]}
            >
              <View style={styles.statHeader}>
                <TrendingUp size={14} color={colors.success} />
                <Text style={[styles.statLabel, { color: colors.success }]}>
                  {isTrade ? 'Sell Proceeds' : 'Received'}
                </Text>
              </View>
              <Text style={[styles.statValue, { color: colors.success }]}>
                {formatLocal(analytics.totalReceived)}
              </Text>
            </View>
            <View
              style={[
                styles.statBox,
                {
                  backgroundColor: colors.danger + '10',
                  borderColor: colors.danger + '25',
                },
              ]}
            >
              <View style={styles.statHeader}>
                <TrendingDown size={14} color={colors.danger} />
                <Text style={[styles.statLabel, { color: colors.danger }]}>
                  {isTrade ? 'Buy Spend' : 'Sent'}
                </Text>
              </View>
              <Text style={[styles.statValue, { color: colors.danger }]}>
                {formatLocal(analytics.totalSent)}
              </Text>
            </View>
          </View>

          <View style={styles.statsGrid}>
            <View
              style={[
                styles.statBox,
                {
                  backgroundColor:
                    (analytics.netFlow >= 0 ? colors.success : colors.danger) +
                    '08',
                  borderColor:
                    (analytics.netFlow >= 0 ? colors.success : colors.danger) +
                    '20',
                },
              ]}
            >
              <View style={styles.statHeader}>
                <BarChart3
                  size={14}
                  color={
                    analytics.netFlow >= 0 ? colors.success : colors.danger
                  }
                />
                <Text
                  style={[
                    styles.statLabel,
                    {
                      color:
                        analytics.netFlow >= 0 ? colors.success : colors.danger,
                    },
                  ]}
                >
                  {isTrade ? 'Net Trade Flow' : 'Net Flow'}
                </Text>
              </View>
              <Text
                style={[
                  styles.statValue,
                  {
                    color:
                      analytics.netFlow >= 0 ? colors.success : colors.danger,
                  },
                ]}
              >
                {analytics.netFlow >= 0 ? '+' : '-'}
                {formatLocal(Math.abs(analytics.netFlow))}
              </Text>
            </View>
            <View
              style={[
                styles.statBox,
                {
                  backgroundColor: colors.primary + '08',
                  borderColor: colors.primary + '20',
                },
              ]}
            >
              <View style={styles.statHeader}>
                <BarChart3 size={14} color={colors.primary} />
                <Text style={[styles.statLabel, { color: colors.primary }]}>
                  Transactions
                </Text>
              </View>
              <Text style={[styles.statValue, { color: colors.primary }]}>
                {analytics.txCount}
              </Text>
            </View>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 4,
  },
  analyticsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
    gap: 12,
  },
  analyticsToggleIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  analyticsToggleInfo: { flex: 1 },
  analyticsToggleTitle: { fontSize: 15, fontWeight: '600' as const },
  analyticsToggleSub: { fontSize: 12, marginTop: 2 },
  analyticsCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 8,
  },
  periodRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  periodSummaryText: { fontSize: 13, fontWeight: '600' as const },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  statBox: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  statLabel: { fontSize: 12, fontWeight: '600' as const },
  statValue: { fontSize: 17, fontWeight: '800' as const },
});
