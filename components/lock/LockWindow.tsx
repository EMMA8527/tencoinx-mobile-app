import React from 'react';
import { Modal } from 'react-native';

/**
 * The lock's own window (Android and web). Windows stack in the order they open, so this one is above every sheet that
 * was open before it, and `ModalWindow` opens none after it. Android's back button reaches the top window only, where it
 * does nothing.
 */
export function LockWindow({ children }: { children: React.ReactNode }) {
  return (
    <Modal visible animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={() => undefined}>
      {children}
    </Modal>
  );
}
