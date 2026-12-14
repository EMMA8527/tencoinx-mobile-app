import React from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, ListChecks, ShieldCheck, Smartphone, type LucideIcon } from 'lucide-react-native';
import { layout, spacing } from '@/constants/layout';
import { InfoLine } from '@/components/ui/InfoLine';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { Card } from '@/components/ui/Card';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { showToast } from '@/components/ui/Toast';
import { NOTIFICATION_SWITCHES, useNotificationSwitches } from '@/components/notifications/useNotificationSwitches';

const SWITCH_ICONS: Record<(typeof NOTIFICATION_SWITCHES)[number]['key'], LucideIcon> = {
  pushNotificationEnable: Bell,
  transactionNotificationEnable: ListChecks,
};

export default function NotificationPreferencesScreen() {
  const router = useRouter();
  const switches = useNotificationSwitches();

  // Linking.openSettings has no web equivalent: say so instead of doing nothing
  const openPhoneSettings = () => {
    Linking.openSettings().catch(() => showToast("Couldn't open your phone's settings. Open them yourself and look for TENCOINX.", { tone: 'error' }));
  };

  return (
    <Screen header={<ScreenBar title="Notification settings" onBack={() => router.back()} />}>
      <View style={styles.stack}>
        {switches.values === null ? (
          <Card testID="notification-switches-loading" accessible accessibilityLabel="Loading" accessibilityState={{ busy: true }}>
            {NOTIFICATION_SWITCHES.map((entry) => (
              <View key={entry.key} style={styles.skeletonRow}>
                <Skeleton width={32} height={32} radius={16} />
                <View style={styles.skeletonCopy}>
                  <Skeleton width="50%" height={13} radius={4} />
                  <Skeleton width="80%" height={11} radius={4} />
                </View>
                <Skeleton width={44} height={26} radius={13} />
              </View>
            ))}
          </Card>
        ) : (
          <ListGroup header="What we send you" footer="Each change is saved as soon as you make it.">
            {NOTIFICATION_SWITCHES.map((entry) => (
              <SwitchRow
                key={entry.key}
                testID={`switch-${entry.key}`}
                icon={SWITCH_ICONS[entry.key]}
                title={entry.title}
                description={entry.description}
                value={switches.values?.[entry.key] ?? false}
                busy={switches.busy.has(entry.key)}
                onValueChange={(next) => switches.change(entry.key, next)}
                containerStyle={styles.switchRow}
              />
            ))}
          </ListGroup>
        )}

        <ListGroup
          header="Can't be turned off"
          footer="Verification codes and identity verification results are always sent. They can't be turned off."
        >
          <ListRow
            icon={ShieldCheck}
            title="Security messages"
            subtitle="Codes and verification results"
            status={{ label: 'Always on', tone: 'neutral' }}
          />
        </ListGroup>

        <View style={styles.phone}>
          <ListGroup header="On this phone">
            <ListRow
              icon={Smartphone}
              title="Allow notifications"
              subtitle="Open your phone's settings"
              onPress={openPhoneSettings}
              accessibilityLabel="Allow notifications. Opens your phone's settings"
            />
          </ListGroup>
          <InfoLine text="If alerts don't reach you, check that TENCOINX is allowed to send notifications in your phone's settings." />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.xl },
  phone: { gap: spacing.sm },
  // The card has no side padding of its own: rows bring it, as ListRow does
  switchRow: { paddingHorizontal: layout.cardPadding },
  skeletonRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: layout.listRowHeight, paddingHorizontal: layout.cardPadding },
  skeletonCopy: { flex: 1, gap: 6 },
});
