import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Laptop, LogOut, Smartphone } from 'lucide-react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { InfoLine } from '@/components/ui/InfoLine';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { StatusChip } from '@/components/ui/StatusChip';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/hooks/useToast';
import { spacing } from '@/constants/layout';
import { deviceSubtitle, isPhone, type DeviceView } from './profileModel';
import type { ProfileActions } from './useProfileActions';

interface DevicesSheetProps {
  visible: boolean;
  onClose: () => void;
  devices: readonly DeviceView[];
  actions: ProfileActions;
}

type Target = DeviceView | 'all';

/** The list, then a confirmation in a second sheet. iOS shows one at a time, so each opens once the other has closed. */
export function DevicesSheet({ visible, onClose, devices, actions }: DevicesSheetProps) {
  const toast = useToast();
  const [target, setTarget] = useState<Target | null>(null);
  const [confirming, setConfirming] = useState(false);
  // Kept after the confirmation closes, so its text does not change while it slides away
  const chosen = useRef<Target>('all');
  if (target) chosen.current = target;
  const asked = chosen.current;

  const backToList = () => {
    setConfirming(false);
    setTarget(null);
  };

  const confirm = async () => {
    if (asked === 'all') {
      await actions.logOutEverywhere();
      toast('You were logged out on every device', { tone: 'success' });
      return;
    }
    await actions.logOutDevice(asked.deviceId);
    setConfirming(false);
    setTarget(null);
    onClose();
    toast(`${asked.name} was logged out`, { tone: 'success' });
  };

  return (
    <>
      <BottomSheet
        visible={visible && target === null}
        onClose={onClose}
        onClosed={() => {
          if (target) setConfirming(true);
        }}
        title="Devices"
        contentStyle={styles.content}
        testID="devices-sheet"
        footer={
          devices.length > 0 ? (
            <Button label="Log out everywhere" variant="secondary" onPress={() => setTarget('all')} testID="devices-all" />
          ) : undefined
        }
      >
        <Text color="textSecondary">Every phone and browser that has logged in to your account.</Text>
        {devices.length === 0 ? (
          <InfoLine text="No devices are recorded yet. They appear here the next time you log in." />
        ) : (
          <ListGroup>
            {devices.map((device) => (
              <ListRow
                key={device.id}
                icon={isPhone(device) ? Smartphone : Laptop}
                title={device.name}
                subtitle={deviceSubtitle(device)}
                trailing={
                  device.mark === 'this' ? (
                    <StatusChip label="This device" tone="success" />
                  ) : (
                    <View style={styles.trailing}>
                      {device.mark === 'latest' ? (
                        // The chip aligns itself to the top of a row; its own box keeps it centred
                        <View>
                          <StatusChip label="Latest login" tone="neutral" />
                        </View>
                      ) : null}
                      <Button
                        label="Log out"
                        variant="text"
                        accessibilityLabel={`Log out ${device.name}`}
                        onPress={() => setTarget(device)}
                      />
                    </View>
                  )
                }
              />
            ))}
          </ListGroup>
        )}
        {devices.length > 1 ? (
          <InfoLine text="Don't recognise one? Log it out, then change your password." />
        ) : null}
      </BottomSheet>

      <ConfirmSheet
        visible={visible && confirming}
        onClose={backToList}
        title={asked === 'all' ? 'Log out everywhere?' : `Log out ${asked.name}?`}
        body={
          asked === 'all'
            ? 'Every phone and browser is logged out, including this one. You can log in again straight away.'
            : "Whoever uses it has to log in again. If it's the device you're holding, you're logged out here too."
        }
        confirmLabel={asked === 'all' ? 'Log out everywhere' : 'Log out device'}
        destructive
        onConfirm={confirm}
        testID="device-confirm"
      >
        {asked === 'all' ? <InfoLine icon={LogOut} text="Use this if you lost a phone or don't recognise a login." /> : null}
      </ConfirmSheet>
    </>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md },
  trailing: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
