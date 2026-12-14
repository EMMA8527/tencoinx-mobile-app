import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Keyboard, Platform, StyleSheet, View } from 'react-native';
import { Clock } from 'lucide-react-native';
import { LoginSteps } from '@/components/auth/login/LoginSteps';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { useAuth } from '@/contexts/AuthContext';
import { useAppLock } from '@/hooks/useAppLock';
import { LockWindow } from './LockWindow';
import { useLockBiometric } from './useLockBiometric';

export interface LockHostProps {
  /** The customer asked for the password reset: log out, then open it. */
  onForgotPassword: () => void;
  /** The customer confirmed "Use another account". */
  onForgetAccount: () => Promise<void>;
}

/** Shows the lock over everything while the app is locked (services/appLock.ts decides when). Mounted once, in app/_layout.tsx. */
export function LockHost(props: LockHostProps) {
  const lock = useAppLock();
  if (lock.status !== 'locked') return null;
  return (
    <LockWindow>
      <LockScreen {...props} sessionEnded={lock.sessionEnded} inFront={lock.inFront} />
    </LockWindow>
  );
}

function LockScreen({
  sessionEnded,
  inFront,
  onForgotPassword,
  onForgetAccount,
}: LockHostProps & { sessionEnded: boolean; inFront: boolean }) {
  const { user } = useAuth();
  const biometric = useLockBiometric({ sessionEnded, inFront });
  const focusTarget = useRef<View>(null);

  useEffect(() => {
    // The keyboard is a window of its own, above this one
    Keyboard.dismiss();
    // On web the window traps focus by itself, and gives it back when the app opens
    if (Platform.OS !== 'web' && focusTarget.current) {
      AccessibilityInfo.sendAccessibilityEvent(focusTarget.current, 'focus');
    }
  }, []);

  return (
    <View style={styles.fill} testID="app-lock">
      <View
        ref={focusTarget}
        accessible
        accessibilityLabel={
          sessionEnded ? 'TENCOINX is locked. Your session ended.' : 'TENCOINX is locked after 5 minutes without use.'
        }
        style={styles.name}
      />
      <LoginSteps
        notice={
          sessionEnded ? (
            <NoticeCard icon={Clock} title="Your session ended" body="Log in again to carry on where you stopped." />
          ) : null
        }
        locked={{ email: user?.email ?? '', biometric, onForgetAccount, onForgotPassword }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  // Read out when the lock appears; the same words are on screen below it
  name: { position: 'absolute', top: 0, left: 0, right: 0, height: 1 },
});
