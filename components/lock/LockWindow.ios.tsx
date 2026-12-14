import React from 'react';
import { FullWindowOverlay } from 'react-native-screens';

/**
 * The lock's own layer (iOS). A `Modal` cannot be used: iOS refuses to present a second one while a sheet is open. This
 * one is added to the phone's window itself, above everything presented, and takes VoiceOver with it. For the same
 * reason nothing inside the lock may be a `Modal`.
 */
export function LockWindow({ children }: { children: React.ReactNode }) {
  return <FullWindowOverlay>{children}</FullWindowOverlay>;
}
