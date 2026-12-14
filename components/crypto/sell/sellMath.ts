/**
 * Exact decimal work for a crypto sale. Balances have up to 18 decimals and arrive as plain decimal STRINGS, so every
 * figure is a scaled BigInt. Nothing here prices a sale: the payout and the fee are the server's.
 * Each function is linear in the length of its inputs.
 */
import {
  approxUsd,
  brokenUsdLimit,
  compareDecimals,
  formatCoinAmount,
  overAvailable,
  type CoinWorth,
  type UsdLimits,
} from '../transfer/transferMath';

const PLAIN_DECIMAL = /^(\d{1,40})(?:\.(\d{0,40}))?$/;

interface Scaled {
  units: bigint;
  decimals: number;
}

function parse(value: string): Scaled | null {
  const match = PLAIN_DECIMAL.exec(value.trim());
  if (!match) return null;
  const decimals = match[2] ?? '';
  return { units: BigInt(`${match[1]}${decimals}`), decimals: decimals.length };
}

/** One spelling for one figure: no trailing zeros, no trailing dot. */
function print({ units, decimals }: Scaled): string {
  const digits = units.toString().padStart(decimals + 1, '0');
  const integer = digits.slice(0, digits.length - decimals);
  const fraction = digits.slice(digits.length - decimals).replace(/0+$/, '');
  return fraction ? `${integer}.${fraction}` : integer;
}

const scaleTo = (value: Scaled, decimals: number): bigint => value.units * 10n ** BigInt(decimals - value.decimals);

function combine(a: string, b: string, operate: (x: bigint, y: bigint) => bigint): string | null {
  const left = parse(a);
  const right = parse(b);
  if (!left || !right) return null;
  const decimals = Math.max(left.decimals, right.decimals);
  const units = operate(scaleTo(left, decimals), scaleTo(right, decimals));
  return units < 0n ? null : print({ units, decimals });
}

/** a + b, exactly. Null when either is not a plain decimal. */
export const addDecimals = (a: string, b: string): string | null => combine(a, b, (x, y) => x + y);

/** a - b, exactly. Null when either is not a plain decimal, or when b is more than a. */
export const subtractDecimals = (a: string, b: string): string | null => combine(a, b, (x, y) => x - y);

/** The decimals past `decimals` are cut, never rounded up: the result is at most the input. */
function cutDecimals(value: Scaled, decimals: number): Scaled {
  if (value.decimals <= decimals) return value;
  return { units: value.units / 10n ** BigInt(value.decimals - decimals), decimals };
}

/** A decimal of at most 15 significant digits always survives a JSON number unchanged (IEEE 754 binary64). */
const SAFE_DIGITS = 15;

/** The sale endpoint takes the amount as a JSON number, so a figure we choose for the customer is cut to what one holds. */
function cutToNumber(value: Scaled): Scaled {
  const extra = value.units.toString().length - SAFE_DIGITS;
  if (extra <= 0) return value;
  // Digits before the decimal point are never dropped: the field caps them at 15
  const dropped = Math.min(extra, value.decimals);
  return { units: value.units / 10n ** BigInt(dropped), decimals: value.decimals - dropped };
}

/** `percent` (a whole number) of what is available, rounded down to the coin's decimals. Null when it comes to nothing. */
export function percentOf(available: string, percent: number, decimals: number): string | null {
  const value = parse(available);
  if (!value) return null;
  const part = { units: value.units * BigInt(percent), decimals: value.decimals + 2 };
  const result = cutToNumber(cutDecimals(part, decimals));
  return result.units > 0n ? print(result) : null;
}

/**
 * The most that can be sold: what is available less the network fee, which the server adds on top of the amount (B26).
 * Null when the fee takes all of it.
 */
export function maxToSell(available: string, fee: string, decimals: number): string | null {
  const left = subtractDecimals(available, fee);
  return left === null ? null : percentOf(left, 100, decimals);
}

/** "1e-7" is "0.0000001". The shortest text of a number, as the server reads it back. */
function plainText(value: number): string | null {
  const match = /^(\d+)(?:\.(\d+))?(?:e([+-]\d+))?$/.exec(String(value));
  if (!match) return null;
  const decimals = (match[2]?.length ?? 0) - Number(match[3] ?? 0);
  const units = BigInt(`${match[1]}${match[2] ?? ''}`);
  return decimals >= 0 ? print({ units, decimals }) : print({ units: units * 10n ** BigInt(-decimals), decimals: 0 });
}

/**
 * The amount as the JSON number the API takes, or null when a number cannot hold it exactly. The server reads the
 * number's shortest text as an exact decimal, so an amount that passes here is sold to the last digit.
 */
export function exactNumber(amount: string): number | null {
  if (!parse(amount)) return null;
  const value = Number(amount);
  const text = plainText(value);
  return text !== null && compareDecimals(text, amount) === 0 ? value : null;
}

const usd = (value: number): string =>
  `$${value.toLocaleString('en-US', { minimumFractionDigits: value % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;

const isSet = (limit: number): boolean => Number.isFinite(limit) && limit > 0;

const SALES_CLOSED = "Selling crypto isn't open right now. Try again later.";

/**
 * The platform's limits on one sale, in words. Undefined when none is set or known. A maximum of 0 lets no sale
 * through, as on the server (B333).
 */
export function limitsText({ min, max }: UsdLimits): string | undefined {
  if (max === 0) return SALES_CLOSED;
  if (isSet(min) && isSet(max)) return `Sell ${usd(min)} to ${usd(max)} at a time`;
  if (isSet(min)) return `The smallest sale is ${usd(min)}`;
  return isSet(max) ? `Sell up to ${usd(max)} at a time` : undefined;
}

export interface SellRules {
  symbol: string;
  networkName: string;
  /** What can be sold from this network now. */
  available: string;
  /** The server's estimate, in the coin sold. Null while unknown: the server then decides. */
  fee: string | null;
  /** Null when the server has no price for the coin. */
  worth: CoinWorth | null;
  limits: UsdLimits;
  balanceHidden: boolean;
}

/** Why this amount cannot be sold, in words for the customer. Null when it can, or while nothing is typed. */
export function sellIssue(amount: string, rules: SellRules): string | null {
  if (compareDecimals(amount, '0') !== 1) return null;
  // Needs no price: the server sells nothing above 0
  if (rules.limits.max === 0) return SALES_CLOSED;
  const { symbol, available, fee } = rules;
  if (compareDecimals(amount, available) === 1) return overAvailable(rules);
  if (exactNumber(amount) === null) return 'This amount has too many digits. Use fewer decimals.';
  const total = fee === null ? null : addDecimals(amount, fee);
  if (fee !== null && total !== null && compareDecimals(total, available) === 1) {
    return `Leave about ${formatCoinAmount(fee)} ${symbol} for the network fee. Max does this for you.`;
  }
  const broken = rules.worth ? brokenUsdLimit(amount, rules.worth, rules.limits) : null;
  if (broken === null || !rules.worth) return null;
  const about = approxUsd(amount, rules.worth);
  return broken === 'below-min'
    ? `The smallest sale is ${usd(rules.limits.min)}. This is about $${about}.`
    : `The most you can sell at once is ${usd(rules.limits.max)}. This is about $${about}.`;
}
