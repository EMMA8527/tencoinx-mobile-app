import { useCallback, useEffect } from 'react';
import { BackHandler } from 'react-native';
import { useRouter } from 'expo-router';

/** Goes back from a route, or to the Pay tab when the route was opened directly (a deep link). */
export function useLeave(): () => void {
  const router = useRouter();
  return useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/pay');
  }, [router]);
}

/** Android's back button steps back inside a multi-step screen while `onBack` is set. */
export function useStepBack(onBack: (() => void) | null): void {
  useEffect(() => {
    if (!onBack) return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => subscription.remove();
  }, [onBack]);
}
