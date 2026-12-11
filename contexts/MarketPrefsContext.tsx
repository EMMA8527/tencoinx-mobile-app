import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import createContextHook from '@nkzw/create-context-hook';
import { useAuth } from '@/contexts/AuthContext';
import secureStorage from '@/utils/secureStorage';
import {
  EMPTY_MARKET_PREFS,
  addWatched,
  insertWatched,
  moveWatched,
  normaliseSymbol,
  parseMarketPrefs,
  recordView,
  removeWatched,
  serialiseMarketPrefs,
  type MarketPrefs,
  type RecentView,
} from '@/utils/watchlist';

/**
 * The watchlist and recently viewed coins, kept on the device for now (the CTO can move them to the backend later).
 * They are stored per user, so a second account on the same phone never sees the first one's list. The key holds no
 * secret: tickers and timestamps only.
 */
const storageKey = (userId: string): string => `tcx_market_prefs_v1:${userId}`;

export const [MarketPrefsProvider, useMarketPrefs] = createContextHook(() => {
  const { user, isAuthenticated } = useAuth();
  const userId = isAuthenticated && user?.id ? user.id : null;

  const [prefs, setPrefs] = useState<MarketPrefs>(EMPTY_MARKET_PREFS);
  const [hydrated, setHydrated] = useState(false);
  // The latest committed value, so back-to-back changes build on each other rather than on a stale render
  const prefsRef = useRef<MarketPrefs>(EMPTY_MARKET_PREFS);
  const userIdRef = useRef<string | null>(userId);

  /** Deletes a user's stored lists. A failure is logged, not thrown: the lists would stay on the device until the next logout. */
  const wipe = useCallback((id: string) => {
    secureStorage.removeItem(storageKey(id)).catch(() => {
      console.warn('Could not remove the saved watchlist from this device');
    });
  }, []);

  useEffect(() => {
    // Logging out (or switching account) removes the previous user's watchlist and recents from the device. The
    // in-memory copy is reset just below. This hooks into the auth state; the auth code itself is untouched.
    const previous = userIdRef.current;
    userIdRef.current = userId;
    if (previous !== null && previous !== userId) wipe(previous);

    let active = true;
    prefsRef.current = EMPTY_MARKET_PREFS;
    setPrefs(EMPTY_MARKET_PREFS);
    setHydrated(false);
    if (userId === null) return undefined;
    secureStorage
      .getItem(storageKey(userId))
      .then((raw) => {
        if (!active) return;
        const loaded = parseMarketPrefs(raw);
        prefsRef.current = loaded;
        setPrefs(loaded);
        setHydrated(true);
      })
      .catch(() => {
        // An unreadable store is an empty one; the next change rewrites it
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, [userId, wipe]);

  /** Applies `next` at once (optimistic) and writes it. On a failed write the change is rolled back and `false` returned. */
  const commit = useCallback(
    async (next: MarketPrefs): Promise<boolean> => {
      if (userId === null || !hydrated) return false;
      const previous = prefsRef.current;
      if (next === previous) return true;
      prefsRef.current = next;
      setPrefs(next);
      try {
        await secureStorage.setItem(storageKey(userId), serialiseMarketPrefs(next));
        // The user logged out while this write was in flight: it must not leave their lists behind
        if (userIdRef.current !== userId) wipe(userId);
        return true;
      } catch {
        if (prefsRef.current === next) {
          prefsRef.current = previous;
          setPrefs(previous);
        }
        return false;
      }
    },
    [userId, hydrated, wipe],
  );

  const addWatch = useCallback(
    (symbol: string) => commit({ ...prefsRef.current, watched: addWatched(prefsRef.current.watched, symbol) }),
    [commit],
  );
  const removeWatch = useCallback(
    (symbol: string) => commit({ ...prefsRef.current, watched: removeWatched(prefsRef.current.watched, symbol) }),
    [commit],
  );
  /** Undo for a removal: puts the coin back where it was. */
  const restoreWatch = useCallback(
    (symbol: string, index: number) =>
      commit({ ...prefsRef.current, watched: insertWatched(prefsRef.current.watched, symbol, index) }),
    [commit],
  );
  const moveWatch = useCallback(
    (fromIndex: number, toIndex: number) =>
      commit({ ...prefsRef.current, watched: moveWatched(prefsRef.current.watched, fromIndex, toIndex) }),
    [commit],
  );

  /** Records a coin screen opening. Fire and forget: a failed write only loses one recent view. */
  const recordCoinView = useCallback(
    (symbol: string) => {
      void commit({ ...prefsRef.current, recent: recordView(prefsRef.current.recent, symbol, Date.now()) });
    },
    [commit],
  );
  const clearRecent = useCallback(() => commit({ ...prefsRef.current, recent: [] }), [commit]);
  /** Undo for "Clear recent views". */
  const restoreRecent = useCallback(
    (recent: readonly RecentView[]) => commit({ ...prefsRef.current, recent }),
    [commit],
  );

  const watchedSet = useMemo(() => new Set(prefs.watched), [prefs.watched]);
  const isWatched = useCallback((symbol: string) => watchedSet.has(normaliseSymbol(symbol)), [watchedSet]);

  return {
    watched: prefs.watched,
    recent: prefs.recent,
    /** False until the stored lists have been read; changes made before then are refused. */
    hydrated,
    isWatched,
    addWatch,
    removeWatch,
    restoreWatch,
    moveWatch,
    recordCoinView,
    clearRecent,
    restoreRecent,
  };
});
