import React from "react";
import { Modal, StyleSheet } from "react-native";
import DojahVerificationWidget, { DojahVerificationWidgetProps } from "./DojahVerificationWidget";

export interface DojahVerificationModalProps extends DojahVerificationWidgetProps {
  visible: boolean;
  onClose: () => void;
}

export const DojahVerificationModal: React.FC<DojahVerificationModalProps> = ({
  visible,
  onClose,
  ...widgetProps
}) => {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <DojahVerificationWidget
        {...widgetProps}
        onClose={onClose}
        showHeader={true}
      />
    </Modal>
  );
};

export default DojahVerificationModal;
