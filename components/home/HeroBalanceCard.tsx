import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ChartPie, ChevronRight, Eye, EyeOff } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';
import { ChangePill } from '@/components/ui/ChangePill';
import { unpricedNote } from '@/components/assets/holdings';
import { HeroCard } from '@/components/ui/HeroCard';
import { IconButton } from '@/components/ui/IconButton';
import { InfoLine } from '@/components/ui/InfoLine';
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
  /** The fiat wallet in its own currency, already formatted ("₦46,440.00"); `null` when there is no fiat wallet. */
  fiatDisplay: string | null;
  /** The fiat wallet's dollar value, shown as "≈ $46.44" under it; `null` hides the line. */
  fiatUsd: number | null;
  /** Held coins with no price. They are not in the total, and the card says so. */
  unpricedCount: number;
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
const displaySize = (text: string): number => (text.length > 13 ? 20 : text.length > 11 ? 24 : 26);

/**
 * The one hero per screen: the USD total with its 24h move and chart, then the crypto and fiat split.
 * Fiat is shown in its own currency with its dollar value beneath.
 */
export function HeroBalanceCard({
  loading,
  totalUsd,
  cryptoUsd,
  fiatDisplay,
  fiatUsd,
  unpricedCount,
  totalChange24h,
  cryptoChange24h,
  series,
  hidden,
  onToggleHidden,
  onOpenPortfolio,
}: HeroBalanceCardProps) {
  const { colors } = useTheme();

  if (loading) return <HeroSkeleton />;

  const usd = (value: number | null, mask: string): string =>
    hidden ? mask : value === null ? '–' : formatUsdValue(value);
  const leftOut = unpricedNote(unpricedCount);
  const figure = usd(totalUsd, MASK);
  const spoken = hidden
    ? 'Total balance hidden'
    : totalUsd === null
      ? 'Total balance unavailable'
      : `Total balance ${formatUsdValue(totalUsd)}`;
  const fiatAmount = hidden ? MASK_SHORT : (fiatDisplay ?? '–');
  const fiatEstimate = fiatUsd === null ? null : hidden ? MASK_SHORT : formatUsdValue(fiatUsd);

  return (
    <HeroCard testID="home-hero">
      <View style={styles.body}>
        <View style={styles.top}>
          <View style={styles.titleRow}>
            <Text variant="headline">Total balance</Text>
            <IconButton
              icon={hidden ? EyeOff : Eye}
              variant="plain"
              color="textSecondary"
              accessibilityLabel={hidden ? 'Show balances' : 'Hide balances'}
              onPress={onToggleHidden}
              // Drawn inline, hit at 44: the vertical overlap with the row is margin, not hit area
              style={styles.eye}
            />
          </View>
          <PressableScale accessibilityLabel="My portfolio" onPress={onOpenPortfolio} style={styles.portfolioHit}>
            <View style={[styles.portfolio, { backgroundColor: colors.surfaceLight, borderColor: colors.border }]}>
              <ChartPie size={16} color={colors.text} strokeWidth={1.75} />
              <Text variant="caption">My portfolio</Text>
              <ChevronRight size={16} color={colors.textSecondary} strokeWidth={1.75} />
            </View>
          </PressableScale>
        </View>

        <Text variant="caption" color="textSecondary">
          USD equivalent
        </Text>

        <View style={styles.figureRow}>
          <View style={styles.figureCol}>
            <Text
              variant="display"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              accessibilityLabel={spoken}
              style={{ fontSize: displaySize(figure), lineHeight: displaySize(figure) + 6 }}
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
          <Sparkline data={hidden ? [] : series} variant="hero" animate style={styles.chart} />
        </View>
        {leftOut && totalUsd !== null ? (
          <View style={styles.leftOut}>
            <InfoLine tone="warning" text={leftOut} testID="home-unpriced" />
          </View>
        ) : null}
      </View>

      <View style={[styles.split, { borderTopColor: colors.border }]}>
        <SplitHalf
          label="Crypto"
          dot={colors.primary}
          amount={usd(cryptoUsd, MASK_SHORT)}
          spoken={`Crypto ${hidden ? 'hidden' : usd(cryptoUsd, MASK_SHORT)}`}
        >
          <ChangePill value={cryptoChange24h} />
        </SplitHalf>
        <View style={[styles.rule, { backgroundColor: colors.border }]} />
        <SplitHalf
          label="Fiat"
          dot={colors.success}
          amount={fiatAmount}
          spoken={
            hidden
              ? 'Fiat hidden'
              : `Fiat ${fiatDisplay ?? 'unavailable'}${fiatEstimate ? `, about ${fiatEstimate}` : ''}`
          }
        >
          {fiatEstimate ? (
            <Text variant="caption" color="textSecondary" tabular numberOfLines={1}>
              {`≈ ${fiatEstimate}`}
            </Text>
          ) : null}
        </SplitHalf>
      </View>
    </HeroCard>
  );
}

function SplitHalf({
  label,
  dot,
  amount,
  spoken,
  children,
}: {
  label: string;
  dot: string;
  amount: string;
  spoken: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.half} accessible accessibilityLabel={spoken}>
      <View style={styles.halfLabel}>
        <View style={[styles.dot, { backgroundColor: dot }]} />
        <Text variant="bodyStrong" importantForAccessibility="no">
          {label}
        </Text>
      </View>
      <Text variant="figure" color="primaryLight" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
        {amount}
      </Text>
      <View style={styles.sub}>{children}</View>
    </View>
  );
}

function HeroSkeleton() {
  const { colors } = useTheme();
  return (
    <HeroCard testID="home-hero-loading" accessibilityLabel="Loading balance" accessibilityRole="progressbar">
      <View style={styles.body}>
        <View style={[styles.top, styles.skelTop]}>
          <Skeleton width={120} height={18} />
          <Skeleton width={112} height={32} radius={radii.headerButton} />
        </View>
        <Skeleton width={88} height={12} />
        <View style={styles.figureRow}>
          <View style={styles.figureCol}>
            <Skeleton width={170} height={32} radius={radii.headerButton} />
            <View style={styles.changeRow}>
              <Skeleton width={72} height={22} radius={radii.full} />
              <Skeleton width={26} height={12} />
            </View>
          </View>
        </View>
      </View>
      <View style={[styles.split, { borderTopColor: colors.border }]}>
        <View style={styles.half}>
          <Skeleton width={80} height={18} />
          <Skeleton width={110} height={20} />
          <Skeleton width={56} height={12} />
        </View>
        <View style={[styles.rule, { backgroundColor: colors.border }]} />
        <View style={styles.half}>
          <Skeleton width={64} height={18} />
          <Skeleton width={100} height={20} />
          <Skeleton width={72} height={12} />
        </View>
      </View>
    </HeroCard>
  );
}

const styles = StyleSheet.create({
  body: { padding: layout.heroPadding },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 36, gap: 8 },
  skelTop: { paddingBottom: 4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', flexShrink: 1, gap: 4 },
  eye: { marginVertical: -8 },
  portfolioHit: { minHeight: layout.touchTarget, justifyContent: 'center', marginVertical: -4 },
  portfolio: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 32,
    paddingLeft: 10,
    paddingRight: 6,
    borderRadius: radii.headerButton,
    borderWidth: layout.hairline,
  },
  figureRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8, marginTop: 4 },
  figureCol: { flexShrink: 1, minWidth: 0 },
  changeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, minHeight: 24 },
  // 150 x 64, running across the right of the card beside the figure
  chart: { width: 150, height: 64 },
  leftOut: { marginTop: 8 },
  split: { flexDirection: 'row', borderTopWidth: layout.hairline },
  half: { flex: 1, minWidth: 0, paddingHorizontal: layout.heroPadding, paddingVertical: layout.cardPadding, gap: 2 },
  rule: { width: layout.hairline, marginVertical: layout.cardPadding },
  halfLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sub: { minHeight: 16, flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: radii.full },
});
