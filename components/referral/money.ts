/**
 * Showing server money. An amount is a decimal STRING and stays one: no Number, no parseFloat, so a figure is
 * never rounded on its way to the screen. This only groups the digits, pads the decimals and names the currency.
 * Linear in the length of the string. No imports, so `node --test components/referral/money.test.ts` runs it as is.
 */

/** What the screen shows for a figure the server did not send, and never 0. */
export const UNKNOWN_FIGURE = '–';
/** What a hidden balance shows (the app-wide eye). */
export const HIDDEN_FIGURE = '••••••';

const SYMBOLS: Readonly<Record<string, string>> = { NGN: '₦', USD: '$', EUR: '€', GBP: '£' };
const SPOKEN_NAMES: Readonly<Record<string, string>> = { NGN: 'naira', USD: 'US dollars', EUR: 'euros', GBP: 'pounds' };

const DECIMAL = /^(\d+)(?:\.(\d+))?$/;

interface MoneyLike {
  readonly amount: string;
  readonly currency: string;
}

/** "1234567.5" with 2 decimals is "1,234,567.50". Digits beyond `decimals` are kept: the server's precision wins. */
export function formatAmount(amount: string, decimals: number = 2): string {
  const match = DECIMAL.exec(amount);
  if (!match) return UNKNOWN_FIGURE;
  const integer = (match[1] ?? '').replace(/^0+(?=\d)/, '');
  const fraction = (match[2] ?? '').padEnd(Math.max(0, decimals), '0');
  let grouped = '';
  for (let i = 0; i < integer.length; i += 1) {
    if (i > 0 && (integer.length - i) % 3 === 0) grouped += ',';
    grouped += integer[i];
  }
  return fraction === '' ? grouped : `${grouped}.${fraction}`;
}

/** "₦44,100.00"; a currency with no symbol reads "USDT 12.50". Unknown or malformed gives an en dash. */
export function formatMoney(money: MoneyLike | null | undefined, decimals: number = 2): string {
  if (!money) return UNKNOWN_FIGURE;
  const figure = formatAmount(money.amount, decimals);
  if (figure === UNKNOWN_FIGURE) return UNKNOWN_FIGURE;
  const symbol = SYMBOLS[money.currency.toUpperCase()];
  return symbol ? `${symbol}${figure}` : `${money.currency.toUpperCase()} ${figure}`;
}

/**
 * For narrow cells (four figures in a row): a whole amount from 1,000 up drops its all-zero decimals, "₦56,400". It
 * is the same value, never a rounded one; anything with real decimals, and anything under 1,000, keeps them.
 */
export function formatMoneyShort(money: MoneyLike | null | undefined, decimals: number = 2): string {
  const full = formatMoney(money, decimals);
  if (!money || full === UNKNOWN_FIGURE) return full;
  const match = DECIMAL.exec(money.amount);
  const integer = (match?.[1] ?? '').replace(/^0+(?=\d)/, '');
  const wholeOnly = /^0*$/.test(match?.[2] ?? '');
  return wholeOnly && integer.length >= 4 ? formatMoney({ amount: integer, currency: money.currency }, 0) : full;
}

/** A credit, as the ledger shows it: "+₦2,400.00". */
export function formatCredit(money: MoneyLike, decimals: number = 2): string {
  const text = formatMoney(money, decimals);
  return text === UNKNOWN_FIGURE ? text : `+${text}`;
}

/** For screen readers: "44,100.00 naira". */
export function spokenMoney(money: MoneyLike | null | undefined, decimals: number = 2): string {
  if (!money) return 'not available';
  const figure = formatAmount(money.amount, decimals);
  if (figure === UNKNOWN_FIGURE) return 'not available';
  const code = money.currency.toUpperCase();
  return `${figure} ${SPOKEN_NAMES[code] ?? code}`;
}

/** The symbol typed before an amount field ("₦"), or the code for a currency with none. */
export function currencyMark(currency: string): string {
  const code = currency.toUpperCase();
  return SYMBOLS[code] ?? code;
}

/** The naira word for a spoken label: "naira". */
export function currencyName(currency: string): string {
  const code = currency.toUpperCase();
  return SPOKEN_NAMES[code] ?? code;
}
