import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Clock, KeyRound, Mail, Smartphone, type LucideIcon } from 'lucide-react-native';
import { layout, spacing } from '@/constants/layout';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FormScreen } from '@/components/ui/FormScreen';
import { IconWell } from '@/components/ui/IconWell';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { Text } from '@/components/ui/Text';

interface Fact {
  icon: LucideIcon;
  title: string;
  body: string;
}

/**
 * What the server does on a first log-in from a new device. The 12 hours are NEW_DEVICE_WITHDRAW_LOCK_HOURS in the
 * backend's pay.constants.ts; its refusal message states the time left.
 */
const FACTS: readonly Fact[] = [
  {
    icon: Mail,
    title: 'You log in with a code',
    body: 'Your email and password, then the 6-digit code we email you. Your PIN works on this phone after that.',
  },
  {
    icon: Clock,
    title: 'Withdrawals wait 12 hours',
    body: 'This starts at your first log-in on the new phone and protects your money if someone else has your password. The first phone you ever used has no wait.',
  },
  {
    icon: Smartphone,
    title: 'Your old phone stays logged in',
    body: 'Logging in here does not log it out. Log out on the old phone before you sell it or give it away.',
  },
  {
    icon: KeyRound,
    title: 'Lost your old phone?',
    body: 'Reset your password. That logs you out on every device at once.',
  },
];

/** What changes on a new phone. Information only: the log-in itself happens on the log-in screen. */
export default function DeviceSwitchScreen() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace(isAuthenticated ? '/(tabs)' : '/auth/login');
  };

  return (
    <FormScreen
      testID="device-switch"
      header={<ScreenBar title="Using a new phone" onBack={close} />}
      footer={
        <>
          <Button label="Got it" onPress={close} testID="device-switch-done" />
          {/* The reset screens are for people who are logged out; inside the app the password is changed in Settings */}
          {isAuthenticated ? null : (
            <Button
              label="Reset password"
              variant="text"
              onPress={() => router.push('/auth/forgot-password')}
              style={styles.center}
            />
          )}
        </>
      }
    >
      <Text color="textSecondary">What happens the first time you log in on another phone.</Text>
      <View style={styles.list}>
        {FACTS.map((fact) => (
          <Card key={fact.title} accessible accessibilityLabel={`${fact.title}. ${fact.body}`} style={styles.card}>
            <IconWell icon={fact.icon} tone="gold" size="lg" />
            <View style={styles.copy}>
              <Text variant="headline">{fact.title}</Text>
              <Text color="textSecondary">{fact.body}</Text>
            </View>
          </Card>
        ))}
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  list: { gap: layout.stackGap, paddingTop: spacing.sm },
  card: { flexDirection: 'row', gap: spacing.md, padding: layout.cardPadding },
  copy: { flex: 1, gap: spacing.xs },
  center: { alignSelf: 'center' },
});
