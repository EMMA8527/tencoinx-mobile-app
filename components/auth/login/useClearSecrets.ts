import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';

/**
 * Runs `clear` when the app goes to the background and when the screen is left, so a password, PIN or code never waits
 * in memory behind another app. iOS `inactive` does not count: the password-autofill and Face ID prompts cause it.
 */
export function useClearSecrets(clear: () => void): void {
  const clearRef = useRef(clear);
  useEffect(() => {
    clearRef.current = clear;
  });

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') clearRef.current();
    });
    return () => subscription.remove();
  }, []);

  useFocusEffect(useCallback(() => () => clearRef.current(), []));
}
