import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { layout, radii } from '@/constants/layout';
import { ChangePill } from '@/components/ui/ChangePill';
import { HeroCard } from '@/components/ui/HeroCard';
import { IconButton } from '@/components/ui/IconButton';
import { InfoLine } from '@/components/ui/InfoLine';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { formatUsdValue } from '@/utils/portfolio';

export interface AssetsHeroProps {
  /** First load with nothing cached: the skeleton in the same layout. */
  loading: boolean;
  /** The server's total in USD; `null` when the server could not value it (no exchange rate). */
  totalUsd: number | null;
  /** 24h change of the portfolio from the crypto side; `null` hides it. */
  change24h: number | null;
  /** Held coins the server has no price for. They are not in the total, and the card says so. */
  unpricedCount: number;
  hidden: boolean;
  onToggleHidden: () => void;
}

const MASK = '••••••';

/** Shrinks the figure by length so it never wraps (display is capped at 1.15 text scaling as well). */
const displaySize = (text: string): number => (text.length > 13 ? 20 : text.length > 11 ? 24 : 26);

function unpricedNote(count: number): string {
  return count === 1
    ? "1 coin has no price yet, so it isn't in this total."
    : `${count} coins have no price yet, so they aren't in this total.`;
}

/** The one hero of the Assets tab: the server's total in USD with its 24h move. Fiat and crypto follow, apart. */
export function AssetsHero({ loading, totalUsd, change24h, unpricedCount, hidden, onToggleHidden }: AssetsHeroProps) {
  if (loading) return <AssetsHeroSkeleton />;

  const figure = hidden ? MASK : totalUsd === null ? '–' : formatUsdValue(totalUsd);
  const spoken = hidden
    ? 'Total value hidden'
    : totalUsd === null
      ? 'Total value unavailable'
      : `Total value ${formatUsdValue(totalUsd)}`;

  return (
    <HeroCard testID="assets-hero">
      <View style={styles.body}>
        <View style={styles.top}>
          <Text variant="headline">Total value</Text>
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
        <Text variant="caption" color="textSecondary">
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
          <ChangePill value={hidden ? null : change24h} variant="pill" />
          {!hidden && change24h !== null ? (
            <Text variant="caption" color="textSecondary">
              24h
            </Text>
          ) : null}
        </View>
        {totalUsd === null && !hidden ? (
          <InfoLine text="The total can't be worked out right now. Your wallets are below." />
        ) : null}
        {unpricedCount > 0 ? <InfoLine tone="warning" text={unpricedNote(unpricedCount)} /> : null}
      </View>
    </HeroCard>
  );
}

function AssetsHeroSkeleton() {
  return (
    <HeroCard testID="assets-hero-loading" accessibilityLabel="Loading your total value" accessibilityRole="progressbar">
      <View style={styles.body}>
        <View style={styles.top}>
          <Skeleton width={96} height={18} />
        </View>
        <Skeleton width={88} height={12} />
        <Skeleton width={170} height={32} radius={radii.headerButton} style={styles.figure} />
        <View style={styles.changeRow}>
          <Skeleton width={72} height={22} radius={radii.full} />
          <Skeleton width={26} height={12} />
        </View>
      </View>
    </HeroCard>
  );
}

const styles = StyleSheet.create({
  body: { padding: layout.heroPadding, gap: 4 },
  top: { flexDirection: 'row', alignItems: 'center', minHeight: 36, gap: 4 },
  eye: { marginVertical: -8 },
  figure: { marginTop: 2 },
  changeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 24 },
});
