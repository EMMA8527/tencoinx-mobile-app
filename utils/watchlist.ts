/**
 * The watchlist and the recently viewed list, as pure functions over a small state value.
 * Both live on the device for now (a backend sync can come later); the context in
 * `contexts/MarketPrefsContext.tsx` persists this state. Coins are keyed by upper-case ticker.
 */

/** The most coins "Recently viewed" keeps. */
export const RECENT_VIEWS_LIMIT = 20;
/** A device-side ceiling so a corrupt or runaway store cannot grow without bound. */
export const WATCHLIST_LIMIT = 200;

export interface RecentView {
  symbol: string;
  /** Epoch milliseconds of the last view. */
  viewedAt: number;
}

export interface MarketPrefs {
  /** Watched tickers in the user's order. */
  watched: readonly string[];
  /** Newest first, no repeats, at most `RECENT_VIEWS_LIMIT`. */
  recent: readonly RecentView[];
}

export const EMPTY_MARKET_PREFS: MarketPrefs = { watched: [], recent: [] };

export const normaliseSymbol = (symbol: string): string => symbol.trim().toUpperCase();

/** Adds a coin at the end of the list. Unchanged (same array) when it is already there or the list is full. O(n). */
export function addWatched(watched: readonly string[], symbol: string): readonly string[] {
  const key = normaliseSymbol(symbol);
  if (key === '' || watched.includes(key) || watched.length >= WATCHLIST_LIMIT) return watched;
  return [...watched, key];
}

/** Puts a coin back at `index` (clamped to the list), for Undo. Unchanged when it is already there. O(n). */
export function insertWatched(watched: readonly string[], symbol: string, index: number): readonly string[] {
  const key = normaliseSymbol(symbol);
  if (key === '' || watched.includes(key) || watched.length >= WATCHLIST_LIMIT) return watched;
  const at = Math.min(Math.max(index, 0), watched.length);
  return [...watched.slice(0, at), key, ...watched.slice(at)];
}

/** Removes a coin. Unchanged (same array) when it is not there. O(n). */
export function removeWatched(watched: readonly string[], symbol: string): readonly string[] {
  const key = normaliseSymbol(symbol);
  return watched.includes(key) ? watched.filter((item) => item !== key) : watched;
}

/** Puts the coin at `fromIndex` at `toIndex`, shifting the others. Out-of-range moves leave the list unchanged. O(n). */
export function moveWatched(watched: readonly string[], fromIndex: number, toIndex: number): readonly string[] {
  const last = watched.length - 1;
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex > last || toIndex > last) return watched;
  const next = [...watched];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

/** Records a view: the coin moves to the front, with no repeats, and the list is capped. O(n). */
export function recordView(recent: readonly RecentView[], symbol: string, now: number): readonly RecentView[] {
  const key = normaliseSymbol(symbol);
  if (key === '') return recent;
  return [{ symbol: key, viewedAt: now }, ...recent.filter((view) => view.symbol !== key)].slice(0, RECENT_VIEWS_LIMIT);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Reads what was stored. Anything malformed is dropped rather than trusted: a bad entry cannot crash the screen,
 * and a wholly unreadable value gives an empty state.
 */
export function parseMarketPrefs(raw: string | null): MarketPrefs {
  if (raw === null) return EMPTY_MARKET_PREFS;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return EMPTY_MARKET_PREFS;
  }
  if (!isRecord(parsed)) return EMPTY_MARKET_PREFS;

  const watched = Array.isArray(parsed.watched)
    ? (parsed.watched as unknown[]).reduce<readonly string[]>(
        (list, item) => (typeof item === 'string' ? addWatched(list, item) : list),
        [],
      )
    : [];

  const recent = Array.isArray(parsed.recent)
    ? (parsed.recent as unknown[])
        .flatMap((item): RecentView[] =>
          isRecord(item) &&
          typeof item.symbol === 'string' &&
          typeof item.viewedAt === 'number' &&
          Number.isFinite(item.viewedAt)
            ? [{ symbol: normaliseSymbol(item.symbol), viewedAt: item.viewedAt }]
            : [],
        )
        .filter((view) => view.symbol !== '')
        .sort((a, b) => b.viewedAt - a.viewedAt)
        .filter((view, index, all) => all.findIndex((other) => other.symbol === view.symbol) === index)
        .slice(0, RECENT_VIEWS_LIMIT)
    : [];

  return { watched, recent };
}

export const serialiseMarketPrefs = (prefs: MarketPrefs): string => JSON.stringify(prefs);
