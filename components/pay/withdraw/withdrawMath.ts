/**
 * Withdrawal amounts, in integer minor units (kobo, pesewas) held as BigInt. No floats: the figures shown here are the
 * ones `POST /pay/withdraw` charges, because the server has no quote endpoint. Every function is O(digits).
 * No imports, so `node --experimental-strip-types --test components/pay/withdraw/withdrawMath.test.ts` runs it as is.
 */

const ZERO = BigInt(0);
const ONE = BigInt(1);
const HUNDRED = BigInt(100);

export interface WithdrawQuote {
  /** What arrives in the payout account, two decimals: "5000.00". Also what is sent to the server. */
  amount: string;
  /** Charged on top of the amount. */
  fee: string;
  /** What leaves the wallet: amount + fee. */
  total: string;
}

/** "1500.5" as 150050. Null for anything that is not a plain amount with at most two decimals. */
export function toMinor(amount: string): bigint | null {
  const match = /^(\d+)(?:\.(\d{0,2}))?$/.exec(amount.trim());
  if (!match) return null;
  const [, whole = '', decimals = ''] = match;
  return BigInt(whole + decimals.padEnd(2, '0'));
}

/** 150050 as "1500.50". */
export function fromMinor(minor: bigint): string {
  const digits = minor.toString().padStart(3, '0');
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`;
}

interface Rate {
  /** The percentage without its decimal point: 1.25 is 125. */
  units: bigint;
  /** 100 (it is a percentage) times 10 for each decimal the percentage has. */
  divisor: bigint;
}

/** The server sends the percentage as a JSON number; its shortest decimal text is exactly what the server multiplies by. */
function toRate(percent: number): Rate | null {
  const match = /^(\d+)(?:\.(\d+))?$/.exec(String(percent));
  if (!match) return null;
  const [, whole = '', decimals = ''] = match;
  return { units: BigInt(whole + decimals), divisor: BigInt(`1${'0'.repeat(decimals.length)}`) * HUNDRED };
}

/** Half up to a whole minor unit, the rule of the server's `fiatPercentage`. */
function feeOf(minor: bigint, { units, divisor }: Rate): bigint {
  return (BigInt(2) * minor * units + divisor) / (BigInt(2) * divisor);
}

/** The fee and total for an amount. Null until there is a positive amount and a usable percentage. */
export function quoteWithdrawal(amount: string, feePercent: number | null): WithdrawQuote | null {
  const minor = toMinor(amount);
  const rate = feePercent === null ? null : toRate(feePercent);
  if (minor === null || minor === ZERO || rate === null) return null;
  const fee = feeOf(minor, rate);
  return { amount: fromMinor(minor), fee: fromMinor(fee), total: fromMinor(minor + fee) };
}

export interface WithdrawLimits {
  /** The smallest and largest single withdrawal. Null when they are not known; the server still enforces them. */
  min: string | null;
  max: string | null;
}

/**
 * The largest amount whose total still fits the balance, capped by the per-withdrawal maximum. Mobile money pays whole
 * units only. Null when nothing can be withdrawn. The estimate is within a minor unit or two of the answer, so each
 * loop runs a constant number of times.
 */
export function largestWithdrawal(
  balance: string,
  feePercent: number | null,
  max: string | null,
  wholeUnits: boolean,
): string | null {
  const available = toMinor(balance);
  const rate = feePercent === null ? null : toRate(feePercent);
  if (available === null || rate === null) return null;

  const fits = (minor: bigint) => minor + feeOf(minor, rate) <= available;
  let largest = (available * rate.divisor) / (rate.divisor + rate.units);
  while (largest > ZERO && !fits(largest)) largest -= ONE;
  while (largest < available && fits(largest + ONE)) largest += ONE;

  const cap = max === null ? null : toMinor(max);
  if (cap !== null && cap < largest) largest = cap;
  if (wholeUnits) largest -= largest % HUNDRED;
  return largest > ZERO ? fromMinor(largest) : null;
}

export type AmountProblem = 'below_min' | 'above_max' | 'not_whole' | 'not_enough';

/** Why this quote cannot be withdrawn, or null. An unknown balance or limit is left to the server. */
export function amountProblem(
  quote: WithdrawQuote,
  balance: string | null,
  limits: WithdrawLimits,
  wholeUnits: boolean,
): AmountProblem | null {
  const amount = toMinor(quote.amount);
  const total = toMinor(quote.total);
  if (amount === null || total === null) return null;
  const min = limits.min === null ? null : toMinor(limits.min);
  const max = limits.max === null ? null : toMinor(limits.max);
  const available = balance === null ? null : toMinor(balance);
  if (min !== null && amount < min) return 'below_min';
  if (max !== null && amount > max) return 'above_max';
  if (wholeUnits && amount % HUNDRED !== ZERO) return 'not_whole';
  if (available !== null && total > available) return 'not_enough';
  return null;
}
