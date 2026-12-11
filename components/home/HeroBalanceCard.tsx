import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ChartPie, ChevronRight, Eye, EyeOff } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';
import { ChangePill } from '@/components/ui/ChangePill';
import { HeroCard } from '@/components/ui/HeroCard';
import { IconButton } from '@/components/ui/IconButton';
import { PressableScale } from '@/components/ui/PressableScale';
import { Skeleton } from '@/components/ui/Skeleton';
import { Sparkline } from '@/components/ui/Sparkline';
import { Text } from '@/components/ui/Text';
import { formatUsdValue } from '@/utils/portfolio';

export interface HeroBalanceCardProps {
  /** First load with nothing cached: renders the skeleton in the same layout. */
  loading: boolean;
  /** Total in USD; `null` when the backend has no exchange rate to value it. */
  totalUsd: number | null;
  cryptoUsd: number | null;
  fiatUsd: number | null;
  /** 24h change of the portfolio and of the crypto side; `null` hides them (no data). */
  totalChange24h: number | null;
  cryptoChange24h: number | null;
  /** Series for the hero chart, oldest first. Empty draws the flat placeholder line. */
  series: readonly number[];
  hidden: boolean;
  onToggleHidden: () => void;
  onOpenPortfolio: () => void;
}

const MASK = '••••••';
const MASK_SHORT = '••••';

/** Shrinks the figure by length so it never wraps (display is `maxFontSizeMultiplier` 1.15 as well). */
const displaySize = (text: string): number => (text.length > 13 ? 22 : text.length > 11 ? 26 : 30);

export function HeroBalanceCard({
  loading,
  totalUsd,
  cryptoUsd,
  fiatUsd,
  totalChange24h,
  cryptoChange24h,
  series,
  hidden,
  onToggleHidden,
  onOpenPortfolio,
}: HeroBalanceCardProps) {
  const { colors } = useTheme();

  if (loading) return <HeroSkeleton />;

  const money = (value: number | null, mask: string): string =>
    hidden ? mask : value === null ? '—' : formatUsdValue(value);
  const figure = money(totalUsd, MASK);
  const spoken = hidden ? 'Total balance hidden' : totalUsd === null ? 'Total balance unavailable' : `Total balance ${formatUsdValue(totalUsd)}`;

  return (
    <HeroCard testID="home-hero">
      <View style={styles.top}>
        <View style={styles.chart}>
          <Sparkline data={hidden ? [] : series} variant="hero" animate style={styles.chartFill} />
        </View>

        <View style={styles.rows}>
        <View style={styles.row}>
          <View style={styles.titleRow}>
            <Text variant="headline">Total Balance</Text>
            <IconButton
              icon={hidden ? EyeOff : Eye}
              variant="plain"
              color="textSecondary"
              accessibilityLabel={hidden ? 'Show balances' : 'Hide balances'}
              onPress={onToggleHidden}
              style={styles.eye}
            />
          </View>
          <PressableScale accessibilityLabel="My Portfolio" onPress={onOpenPortfolio} style={styles.portfolioHit}>
            <View style={[styles.portfolio, { backgroundColor: colors.surfaceLight, borderColor: colors.border }]}>
              <ChartPie size={16} color={colors.text} strokeWidth={1.75} />
              <Text variant="caption">My Portfolio</Text>
              <ChevronRight size={16} color={colors.textSecondary} strokeWidth={1.75} />
            </View>
          </PressableScale>
        </View>

        <Text variant="caption" color="textSecondary" style={styles.sub}>
          USD equivalent
        </Text>
        <Text
          variant="display"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          accessibilityLabel={spoken}
          style={[styles.figure, { fontSize: displaySize(figure), lineHeight: displaySize(figure) + 6 }]}
        >
          {figure}
        </Text>
        <View style={styles.changeRow}>
          <ChangePill value={totalChange24h} variant="pill" />
          {totalChange24h !== null ? (
            <Text variant="caption" color="textSecondary">
              24h
            </Text>
          ) : null}
        </View>
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <View style={styles.split}>
        <SplitHalf
          label="Crypto"
          dot={colors.primary}
          amount={money(cryptoUsd, MASK_SHORT)}
          change={cryptoChange24h}
          hidden={hidden}
        />
        <View style={[styles.splitRule, { backgroundColor: colors.border }]} />
        <SplitHalf label="Fiat" dot={colors.textSecondary} amount={money(fiatUsd, MASK_SHORT)} change={null} hidden={hidden} />
      </View>
    </HeroCard>
  );
}

function SplitHalf({
  label,
  dot,
  amount,
  change,
  hidden,
}: {
  label: string;
  dot: string;
  amount: string;
  change: number | null;
  hidden: boolean;
}) {
  return (
    <View style={styles.half} accessible accessibilityLabel={`${label} ${hidden ? 'hidden' : amount}`}>
      <View style={styles.halfHead}>
        <View style={styles.halfLabel}>
          <View style={[styles.dot, { backgroundColor: dot }]} />
          <Text variant="bodyStrong" importantForAccessibility="no">
            {label}
          </Text>
        </View>
        <ChangePill value={change} />
      </View>
      <Text variant="figure" color="primaryLight" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
        {amount}
      </Text>
    </View>
  );
}

function HeroSkeleton() {
  const { colors } = useTheme();
  return (
    <HeroCard testID="home-hero-loading" accessibilityLabel="Loading balance" accessibilityRole="progressbar">
      <View style={styles.top}>
        <View style={[styles.row, styles.skelRow]}>
          <Skeleton width={130} height={22} />
          <Skeleton width={128} height={32} radius={radii.headerButton} />
        </View>
        <Skeleton width={96} height={14} style={styles.sub} />
        <Skeleton width={210} height={40} radius={radii.headerButton} style={styles.skelFigure} />
        <View style={styles.changeRow}>
          <Skeleton width={72} height={24} radius={radii.full} />
          <Skeleton width={28} height={14} />
        </View>
      </View>
      <View style={[styles.divider, { backgroundColor: colors.border }]} />
      <View style={styles.split}>
        <View style={styles.half}>
          <Skeleton width={96} height={22} />
          <Skeleton width={110} height={24} />
        </View>
        <View style={[styles.splitRule, { backgroundColor: colors.border }]} />
        <View style={styles.half}>
          <Skeleton width={80} height={22} />
          <Skeleton width={90} height={24} />
        </View>
      </View>
    </HeroCard>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 14 },
  chart: { position: 'absolute', right: 0, bottom: 0, width: '64%', height: 104 },
  chartFill: { flex: 1 },
  // Above the chart: positioned siblings paint over in-flow ones on web
  rows: { zIndex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: layout.touchTarget },
  skelRow: { paddingVertical: 6 },
  titleRow: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  eye: { marginLeft: 2 },
  portfolioHit: { minHeight: layout.touchTarget, justifyContent: 'center' },
  portfolio: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    paddingLeft: 10,
    paddingRight: 6,
    borderRadius: radii.headerButton,
    borderWidth: layout.hairline,
  },
  sub: { marginTop: -4 },
  figure: { marginTop: 2 },
  skelFigure: { marginTop: 8 },
  changeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6, minHeight: 26 },
  divider: { height: layout.hairline, marginHorizontal: 18 },
  split: { flexDirection: 'row', paddingHorizontal: 18, paddingVertical: 14 },
  splitRule: { width: layout.hairline, marginHorizontal: 14 },
  half: { flex: 1, gap: 6 },
  halfHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, minHeight: 22 },
  halfLabel: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: radii.full },
});
