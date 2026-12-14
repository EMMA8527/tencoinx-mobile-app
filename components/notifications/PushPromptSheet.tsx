import React, { useRef } from 'react';
import { BellRing } from 'lucide-react-native';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { InfoLine } from '@/components/ui/InfoLine';

export interface PushPromptSheetProps {
  visible: boolean;
  onClose: () => void;
  /** They said yes, and the sheet has left the screen: the phone can now show its own question. */
  onAccepted: () => void;
}

/** Says what notifications are for before the phone asks, because the phone asks only once. */
export function PushPromptSheet({ visible, onClose, onAccepted }: PushPromptSheetProps) {
  const accepted = useRef(false);
  return (
    <ConfirmSheet
      visible={visible}
      onClose={onClose}
      onClosed={() => {
        if (!accepted.current) return;
        accepted.current = false;
        onAccepted();
      }}
      title="Know when your money moves"
      body="Turn on notifications to hear about deposits, withdrawals, transfers and trades. Your phone will ask you to allow them."
      confirmLabel="Turn on notifications"
      cancelLabel="Not now"
      onConfirm={() => {
        accepted.current = true;
        onClose();
      }}
      testID="push-prompt"
    >
      <InfoLine icon={BellRing} text="Alerts can include amounts. You can turn them off in Settings at any time." />
    </ConfirmSheet>
  );
}
