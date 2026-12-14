import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, ListChecks, ShieldCheck, type LucideIcon } from 'lucide-react-native';
import { layout, spacing } from '@/constants/layout';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { Card } from '@/components/ui/Card';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { PhonePermission } from '@/components/notifications/PhonePermission';
import { PushPromptSheet } from '@/components/notifications/PushPromptSheet';
import {
  NOTIFICATION_SWITCHES,
  useNotificationSwitches,
  type NotificationSwitchKey,
} from '@/components/notifications/useNotificationSwitches';
import { usePushPermission } from '@/components/notifications/usePushPermission';
import { STORAGE_KEYS } from '@/types/general';
import secureStorage from '@/utils/secureStorage';

const SWITCH_ICONS: Record<NotificationSwitchKey, LucideIcon> = {
  pushNotificationEnable: Bell,
  transactionNotificationEnable: ListChecks,
};

export default function NotificationPreferencesScreen() {
  const router = useRouter();
  const switches = useNotificationSwitches();

  const { permission, ask } = usePushPermission();
  const [promptOpen, setPromptOpen] = useState(false);

  const explain = () => {
    setPromptOpen(true);
    // Having read it here, they are not asked again after a payment
    void secureStorage.setItem(STORAGE_KEYS.PUSH_PROMPT_SEEN, '1');
  };

  const changeSwitch = (key: NotificationSwitchKey, next: boolean) => {
    switches.change(key, next);
    if (key === 'pushNotificationEnable' && next && permission === 'askable') explain();
  };

  const turnOn = async () => {
    const answer = await ask();
    if (answer === 'on' && switches.values?.pushNotificationEnable === false) switches.change('pushNotificationEnable', true);
  };

  return (
    <>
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
                  onValueChange={(next) => changeSwitch(entry.key, next)}
                  containerStyle={styles.switchRow}
                />
              ))}
            </ListGroup>
          )}

          <PhonePermission permission={permission} onTurnOn={explain} />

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

        </View>
      </Screen>
      <PushPromptSheet visible={promptOpen} onClose={() => setPromptOpen(false)} onAccepted={() => void turnOn()} />
    </>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.xl },
  // The card has no side padding of its own: rows bring it, as ListRow does
  switchRow: { paddingHorizontal: layout.cardPadding },
  skeletonRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: layout.listRowHeight, paddingHorizontal: layout.cardPadding },
  skeletonCopy: { flex: 1, gap: 6 },
});
