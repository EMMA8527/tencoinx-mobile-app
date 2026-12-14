import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { AuthScreen } from './AuthScreen';
import { maskEmail, SWITCH_ACCOUNT_TITLE, switchAccountBody } from './authText';

export interface SwitchAccountStepProps {
  email: string;
  onConfirm: () => Promise<void>;
  onBack: () => void;
}

/** The log-in screen's "Use another account?" sheet as a step, for the lock, where no sheet can open. */
export function SwitchAccountStep({ email, onConfirm, onBack }: SwitchAccountStepProps) {
  const [busy, setBusy] = useState(false);
  const confirm = () => {
    if (busy) return;
    setBusy(true);
    void onConfirm().finally(() => setBusy(false));
  };
  return (
    <AuthScreen title={SWITCH_ACCOUNT_TITLE} body={switchAccountBody(maskEmail(email))} onBack={onBack} busy={busy} testID="login-switch">
      <Button label="Use another account" onPress={confirm} loading={busy} testID="login-switch-confirm" />
      <Button label="Cancel" variant="secondary" onPress={onBack} disabled={busy} testID="login-switch-cancel" />
    </AuthScreen>
  );
}
