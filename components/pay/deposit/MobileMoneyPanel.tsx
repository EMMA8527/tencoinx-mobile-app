import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Smartphone } from 'lucide-react-native';
import { layout } from '@/constants/layout';
import { DetailRows } from '@/components/ui/DetailRows';
import { NoticeCard } from '@/components/ui/NoticeCard';
import type { MobileMoneyNumber } from './depositAccount';

/**
 * The server returns the customer's OWN mobile money number here, and has no call that collects from it. Money sent to
 * this number stays with the customer and never reaches the wallet, so the screen says so and offers no copy button.
 */
export function MobileMoneyPanel({ number }: { number: MobileMoneyNumber | null }) {
  return (
    <View style={styles.stack}>
      <NoticeCard
        icon={Smartphone}
        title="Mobile money deposits aren't in the app yet"
        body={
          number
            ? "The number below is your own. Money sent to it won't reach your TENCOINX wallet."
            : "You can't add money from a mobile money wallet here for now."
        }
      />
      {number ? (
        <DetailRows
          rows={[
            { label: 'Network', value: number.network },
            { label: 'Your linked number', value: number.phone },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ stack: { gap: layout.stackGap } });
