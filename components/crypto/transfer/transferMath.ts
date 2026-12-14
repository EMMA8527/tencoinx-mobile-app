/**
 * Exact decimal work for crypto transfers. Balances have up to 18 decimals and arrive as plain decimal STRINGS, which a
 * JavaScript number cannot hold, so every figure is a scaled BigInt. No imports, so
 * `node --experimental-strip-types --test components/crypto/transfer/transferMath.test.ts` runs it as is.
 *
 * Nothing here prices a withdrawal: the fee and what arrives come from the server's estimate. Each function is linear
 * in the length of its inputs.
 */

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

const pow10 = (exponent: number): bigint => 10n ** BigInt(exponent);

/** True for a plain, non-negative decimal string ("12", "0.5"); false for "", "1e-8", "-1" and anything else. */
export function isPlainDecimal(value: string): boolean {
  return parse(value) !== null;
}

/** "1234.5000" is "1,234.5"; "0.000" is "0". The figure is never rounded. Unreadable text comes back as it was. */
export function formatCoinAmount(value: string): string {
  const match = PLAIN_DECIMAL.exec(value.trim());
  if (!match) return value;
  const integer = (match[1] ?? '').replace(/^0+(?=\d)/, '').replace(/\B(?=(?:\d{3})+$)/g, ',');
  const decimals = (match[2] ?? '').replace(/0+$/, '');
  return decimals ? `${integer}.${decimals}` : integer;
}

/** The same figure in one spelling: "5.00", "05" and "5" are all "5". One send must not look like two. */
export function normalizeAmount(value: string): string {
  return formatCoinAmount(value).replace(/,/g, '');
}

/** What the server says a coin balance is worth: its price, without a price feed of our own. */
export interface CoinWorth {
  balance: string;
  balanceInUsd: string;
}

interface UsdRatio {
  /** The amount is worth numerator / denominator dollars. */
  numerator: bigint;
  denominator: bigint;
}

/** amount x balanceInUsd / balance, kept as a fraction. Null when the server gave no value for the coin. */
function usdRatio(amount: string, worth: CoinWorth): UsdRatio | null {
  const a = parse(amount);
  const balance = parse(worth.balance);
  const usd = parse(worth.balanceInUsd);
  if (!a || !balance || !usd || balance.units === 0n || usd.units === 0n) return null;
  return {
    numerator: a.units * usd.units * pow10(balance.decimals),
    denominator: balance.units * pow10(a.decimals + usd.decimals),
  };
}

/** The dollar value for display, "1,234.56", rounded down. Null when unknown; "0.00" for less than a cent. */
export function approxUsd(amount: string, worth: CoinWorth): string | null {
  const ratio = usdRatio(amount, worth);
  if (!ratio) return null;
  const cents = ((ratio.numerator * 100n) / ratio.denominator).toString().padStart(3, '0');
  return `${cents.slice(0, -2).replace(/\B(?=(?:\d{3})+$)/g, ',')}.${cents.slice(-2)}`;
}

/** The platform's limits on one crypto send, in US dollars (`cryptoSendMin`, `cryptoSendMax` in the settings). */
export interface UsdLimits {
  min: number;
  max: number;
}

/**
 * Which limit the amount breaks, by exact cross-multiplication. Null when it is inside them, when the limits have not
 * loaded, or when the coin has no price: a guess never blocks a send. A maximum of 0 is a limit, as it is on the server
 * (B333): every amount is above it.
 */
export function brokenUsdLimit(amount: string, worth: CoinWorth, limits: UsdLimits): 'below-min' | 'above-max' | null {
  const ratio = usdRatio(amount, worth);
  if (!ratio) return null;
  const compare = (limit: number): -1 | 0 | 1 | null => {
    const scaled = Number.isFinite(limit) ? parse(String(limit)) : null;
    if (!scaled) return null;
    const left = ratio.numerator * pow10(scaled.decimals);
    const right = scaled.units * ratio.denominator;
    return left < right ? -1 : left > right ? 1 : 0;
  };
  if (compare(limits.min) === -1) return 'below-min';
  if (compare(limits.max) === 1) return 'above-max';
  return null;
}

/** -1 when a < b, 0 when equal, 1 when a > b. Null when either is not a plain decimal. */
export function compareDecimals(a: string, b: string): -1 | 0 | 1 | null {
  const left = parse(a);
  const right = parse(b);
  if (!left || !right) return null;
  const x = left.units * pow10(right.decimals);
  const y = right.units * pow10(left.decimals);
  return x < y ? -1 : x > y ? 1 : 0;
}

/** What the customer has of a coin on one network. */
export interface Holdings {
  /** Everything held there. */
  balance: string;
  /** What can be sent or sold now: the balance less what is already on its way out. */
  available: string;
}

/** What is already on its way out: the balance less what is available, exactly. Null when nothing is. */
export function outgoingAmount({ balance, available }: Holdings): string | null {
  const held = parse(balance);
  const free = parse(available);
  if (!held || !free) return null;
  const decimals = Math.max(held.decimals, free.decimals);
  const leaving = held.units * pow10(decimals - held.decimals) - free.units * pow10(decimals - free.decimals);
  if (leaving <= 0n) return null;
  const digits = leaving.toString().padStart(decimals + 1, '0');
  return formatCoinAmount(`${digits.slice(0, digits.length - decimals)}.${digits.slice(digits.length - decimals)}`);
}

/** "Available 10 USDT, 5.25 on its way out", for a row in a picker. */
export function availableText(holdings: Holdings, symbol: string, balanceHidden: boolean): string {
  if (balanceHidden) return `Available •••• ${symbol}`;
  const leaving = outgoingAmount(holdings);
  return `Available ${formatCoinAmount(holdings.available)} ${symbol}${leaving === null ? '' : `, ${leaving} on its way out`}`;
}

/**
 * Says that part of a balance is already leaving, so a smaller "available" figure never reads as missing money.
 * Null when nothing is.
 */
export function outgoingNote(
  holdings: Holdings,
  { symbol, networkName, balanceHidden }: { symbol: string; networkName: string; balanceHidden: boolean },
): string | null {
  const leaving = outgoingAmount(holdings);
  if (leaving === null) return null;
  if (compareDecimals(holdings.available, '0') === 0) return `All your ${symbol} on ${networkName} is on its way out.`;
  if (balanceHidden) return `Some of your ${symbol} on ${networkName} is on its way out, so it isn't counted here.`;
  return `${leaving} ${symbol} is on its way out, so it isn't counted here.`;
}

const usd = (value: number): string =>
  `$${value.toLocaleString('en-US', { minimumFractionDigits: value % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;

export interface AmountRules {
  symbol: string;
  networkName: string;
  /** What can be sent from the chosen network now. */
  available: string;
  /** Null when the server has no price for the coin. */
  worth: CoinWorth | null;
  limits: UsdLimits;
  /** The customer hid their balances: messages leave the figure out. */
  balanceHidden?: boolean;
}

const SENDS_CLOSED = "Sending crypto isn't open right now. Try again later.";

/** The amount is more than what can leave the network now. */
export function overAvailable(rules: { symbol: string; networkName: string; available: string; balanceHidden?: boolean }): string {
  return rules.balanceHidden
    ? `This is more than your available ${rules.symbol} on ${rules.networkName}.`
    : `You have ${formatCoinAmount(rules.available)} ${rules.symbol} available on ${rules.networkName}.`;
}

/** Why this amount cannot be sent, in words for the customer; null when it can, or when nothing is typed yet. */
export function amountIssue(amount: string, rules: AmountRules): string | null {
  const sign = compareDecimals(amount, '0');
  if (sign === null) return null;
  // "0", "0." and "0.00" are on the way to "0.5": the empty-amount message covers them on submit
  if (sign === 0) return null;
  // Needs no price: the server sends nothing above 0
  if (rules.limits.max === 0) return SENDS_CLOSED;
  if (compareDecimals(amount, rules.available) === 1) return overAvailable(rules);
  if (!rules.worth) return null;
  const broken = brokenUsdLimit(amount, rules.worth, rules.limits);
  if (broken === null) return null;
  const about = approxUsd(amount, rules.worth);
  return broken === 'below-min'
    ? `The smallest send is ${usd(rules.limits.min)}. This is about $${about}.`
    : `The most you can send at once is ${usd(rules.limits.max)}. This is about $${about}.`;
}

/** The server's estimate, as the exact strings it sends. */
export interface SendQuote {
  fee: string;
  feeToken: string;
  feeInUsd: string;
  receives: string;
}

/** Reads `GET /crypto/withdraw/estimate-fee`. Null when a figure is missing: a fee is never guessed. */
export function readSendQuote(data: unknown): SendQuote | null {
  if (typeof data !== 'object' || data === null) return null;
  if (!('feeExact' in data && 'feeToken' in data && 'feeInUsdExact' in data && 'receiveAmountExact' in data)) return null;
  const { feeExact: fee, feeToken, feeInUsdExact: feeInUsd, receiveAmountExact: receives } = data;
  if (typeof fee !== 'string' || typeof feeToken !== 'string' || typeof feeInUsd !== 'string' || typeof receives !== 'string') {
    return null;
  }
  return isPlainDecimal(fee) && isPlainDecimal(receives) ? { fee, feeToken, feeInUsd, receives } : null;
}

export type FeeIssue =
  /** Nothing would arrive: blocks the send. */
  | { kind: 'error'; message: string }
  /** The fee is paid in another coin the customer looks short of: the server decides. */
  | { kind: 'warning'; message: string };

/** `feeTokenAvailable` is what the customer can spend of the fee's coin on this network; "0" when none. */
export function feeIssue(quote: SendQuote, rules: { symbol: string; networkName: string; feeTokenAvailable: string }): FeeIssue | null {
  const fee = `${formatCoinAmount(quote.fee)} ${quote.feeToken}`;
  if (compareDecimals(quote.receives, '0') !== 1) {
    return { kind: 'error', message: `The network fee is ${fee}, so nothing would arrive. Send a larger amount.` };
  }
  if (quote.feeToken.toUpperCase() !== rules.symbol.toUpperCase() && compareDecimals(rules.feeTokenAvailable, quote.fee) === -1) {
    return {
      kind: 'warning',
      message: `The network fee is ${fee}. You don't have that much ${quote.feeToken} available on ${rules.networkName}, so this send may be refused.`,
    };
  }
  return null;
}
