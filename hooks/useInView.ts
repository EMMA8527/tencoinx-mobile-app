import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useIsLocked } from '@/hooks/useAppLock';

/** True while this screen is the one in view and the app is in the foreground and unlocked. */
export function useInView(): boolean {
  const locked = useIsLocked();
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(() => AppState.currentState !== 'background');

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => setActive(state !== 'background'));
    return () => subscription.remove();
  }, []);

  return focused && active && !locked;
}
