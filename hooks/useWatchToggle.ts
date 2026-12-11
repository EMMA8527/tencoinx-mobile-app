import { useCallback } from 'react';
import * as Haptics from 'expo-haptics';
import { useMarketPrefs } from '@/contexts/MarketPrefsContext';
import { useToast } from '@/hooks/useToast';

/**
 * The tap on a watch star. The change shows at once and rolls back with a toast if it could not be saved.
 * A toast confirms the very first add only ("Added to watchlist"); a removal offers Undo.
 */
export function useWatchToggle(): (symbol: string, coinName: string) => Promise<void> {
  const { watched, isWatched, addWatch, removeWatch, restoreWatch } = useMarketPrefs();
  const toast = useToast();

  return useCallback(
    async (symbol, coinName) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (isWatched(symbol)) {
        const index = watched.indexOf(symbol.trim().toUpperCase());
        const saved = await removeWatch(symbol);
        if (!saved) {
          toast("Couldn't update your watchlist. Try again.");
          return;
        }
        toast(`Removed ${coinName} from your watchlist. Tap to undo.`, {
          onPress: () => void restoreWatch(symbol, index),
        });
        return;
      }
      const firstAdd = watched.length === 0;
      const saved = await addWatch(symbol);
      if (!saved) toast("Couldn't update your watchlist. Try again.");
      else if (firstAdd) toast('Added to watchlist');
    },
    [watched, isWatched, addWatch, removeWatch, restoreWatch, toast],
  );
}
