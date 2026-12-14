import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Compass } from 'lucide-react-native';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';

/** Shown for a route that does not exist: an old link, a typo, or a screen that has moved. */
export default function NotFoundScreen() {
  const router = useRouter();

  return (
    <Screen scroll={false}>
      <View style={styles.center}>
        <EmptyState
          icon={Compass}
          title="This page isn't available"
          body="The link may be old, or the page may have moved."
          actionLabel="Go to Home"
          onAction={() => router.replace('/')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center' },
});
