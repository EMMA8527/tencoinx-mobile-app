import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeftRight } from 'lucide-react-native';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';

/**
 * Placeholder until the Convert flow exists (D-014: needed for launch). The previous screen here ran on a stubbed
 * `convertCrypto` that always reported success with made-up balances, so it was removed rather than left reachable.
 */
export default function ConvertScreen() {
  const router = useRouter();

  return (
    <Screen testID="convert-screen" contentStyle={styles.body}>
      <View style={styles.wrap}>
        <Card>
          <EmptyState
            icon={ArrowLeftRight}
            title="Convert is coming soon"
            body="Swap between your coins right here in TenCoinX. We're getting it ready."
            actionLabel="Go back"
            onAction={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
          />
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flexGrow: 1, justifyContent: 'center' },
  wrap: { paddingVertical: 24 },
});
