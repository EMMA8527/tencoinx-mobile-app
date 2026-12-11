/**
 * Display maths for the home screen, derived only from fields the API already returns.
 * Display only: money movement never reads these numbers.
 */

export interface TickerChanges {
  price: number;
  /** Percent changes; `null` when the ticker did not report that window. */
  change1h: number | null;
  change24h: number | null;
  change7d: number | null;
}

export interface Holding {
  /** Current value of the holding in USD. */
  valueUsd: number;
  /** 24h percent change of the coin; `null` when no ticker matches. */
  change24h: number | null;
}

const finiteOrNull = (value: unknown): number | null => {
  const n = typeof value === 'string' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

/** Normalises a raw ticker's numeric fields. Null when the price is missing or not positive. */
export function readTickerChanges(raw: {
  price?: unknown;
  change24h?: unknown;
  percent_change_24h?: unknown;
  percent_change_1h?: unknown;
  percent_change_7d?: unknown;
}): TickerChanges | null {
  const price = finiteOrNull(raw.price);
  if (price === null || price <= 0) return null;
  return {
    price,
    change1h: finiteOrNull(raw.percent_change_1h),
    change24h: finiteOrNull(raw.change24h ?? raw.percent_change_24h),
    change7d: finiteOrNull(raw.percent_change_7d),
  };
}

/**
 * 24h percent change of the whole portfolio, from the crypto holdings only.
 * Fiat is treated as flat in USD because the API reports no fiat history, and flows during the
 * window are ignored. Returns null when no holding has a known change.
 * O(n) in the number of holdings.
 */
export function portfolioChange24h(holdings: readonly Holding[], totalUsd: number): number | null {
  let delta = 0;
  let known = false;
  for (const { valueUsd, change24h } of holdings) {
    if (change24h === null || change24h <= -100 || !Number.isFinite(valueUsd)) continue;
    known = true;
    delta += valueUsd - valueUsd / (1 + change24h / 100);
  }
  const before = totalUsd - delta;
  if (!known || !Number.isFinite(before) || before <= 0) return null;
  return (delta / before) * 100;
}

/** 24h change of the crypto holdings alone, value-weighted. Null when no holding has a known change. */
export function holdingsChange24h(holdings: readonly Holding[]): number | null {
  let now = 0;
  let before = 0;
  let known = false;
  for (const { valueUsd, change24h } of holdings) {
    if (change24h === null || change24h <= -100 || !Number.isFinite(valueUsd)) continue;
    known = true;
    now += valueUsd;
    before += valueUsd / (1 + change24h / 100);
  }
  if (!known || before <= 0) return null;
  return ((now - before) / before) * 100;
}

const usFormat = (value: number, min: number, max: number): string =>
  value.toLocaleString('en-US', { minimumFractionDigits: min, maximumFractionDigits: max });

/** "$20,955.09" */
export function formatUsdValue(value: number): string {
  return `$${usFormat(value, 2, 2)}`;
}

/** Coin price: two decimals from $1 up, more for sub-dollar coins so the price is not rounded to zero. */
export function formatCoinPrice(price: number): string {
  return `$${price >= 1 ? usFormat(price, 2, 2) : usFormat(price, 2, 6)}`;
}

/** Amount of a coin held: at least two decimals, at most eight. */
export function formatHolding(balance: string | number): string {
  const n = Number(balance);
  return Number.isFinite(n) ? usFormat(n, 2, 8) : '0.00';
}

/**
 * A fiat balance from its decimal string, grouped and fixed to two decimals ("71000.5" gives "₦71,000.50").
 * Works on the string, not a float: the digits the API sent are the digits shown, and a third decimal rounds half up.
 * Returns null when the string is not a plain decimal number.
 */
export function formatFiatAmount(amount: string, symbol: string): string | null {
  const match = /^(-?)(\d+)(?:\.(\d*))?$/.exec(amount.trim());
  if (!match) return null;
  const [, sign, whole, fraction = ''] = match;
  // Cents as an integer: whole digits, then the first two decimals, rounded half up on the third
  let cents = BigInt(whole + fraction.padEnd(2, '0').slice(0, 2));
  if (fraction.length > 2 && fraction.charCodeAt(2) >= 53) cents += BigInt(1);
  const digits = cents.toString().padStart(3, '0');
  const grouped = digits.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const isZero = cents === BigInt(0);
  return `${sign && !isZero ? '-' : ''}${symbol}${grouped}.${digits.slice(-2)}`;
}
