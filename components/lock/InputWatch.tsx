import React from 'react';
import { StyleSheet, View } from 'react-native';
import { appLock } from '@/services/lockDevice';

/**
 * Tells the lock about the customer's own input. React Native sends these events through every parent, those of a
 * `Modal` included, and the capture phase runs before anything inside can stop them.
 * `onChangeCapture` is typing: the phone's keyboard is outside the app, so its keys are no touches here. React Native
 * does not send it for text the app sets itself. `onClickCapture` is TalkBack's double tap; VoiceOver's arrives as a
 * touch. The last two are missing from React Native's types, hence the spread.
 */
const CUSTOMER_INPUT: Record<string, () => void> = {
  onTouchStartCapture: appLock.input,
  onChangeCapture: appLock.input,
  onClickCapture: appLock.input,
};

export function InputWatch({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.fill} {...CUSTOMER_INPUT}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
