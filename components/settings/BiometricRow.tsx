import React from 'react';
import { Linking } from 'react-native';
import { Fingerprint } from 'lucide-react-native';
import { ListRow } from '@/components/ui/ListRow';
import { showToast } from '@/components/ui/Toast';
import { useBiometricSetting } from './useBiometricSetting';

function openPhoneSettings(): void {
  Linking.openSettings().catch(() => showToast("Couldn't open your phone's settings.", { tone: 'error' }));
}

/**
 * The biometric sign-in switch. A phone that cannot use it gets a row that says why, never a switch that does nothing.
 */
export function BiometricRow() {
  const { availability, enabled, busy, change } = useBiometricSetting();

  if (availability.state === 'unsupported') {
    return (
      <ListRow
        icon={Fingerprint}
        title="Biometric sign-in"
        subtitle="Use your fingerprint or face"
        disabled
        disabledReason="This phone can't use it."
        testID="settings-biometric"
      />
    );
  }

  if (availability.state === 'notEnrolled') {
    return (
      <ListRow
        icon={Fingerprint}
        title={`${availability.label} sign-in`}
        subtitle="Skip typing your password"
        disabled
        disabledReason={`Set up ${availability.label} in your phone's settings first.`}
        onPressDisabled={openPhoneSettings}
        testID="settings-biometric"
      />
    );
  }

  if (availability.state === 'checking') {
    return (
      <ListRow
        icon={Fingerprint}
        title="Biometric sign-in"
        subtitle="Skip typing your password"
        disabled
        disabledReason="Checking what your phone supports."
        testID="settings-biometric"
      />
    );
  }

  const title = `${availability.label} sign-in`;
  if (busy) {
    return (
      <ListRow
        icon={Fingerprint}
        title={title}
        subtitle="Skip typing your password"
        switch={{ value: enabled, onValueChange: () => undefined }}
        disabled
        disabledReason="Waiting for your phone."
        testID="settings-biometric"
      />
    );
  }

  return (
    <ListRow
      icon={Fingerprint}
      title={title}
      subtitle="Skip typing your password"
      switch={{ value: enabled, onValueChange: (next) => void change(next) }}
      testID="settings-biometric"
    />
  );
}
