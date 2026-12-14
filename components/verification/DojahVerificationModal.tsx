import React from 'react';
import { ModalWindow } from '@/components/ui/ModalWindow';
import { useLockHold } from '@/components/lock/useLockHold';
import { DojahVerificationWidget, type DojahVerificationWidgetProps } from './DojahVerificationWidget';

export interface DojahVerificationModalProps extends DojahVerificationWidgetProps {
  visible: boolean;
  onClose: () => void;
}

export const DojahVerificationModal: React.FC<DojahVerificationModalProps> = ({ visible, onClose, ...widgetProps }) => {
  // The check runs in a web page with the camera, where the app may not see the customer's touches
  useLockHold(visible);
  return (
    <ModalWindow visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <DojahVerificationWidget {...widgetProps} onClose={onClose} showHeader />
    </ModalWindow>
  );
};

