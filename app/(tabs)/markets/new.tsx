import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import { layout } from '@/constants/layout';
import { CoinTable } from '@/components/ui/CoinTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SegmentedControl, type Segment } from '@/components/ui/SegmentedControl';
import type { MoverPeriod } from '@/utils/market';

const BOTTOM_INSET = layout.payButtonRaise + 24;

const PERIODS: readonly Segment<MoverPeriod>[] = [
  { value: '24h', label: '24h', accessibilityLabel: '24 hours' },
  { value: '7d', label: '7d', accessibilityLabel: '7 days' },
  { value: '30d', label: '30d', accessibilityLabel: '30 days' },
  { value: '1y', label: '1y', accessibilityLabel: '1 year' },
];

/**
 * New listings. The backend records no listing date for a coin, so there is nothing to list yet: the screen, its period
 * control and its empty state are built and the route is kept. Backend follow-up: a listing timestamp per coin and a
 * query for coins listed since a date. With that, pass rows here with `trailing: { kind: 'listed', ... }`
 * (the table already renders "2h ago" and the NEW badge) and drop the empty state's fixed copy.
 */
export default function NewListingsScreen() {
  const router = useRouter();
  const [period, setPeriod] = useState<MoverPeriod>('24h');

  return (
    <Screen
      testID="new-listings-screen"
      bottomInset={BOTTOM_INSET}
      header={<ScreenBar title="New listings" subtitle="Recently listed coins" onBack={() => router.back()} />}
    >
      <View style={styles.stack}>
        <SegmentedControl
          testID="period"
          kind="radiogroup"
          accessibilityLabel="Period"
          segments={PERIODS}
          value={period}
          onChange={setPeriod}
        />
        <CoinTable
          testID="new-listings-table"
          trailing="listed"
          accessibilityLabel="New listings"
          rows={[]}
          empty={
            <EmptyState
              icon={Sparkles}
              title="No new listings yet"
              body="New coins show up here as soon as they are listed."
            />
          }
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.stackGap },
});
