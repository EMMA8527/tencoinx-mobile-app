import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/** True when the browser reports no connection. Always false on native, which has no such signal without NetInfo. */
function useBrowserOffline(): boolean {
  const [offline, setOffline] = useState<boolean>(
    () => Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.onLine === false,
  );

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    const goOffline = () => setOffline(true);
    const goOnline = () => setOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  return offline;
}

/**
 * Whether the device looks offline. `fetch` rejects with a TypeError when no response arrived at all
 * (an HTTP error status resolves instead), so a TypeError from a request is the offline signal on native.
 */
export function useOffline(requestError: unknown): boolean {
  const browserOffline = useBrowserOffline();
  return browserOffline || requestError instanceof TypeError;
}
