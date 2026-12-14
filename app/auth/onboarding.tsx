import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeftRight, Landmark, ShieldCheck, type LucideIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brand, Wave } from '@/components/auth/signup/SignupBrand';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IconWell } from '@/components/ui/IconWell';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { layout, spacing } from '@/constants/layout';

interface Point {
  icon: LucideIcon;
  title: string;
  body: string;
}

/** Only what the app does today. No figures, no countries, no promises. */
const POINTS: readonly Point[] = [
  {
    icon: ArrowLeftRight,
    title: 'Buy and sell crypto',
    body: 'Trade with your local currency, and send or receive coins.',
  },
  {
    icon: Landmark,
    title: 'Hold and move money',
    body: 'Add money, withdraw it, or send it to another member.',
  },
  {
    icon: ShieldCheck,
    title: 'Approve with your PIN',
    body: 'Payments, withdrawals and trades need your 4-digit PIN.',
  },
];

/** The first screen of a new install: what the app does, then create an account or log in. */
export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <Screen header={<Wave corner="top" />} bottomInset={spacing.lg} contentStyle={styles.body} testID="onboarding">
        <Brand size="lg" />
        <View style={styles.head}>
          <Text variant="display" align="center" accessibilityRole="header">
            {'Your crypto and cash,\nin one app'}
          </Text>
          <Text color="textSecondary" align="center">
            Create an account, or log in if you have one.
          </Text>
        </View>
        <Card style={styles.points}>
          {POINTS.map((point) => (
            <View key={point.title} accessible style={styles.point}>
              <IconWell icon={point.icon} tone="gold" size="lg" />
              <View style={styles.copy}>
                <Text variant="headline">{point.title}</Text>
                <Text color="textSecondary">{point.body}</Text>
              </View>
            </View>
          ))}
        </Card>
      </Screen>
      <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <Button label="Create account" onPress={() => router.replace('/auth/signup')} testID="onboarding-signup" />
        <Button label="Log in" variant="secondary" onPress={() => router.replace('/auth/login')} testID="onboarding-login" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { flexGrow: 1, justifyContent: 'center', gap: spacing.xxl, paddingTop: spacing.xxl },
  head: { gap: spacing.sm, paddingHorizontal: spacing.sm },
  points: { gap: spacing.lg, padding: spacing.lg },
  point: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  copy: { flex: 1, gap: spacing.xs },
  actions: { paddingHorizontal: layout.screenPadding, paddingTop: spacing.md, gap: spacing.sm },
});
