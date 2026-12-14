import React from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { Smartphone } from 'lucide-react-native';
import { spacing } from '@/constants/layout';
import { InfoLine } from '@/components/ui/InfoLine';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { Skeleton } from '@/components/ui/Skeleton';
import { showToast } from '@/components/ui/Toast';
import type { PushPermission } from '@/services/push';

function openPhoneSettings(): void {
  Linking.openSettings().catch(() =>
    showToast("Couldn't open your phone's settings. Open them yourself and look for TENCOINX.", { tone: 'error' }),
  );
}

const TITLE = 'Phone permission';

export interface PhonePermissionProps {
  /** Null while it is being read. */
  permission: PushPermission | null;
  /** Explain, then let the phone ask. */
  onTurnOn: () => void;
}

/** What the phone itself allows. The switches above cannot override it, so it is said in plain words. */
export function PhonePermission({ permission, onTurnOn }: PhonePermissionProps) {
  if (permission === 'unsupported') {
    return <InfoLine icon={Smartphone} text="Alerts go to the TENCOINX app on your phone, not to this browser." testID="push-permission" />;
  }
  return (
    <View style={styles.stack}>
      <ListGroup header="On this phone">
        {permission === null ? (
          <ListRow icon={Smartphone} title={TITLE} trailing={<Skeleton width={56} height={20} radius={10} />} testID="push-permission" />
        ) : permission === 'askable' ? (
          <ListRow
            icon={Smartphone}
            title={TITLE}
            subtitle="Not given yet. Tap to turn on"
            status={{ label: 'Off', tone: 'warning' }}
            onPress={onTurnOn}
            testID="push-permission"
          />
        ) : (
          <ListRow
            icon={Smartphone}
            title={TITLE}
            subtitle="Open your phone's settings"
            status={permission === 'on' ? { label: 'On', tone: 'success' } : { label: 'Off', tone: 'warning' }}
            onPress={openPhoneSettings}
            testID="push-permission"
          />
        )}
      </ListGroup>
      {permission === 'off' ? (
        <InfoLine
          tone="warning"
          text="Your phone is blocking TENCOINX notifications, so no alerts reach you here. Allow them in your phone's settings."
        />
      ) : permission === 'askable' ? (
        <InfoLine text="No alerts reach this phone until you allow them." />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ stack: { gap: spacing.sm } });
