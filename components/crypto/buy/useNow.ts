import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** The time, once a second while `ticking`. Also read again when the app comes back, because timers stop in the background. */
export function useNow(ticking: boolean): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!ticking) return undefined;
    const read = () => setNow(Date.now());
    read();
    const timer = setInterval(read, 1000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') read();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [ticking]);

  return now;
}
