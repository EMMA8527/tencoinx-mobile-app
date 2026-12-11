/**
 * Market maths and formatting for the Markets, Gainers, Losers, New listings and Watchlist screens.
 * Pure functions, no imports: everything here is display logic over the fields `/market/tickers` returns.
 * Prices are USD floats from CoinMarketCap; they are shown, never used to move money.
 */

/** One coin, normalised from a raw ticker. A missing figure is `null`, never 0. */
export interface MarketCoin {
  /** Upper-case ticker: the key for the watchlist and the coin screen. */
  symbol: string;
  name: string;
  logo: string | null;
  /** Market-cap rank (1 is the largest); `null` when the ticker has none. */
  rank: number | null;
  price: number;
  change1h: number | null;
  change24h: number | null;
  change7d: number | null;
  volume24h: number | null;
  marketCap: number | null;
}

/** Periods the movers screens can show. 30d and 1y have no data on the backend yet. */
export type MoverPeriod = '24h' | '7d' | '30d' | '1y';
export type AvailableMoverPeriod = Extract<MoverPeriod, '24h' | '7d'>;
export type MoverKind = 'gainers' | 'losers';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const finiteOrNull = (value: unknown): number | null => {
  const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

/** A volume or cap of 0 means "not reported": the backend maps missing numbers to 0. */
const positiveOrNull = (value: unknown): number | null => {
  const n = finiteOrNull(value);
  return n !== null && n > 0 ? n : null;
};

const textOrNull = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : null;

/** Normalises one raw ticker. Null when it has no symbol or no positive price. */
export function parseMarketCoin(raw: unknown): MarketCoin | null {
  if (!isRecord(raw)) return null;
  const symbol = (textOrNull(raw.baseCoin) ?? textOrNull(raw.symbol))?.toUpperCase();
  const price = finiteOrNull(raw.price);
  if (!symbol || price === null || price <= 0) return null;
  return {
    symbol,
    name: textOrNull(raw.name) ?? symbol,
    logo: textOrNull(raw.logo),
    rank: finiteOrNull(raw.cmc_rank ?? raw.rank),
    price,
    change1h: finiteOrNull(raw.percent_change_1h),
    change24h: finiteOrNull(raw.percent_change_24h ?? raw.change24h),
    change7d: finiteOrNull(raw.percent_change_7d),
    volume24h: positiveOrNull(raw.volume24h),
    marketCap: positiveOrNull(raw.marketCap),
  };
}

/** Normalises a `/market/tickers` list, dropping unusable entries and repeated symbols (first wins). O(n). */
export function parseMarketCoins(raw: unknown): MarketCoin[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const coins: MarketCoin[] = [];
  for (const item of raw as unknown[]) {
    const coin = parseMarketCoin(item);
    if (coin && !seen.has(coin.symbol)) {
      seen.add(coin.symbol);
      coins.push(coin);
    }
  }
  return coins;
}

/** Appends `incoming` to `current`, skipping symbols already present. Keeps the order of `current`. O(n + m). */
export function mergeMarketCoins(current: readonly MarketCoin[], incoming: readonly MarketCoin[]): MarketCoin[] {
  const seen = new Set(current.map((coin) => coin.symbol));
  const merged = [...current];
  for (const coin of incoming) {
    if (!seen.has(coin.symbol)) {
      seen.add(coin.symbol);
      merged.push(coin);
    }
  }
  return merged;
}

/** The change a period is measured by, or `null` when the ticker does not report it. */
export const changeForPeriod = (coin: MarketCoin, period: AvailableMoverPeriod): number | null =>
  period === '24h' ? coin.change24h : coin.change7d;

/**
 * Top movers for a period: gainers (change above 0, largest first) or losers (below 0, most negative first).
 * Coins with no change for the period are left out. Ties keep the market-cap order of the input. O(n log n).
 */
export function rankMovers(coins: readonly MarketCoin[], kind: MoverKind, period: AvailableMoverPeriod): MarketCoin[] {
  const scored: { coin: MarketCoin; change: number }[] = [];
  for (const coin of coins) {
    const change = changeForPeriod(coin, period);
    if (change === null) continue;
    if (kind === 'gainers' ? change > 0 : change < 0) scored.push({ coin, change });
  }
  const direction = kind === 'gainers' ? -1 : 1;
  // Array.prototype.sort is stable, so equal changes stay in market-cap order
  scored.sort((a, b) => direction * (a.change - b.change));
  return scored.map(({ coin }) => coin);
}

/** Case-insensitive match on the name or the ticker. An empty query matches everything. */
export function matchesQuery(coin: MarketCoin, query: string): boolean {
  const q = query.trim().toLowerCase();
  return q === '' || coin.symbol.toLowerCase().includes(q) || coin.name.toLowerCase().includes(q);
}

// ---- Formatting --------------------------------------------------------------------------------------------------

const group = (value: number, decimals: number): string =>
  value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

const SUBSCRIPT_DIGITS = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'] as const;

const toSubscript = (n: number): string =>
  String(n)
    .split('')
    .map((digit) => SUBSCRIPT_DIGITS[Number(digit)])
    .join('');

/**
 * A price sized for the 70 pt table column. Whole dollars from $1,000, two decimals from $1 up; four significant digits below
 * (trailing zeros trimmed, at least two decimals); under $0.001 the run of zeros becomes a subscript
 * count, so $0.00001234 is "$0.0₄1234".
 */
export function formatTablePrice(price: number): string {
  if (!Number.isFinite(price) || price <= 0) return '–';
  // From $1,000 the cents are noise and cost a column's worth of width: "$67,234", not "$67,234.00"
  if (price >= 1000) return `$${group(Math.round(price), 0)}`;
  if (price >= 1) return `$${group(price, 2)}`;
  if (price >= 0.001) {
    const trimmed = price.toPrecision(4).replace(/0+$/, '');
    const decimals = trimmed.split('.')[1] ?? '';
    return `$${decimals.length < 2 ? Number(trimmed).toFixed(2) : trimmed}`;
  }
  // toExponential(3) gives d.ddde-N: N - 1 zeros follow the point, then the mantissa digits.
  // Below 0.001 the exponent is -3 or lower (it is -3 only when rounding carried up), so zeros is at least 2.
  const [mantissa, exponent] = price.toExponential(3).split('e');
  const zeros = Math.abs(Number(exponent)) - 1;
  const digits = mantissa.replace('.', '').replace(/0+$/, '') || '0';
  return `$0.0${toSubscript(zeros)}${digits}`;
}

/** The exact price for screen readers and details, up to 10 decimals with trailing zeros trimmed. */
export function formatSpokenPrice(price: number): string {
  if (!Number.isFinite(price) || price <= 0) return 'price unavailable';
  const fixed = price >= 1 ? group(price, 2) : price.toFixed(10).replace(/0+$/, '');
  return `${fixed} dollars`;
}

const MINUS = '−';

/** "+1.41%" or "−0.02%" with a true minus: the sign is the direction cue in a table. `null` is an en dash. */
export function formatSignedPercent(change: number | null): string {
  if (change === null || !Number.isFinite(change)) return '–';
  const rounded = Math.round(Math.abs(change) * 100) / 100;
  // A move that rounds to zero is neither up nor down
  if (rounded === 0) return '0.00%';
  // From 1,000% the decimals are noise and the pill would outgrow its column
  return `${change < 0 ? MINUS : '+'}${rounded >= 1000 ? group(Math.round(rounded), 0) : group(rounded, 2)}%`;
}

/** "up 1.41 percent" / "down 0.02 percent" for screen readers. */
export function formatSpokenChange(change: number | null, window = '24 hours'): string {
  if (change === null || !Number.isFinite(change)) return `no change reported for ${window}`;
  const rounded = Math.round(Math.abs(change) * 100) / 100;
  if (rounded === 0) return `unchanged in ${window}`;
  return `${change < 0 ? 'down' : 'up'} ${rounded} percent in ${window}`;
}

const COMPACT_STEPS = [
  { limit: 1e12, suffix: 'T' },
  { limit: 1e9, suffix: 'B' },
  { limit: 1e6, suffix: 'M' },
  { limit: 1e3, suffix: 'K' },
] as const;

/**
 * "$856M", "$1.23B", "$643K": at most three significant figures and one suffix, so a volume or a market cap never
 * outgrows its column. A missing figure is an en dash, never $0.
 */
export function formatCompactUsd(value: number | null): string {
  if (value === null || !Number.isFinite(value) || value <= 0) return '–';
  // Round to three figures first, so 999,600 becomes "$1M" rather than "$1000K"
  const rounded = Number(value.toPrecision(3));
  const step = COMPACT_STEPS.find(({ limit }) => rounded >= limit);
  const scaled = step === undefined ? rounded : rounded / step.limit;
  const decimals = scaled < 10 ? 2 : scaled < 100 ? 1 : 0;
  const text = scaled.toFixed(decimals);
  const trimmed = text.includes('.') ? text.replace(/\.?0+$/, '') : text;
  return `$${trimmed}${step?.suffix ?? ''}`;
}

/** "14:02" in the device's local time, for "Showing prices from 14:02". */
export function formatClock(timestamp: number): string {
  const date = new Date(timestamp);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}
