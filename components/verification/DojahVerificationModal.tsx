import React from 'react';
import { Modal } from 'react-native';
import { DojahVerificationWidget, type DojahVerificationWidgetProps } from './DojahVerificationWidget';

export interface DojahVerificationModalProps extends DojahVerificationWidgetProps {
  visible: boolean;
  onClose: () => void;
}

export const DojahVerificationModal: React.FC<DojahVerificationModalProps> = ({ visible, onClose, ...widgetProps }) => (
  <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
    <DojahVerificationWidget {...widgetProps} onClose={onClose} showHeader />
  </Modal>
);

