import React from 'react';
import { StyleSheet, View } from 'react-native';
import { layout, radii } from '@/constants/layout';
import { Avatar } from '@/components/ui/Avatar';
import { ChangePill } from '@/components/ui/ChangePill';
import { HeroCard } from '@/components/ui/HeroCard';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { WatchStar } from '@/components/ui/WatchStar';
import { formatSpokenChange, formatSpokenPrice } from '@/utils/market';
import { formatDetailPrice } from './coinData';

export interface CoinHeroProps {
  name: string;
  symbol: string;
  logoUri: string;
  /** Market-cap rank; `null` hides it. */
  rank: number | null;
  /** USD price; `null` when the coin has no price yet: the card says so instead of showing $0.00. */
  price: number | null;
  change24h: number | null;
  watched: boolean;
  onToggleWatch: () => void;
}

/** The one hero of the coin screen: who it is, what it costs now and how it moved in 24 hours. */
export function CoinHero({ name, symbol, logoUri, rank, price, change24h, watched, onToggleWatch }: CoinHeroProps) {
  const spoken =
    price === null
      ? `${name} has no price yet`
      : `${name} price ${formatSpokenPrice(price)}, ${formatSpokenChange(change24h)}`;

  return (
    <HeroCard testID="coin-hero">
      <View style={styles.body}>
        <View style={styles.top}>
          <Avatar name={name} imageUri={logoUri} size="md" decorative />
          <View style={styles.names}>
            <Text variant="headline" numberOfLines={1}>
              {name}
            </Text>
            <Text variant="caption" color="textSecondary" numberOfLines={1}>
              {rank === null ? symbol : `${symbol} · Rank #${rank}`}
            </Text>
          </View>
          {/* Drawn inline, hit at 44: the overlap with the row is margin, not hit area */}
          <View style={styles.star}>
            <WatchStar watched={watched} coinName={name} onToggle={onToggleWatch} size={22} testID="coin-watch" />
          </View>
        </View>

        <View accessible accessibilityLabel={spoken} style={styles.price}>
          {price === null ? (
            <>
              <Text variant="title" color="textSecondary" importantForAccessibility="no">
                No price yet
              </Text>
              <Text variant="caption" color="textSecondary" importantForAccessibility="no">
                We don&apos;t have a market price for this coin yet.
              </Text>
            </>
          ) : (
            <>
              <Text
                variant="display"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                importantForAccessibility="no"
              >
                {formatDetailPrice(price)}
              </Text>
              <View style={styles.changeRow}>
                <ChangePill value={change24h} variant="pill" />
                {change24h !== null ? (
                  <Text variant="caption" color="textSecondary" importantForAccessibility="no">
                    24h
                  </Text>
                ) : (
                  <Text variant="caption" color="textSecondary" importantForAccessibility="no">
                    24h change not reported
                  </Text>
                )}
              </View>
            </>
          )}
        </View>
      </View>
    </HeroCard>
  );
}

export function CoinHeroSkeleton() {
  return (
    <HeroCard testID="coin-hero-loading" accessibilityLabel="Loading coin" accessibilityRole="progressbar">
      <View style={styles.body}>
        <View style={styles.top}>
          <Skeleton width={40} height={40} radius={radii.full} />
          <View style={styles.names}>
            <Skeleton width={110} height={16} />
            <Skeleton width={64} height={12} />
          </View>
        </View>
        <View style={styles.price}>
          <Skeleton width={190} height={32} radius={radii.headerButton} />
          <Skeleton width={96} height={22} radius={radii.full} />
        </View>
      </View>
    </HeroCard>
  );
}

const styles = StyleSheet.create({
  body: { padding: layout.heroPadding, gap: 12 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  names: { flex: 1, minWidth: 0, gap: 2 },
  star: { marginVertical: -8, marginRight: -10 },
  price: { gap: 6 },
  changeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 24 },
});
