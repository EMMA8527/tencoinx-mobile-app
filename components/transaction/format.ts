/**
 * Display formatting for history: money and quantities as exact strings, and times in the device's time zone.
 * Pure, no imports. Amounts are decimal strings from the server and are only re-written as text here (grouped,
 * padded or trimmed); they never pass through a float. Times are ISO strings from the server.
 */

// --------------------------------------------------------------------------------------------------------------------
// Amounts
// --------------------------------------------------------------------------------------------------------------------

const DECIMAL = /^(-?)(\d+)(?:\.(\d+))?$/;

/** "1234567" becomes "1,234,567". O(length). */
function groupDigits(digits: string): string {
  let out = '';
  for (let end = digits.length; end > 0; end -= 3) {
    const start = Math.max(0, end - 3);
    out = start === 0 ? digits.slice(start, end) + out : `,${digits.slice(start, end)}${out}`;
  }
  return out;
}

export interface DecimalParts {
  negative: boolean;
  whole: string;
  fraction: string;
}

/** A plain decimal string, or null for anything else ("", "1e5", "NaN", "1,000"). */
export function parseDecimalString(value: string): DecimalParts | null {
  const match = DECIMAL.exec(value.trim());
  if (!match) return null;
  // Leading zeros of the whole part carry no meaning: "007" is 7
  const whole = match[2].replace(/^0+(?=\d)/, '');
  return { negative: match[1] === '-', whole, fraction: match[3] ?? '' };
}

/** True for "0", "0.00" and "-0.000". Anything unreadable is not zero. */
export function isZeroAmount(value: string): boolean {
  const parts = parseDecimalString(value);
  return parts !== null && /^0*$/.test(parts.whole) && /^0*$/.test(parts.fraction);
}

/**
 * Groups a decimal string and fixes its number of decimals without rounding: a shorter fraction is padded with zeros up
 * to `minDecimals`, and trailing zeros beyond that are dropped down to `minDecimals`. A longer fraction is kept.
 * Text that is not a decimal comes back unchanged, so a surprise from the server shows as sent, never as 0.
 */
export function formatDecimal(value: string, minDecimals: number, options: { absolute?: boolean } = {}): string {
  const parts = parseDecimalString(value);
  if (!parts) return value;
  let fraction = parts.fraction;
  if (fraction.length > minDecimals) fraction = fraction.replace(/0+$/, '');
  if (fraction.length < minDecimals) fraction = fraction.padEnd(minDecimals, '0');
  const text = fraction ? `${groupDigits(parts.whole)}.${fraction}` : groupDigits(parts.whole);
  const negative = parts.negative && !options.absolute && !isZeroAmount(value);
  return negative ? `-${text}` : text;
}

/** "₦5,000.00": the symbol, then the amount with 2 decimals. A negative amount reads "-₦5,000.00". */
export function formatFiat(value: string, symbol: string): string {
  const text = formatDecimal(value, 2);
  return text.startsWith('-') ? `-${symbol}${text.slice(1)}` : `${symbol}${text}`;
}

/** "0.5 BTC". `trim` drops trailing zeros (lists); a receipt keeps the server's precision. The sign is dropped: say it in words. */
export function formatCrypto(value: string, symbol: string, options: { trim: boolean }): string {
  const parts = parseDecimalString(value);
  if (!parts) return `${value} ${symbol}`;
  const text = options.trim ? formatDecimal(value, 0, { absolute: true }) : formatDecimal(value, parts.fraction.length, { absolute: true });
  return `${text} ${symbol}`;
}

/** "+0.5 BTC" or "-0.5 BTC": the sign from the direction, the amount exact. */
export function formatSignedCrypto(direction: 'credit' | 'debit', value: string, symbol: string): string {
  return `${direction === 'credit' ? '+' : '-'}${formatCrypto(value, symbol, { trim: true })}`;
}

/** A number the server summed (the history totals), as "₦1,250.50". Rounded to 2 decimals, which is what the server summed to. */
export function formatSummedFiat(value: number, symbol: string): string {
  if (!Number.isFinite(value)) return '–';
  return formatFiat(value.toFixed(2), symbol);
}

// --------------------------------------------------------------------------------------------------------------------
// Times
// --------------------------------------------------------------------------------------------------------------------

export interface TimeOptions {
  /** An IANA zone ("Africa/Lagos"). Default: the device's. Tests pass one so they do not depend on the machine. */
  timeZone?: string;
  /** A BCP 47 tag. Default: the device's. */
  locale?: string;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(options: TimeOptions, variant: string, base: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${options.locale ?? ''}|${options.timeZone ?? ''}|${variant}`;
  const cached = formatters.get(key);
  if (cached) return cached;
  const created = new Intl.DateTimeFormat(options.locale, { ...base, timeZone: options.timeZone });
  formatters.set(key, created);
  return created;
}

function toDate(iso: string): Date | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** The calendar day in the zone, "2026-12-14", or null for a time that cannot be read. Sorts as text. */
export function dayKey(iso: string, options: TimeOptions = {}): string | null {
  const date = toDate(iso);
  if (!date) return null;
  const parts = formatter(options, 'day', { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const pick = (type: string): string => parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

/** Whole days from `fromKey` to `toKey` (both "YYYY-MM-DD"). Done in UTC, so a daylight-saving change never shifts it. */
function daysBetween(fromKey: string, toKey: string): number {
  const ms = (key: string): number => {
    const [year, month, day] = key.split('-').map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((ms(toKey) - ms(fromKey)) / 86_400_000);
}

/** "Today", "Yesterday", "Mon 14 Dec" and, from another year, "Mon 14 Dec 2025". "Earlier" for a time that cannot be read. */
export function dayLabel(iso: string, now: Date, options: TimeOptions = {}): string {
  const key = dayKey(iso, options);
  const today = dayKey(now.toISOString(), options);
  const date = toDate(iso);
  if (!key || !today || !date) return 'Earlier';
  const ago = daysBetween(key, today);
  if (ago === 0) return 'Today';
  if (ago === 1) return 'Yesterday';
  const sameYear = key.slice(0, 4) === today.slice(0, 4);
  return formatter(options, sameYear ? 'label' : 'labelYear', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(date);
}

/** "02:12 PM", or "14:12" where the device uses 24 hours: two digits either way so times line up. An en dash for a time that cannot be read. */
export function clockTime(iso: string, options: TimeOptions = {}): string {
  const date = toDate(iso);
  if (!date) return '–';
  return formatter(options, 'clock', { hour: '2-digit', minute: '2-digit' }).format(date);
}

/** "14 Dec 2026, 2:12 PM GMT+1": the full time with its zone, for the detail and the receipt. */
export function dateTimeWithZone(iso: string, options: TimeOptions = {}): string | null {
  const date = toDate(iso);
  if (!date) return null;
  return formatter(options, 'full', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date);
}
