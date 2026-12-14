import React from 'react';
import { StyleSheet, View } from 'react-native';
import { layout, radii, spacing } from '@/constants/layout';
import { Card } from '@/components/ui/Card';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import { PaymentCardSkeleton } from '@/components/ui/PaymentCard';
import { Skeleton } from '@/components/ui/Skeleton';

const CARD_MAX_WIDTH = 360;
const TILES = [0, 1, 2, 3] as const;

/** The Cards tab in its own layout: a card, four tiles, the balance block and the manage rows. */
export function CardsSkeleton() {
  return (
    <View style={styles.stack} accessible accessibilityLabel="Loading your cards" accessibilityState={{ busy: true }}>
      <View style={styles.card}>
        <PaymentCardSkeleton />
      </View>
      <View style={styles.tiles}>
        {TILES.map((tile) => (
          <Skeleton key={tile} height={layout.tileHeight} radius={radii.tile} style={styles.tile} />
        ))}
      </View>
      <Card style={styles.balance}>
        <Skeleton width={40} height={40} radius={radii.full} />
        <View style={styles.balanceCopy}>
          <Skeleton width={110} height={11} radius={4} />
          <Skeleton width={140} height={22} radius={6} />
        </View>
      </Card>
      <ListSkeleton variant="list" rows={4} />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.stackGap },
  card: { width: '100%', maxWidth: CARD_MAX_WIDTH },
  tiles: { flexDirection: 'row', gap: layout.rowGap },
  tile: { flex: 1, width: undefined },
  balance: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: layout.cardPadding },
  balanceCopy: { gap: 6 },
});
