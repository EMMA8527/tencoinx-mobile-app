import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeftRight } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { layout, spacing } from '@/constants/layout';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { InfoLine } from '@/components/ui/InfoLine';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';

/**
 * Convert has no flow on the server yet (DESIGN.md 12: the Home tile ships disabled until one exists). The earlier screen
 * ran on a stub that reported success with made-up balances, so this one says plainly that it is not available and
 * points to the two things that do work. Buy is the one gold action, pinned at the bottom.
 */
export default function ConvertScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { getRestriction } = useFeatureAccess();
  const restriction = getRestriction('tradingEnabled');
  const blocked = restriction !== null;

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));

  return (
    <View testID="convert-screen" style={[styles.root, { backgroundColor: colors.background }]}>
      <Screen scroll={false} header={<ScreenBar title="Convert" onBack={goBack} />} contentStyle={styles.body} bottomInset={0}>
        <Card>
          <EmptyState
            icon={ArrowLeftRight}
            title="Convert isn't available yet"
            body="You can't swap one coin for another in TenCoinX yet. For now, you can buy crypto with your naira balance, or sell crypto for naira."
          />
        </Card>
      </Screen>
      <View style={[styles.actions, { paddingBottom: insets.bottom + spacing.lg }]}>
        {blocked ? <InfoLine tone="warning" text={restriction.message} /> : null}
        <Button label="Buy crypto" onPress={() => router.push('/crypto/buy' as never)} disabled={blocked} testID="convert-buy" />
        <Button label="Sell crypto" variant="secondary" onPress={() => router.push('/crypto/sell' as never)} disabled={blocked} testID="convert-sell" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { flex: 1, justifyContent: 'center' },
  actions: { paddingHorizontal: layout.screenPadding, paddingTop: spacing.md, gap: spacing.sm },
});
