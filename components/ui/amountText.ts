/**
 * Amount text, by string work only. An amount is a plain decimal STRING ("1500.5"): no Number, no parseFloat, no
 * floating point anywhere, so a figure the user typed is never rounded or reshaped on its way to the server.
 *
 * Three forms of the same amount:
 * - raw:       whatever the keyboard or the clipboard gave ("1,234.5", "١٢٣٤٫٥", "1.234,50");
 * - canonical: digits and at most one "." ("1234.5"; "1." and "0." are legal while typing);
 * - display:   canonical with "," grouping the integer part ("1,234.5").
 *
 * Every function is linear in the length of its input (an amount is at most a few dozen characters).
 * No imports, so `node --experimental-strip-types --test components/ui/amountText.test.ts` runs it as is.
 */

export interface AmountFormat {
  /** Decimals kept: 2 for fiat, the coin's precision for crypto, 0 for whole-unit currencies. */
  maxDecimals: number;
  /** Integer digits kept. Defaults to 15, far beyond any balance, so a stuck key cannot build an absurd figure. */
  maxIntegerDigits?: number;
}

const DEFAULT_MAX_INTEGER_DIGITS = 15;
const DIGIT = /[0-9]/;

/** Maps one character to ASCII, 1:1 in length: Arabic-Indic and fullwidth digits, Arabic and fullwidth separators. */
function toAsciiChar(ch: string): string {
  const code = ch.charCodeAt(0);
  if (code >= 0x0660 && code <= 0x0669) return String.fromCharCode(48 + code - 0x0660);
  if (code >= 0x06f0 && code <= 0x06f9) return String.fromCharCode(48 + code - 0x06f0);
  if (code >= 0xff10 && code <= 0xff19) return String.fromCharCode(48 + code - 0xff10);
  if (code === 0x066b || code === 0xff0e || code === 0x2024) return '.'; // Arabic decimal, fullwidth and one-dot leader
  if (code === 0x066c || code === 0x060c || code === 0xff0c || code === 0x201a) return ','; // Arabic thousands, Arabic comma, fullwidth comma
  return ch;
}

function toAscii(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i += 1) out += toAsciiChar(raw[i] as string);
  return out;
}

/** Keeps digits, "." and "," only; drops spaces (including NBSP), apostrophes, currency signs and letters. */
function keepAmountChars(ascii: string): string {
  let out = '';
  for (let i = 0; i < ascii.length; i += 1) {
    const ch = ascii[i] as string;
    if (DIGIT.test(ch) || ch === '.' || ch === ',') out += ch;
  }
  return out;
}

/**
 * Shapes a digits-and-one-dot string into canonical form: no leading zeros ("007" is "7", "000" is "0"), a leading
 * dot becomes "0.", decimals cut to `maxDecimals` (cut, never rounded), integer digits capped. A trailing "." survives
 * so the user can keep typing; with `maxDecimals` 0 it is dropped.
 */
function shape(integerDigits: string, hasDot: boolean, decimalDigits: string, format: AmountFormat): string {
  const maxInteger = format.maxIntegerDigits ?? DEFAULT_MAX_INTEGER_DIGITS;
  let integer = integerDigits.replace(/^0+/, '').slice(0, maxInteger);
  const decimals = decimalDigits.slice(0, Math.max(0, format.maxDecimals));
  const dot = hasDot && format.maxDecimals > 0;
  if (integer === '' && (dot || integerDigits !== '')) integer = '0';
  if (integer === '' && !dot) return '';
  return dot ? `${integer}.${decimals}` : integer;
}

/** Splits a canonical-ish string ("12.5", "12.", ".5", "12") and shapes it. */
function shapeCanonical(text: string, format: AmountFormat): string {
  const dotAt = text.indexOf('.');
  if (dotAt === -1) return shape(text, false, '', format);
  return shape(text.slice(0, dotAt), true, text.slice(dotAt + 1), format);
}

// Western grouping (1,234,567) and Indian grouping (12,34,567)
const GROUPED_BY_COMMA = /^(?:[1-9][0-9]{0,2}(?:,[0-9]{3})+|[1-9][0-9]?(?:,[0-9]{2})+,[0-9]{3})$/;
const GROUPED_BY_DOT = /^[1-9][0-9]{0,2}(\.[0-9]{3})+$/;

/**
 * Reads pasted or autofilled text into canonical form. The separator rules, in order:
 * 1. Both "." and "," present: the LAST one is the decimal mark, the other kind is grouping ("1,234.56", "1.234,56").
 * 2. Only "," : well-formed grouping ("1,234", "12,345,678", Indian "12,34,567") is grouping; a single other comma is a decimal mark
 *    ("1,5", "0,500", "1,5000"); anything else is cut at the second comma.
 * 3. Only "." : well-formed European grouping with two or more dots ("1.234.567") is grouping; a single dot is a decimal
 *    mark; anything else is cut at the second dot ("1.5.3" is "1.5"), because guessing digits back in changes the value.
 * "1,500" is read as fifteen hundred: a comma followed by exactly three digits is grouping.
 * Characters that are not digits or separators (currency signs, spaces, letters, a minus) are ignored.
 */
export function parseAmountText(raw: string, format: AmountFormat): string {
  const { integer, hasDot, decimals } = readAmountParts(raw);
  return shape(integer, hasDot, decimals, format);
}

interface AmountParts {
  /** Digits before the decimal mark, zeros kept (shaping strips them). */
  integer: string;
  hasDot: boolean;
  decimals: string;
}

/** The separator rules of `parseAmountText`, before any shaping (so a pasted "00" keeps both zeros). */
function readAmountParts(raw: string): AmountParts {
  const text = keepAmountChars(toAscii(raw));
  const lastDot = text.lastIndexOf('.');
  const lastComma = text.lastIndexOf(',');
  if (lastDot === -1 && lastComma === -1) return { integer: text, hasDot: false, decimals: '' };

  const bothKinds = lastDot !== -1 && lastComma !== -1;
  let decimalMark: '.' | ',' | null;
  if (bothKinds) decimalMark = lastDot > lastComma ? '.' : ',';
  else if (lastComma !== -1) decimalMark = GROUPED_BY_COMMA.test(text) ? null : ',';
  else decimalMark = GROUPED_BY_DOT.test(text) && text.indexOf('.') !== lastDot ? null : '.';

  if (decimalMark === null) return { integer: text.replace(/[.,]/g, ''), hasDot: false, decimals: '' };

  const other = decimalMark === '.' ? ',' : '.';
  // With both kinds present the last mark is the decimal one; with a single kind the FIRST is, and a later one ends the figure
  const decimalAt = bothKinds ? text.lastIndexOf(decimalMark) : text.indexOf(decimalMark);
  const integer = text.slice(0, decimalAt).split(other).join('').split(decimalMark).join('');
  let decimals = text.slice(decimalAt + 1);
  if (bothKinds) decimals = decimals.split(other).join('');
  const cutAt = decimals.search(/[.,]/);
  if (cutAt !== -1) decimals = decimals.slice(0, cutAt);
  return { integer, hasDot: true, decimals };
}

/** Groups the integer part with commas: "1234567.5" is "1,234,567.5". Input is canonical; the result is for display only. */
export function formatAmountDisplay(canonical: string): string {
  const dotAt = canonical.indexOf('.');
  const integer = dotAt === -1 ? canonical : canonical.slice(0, dotAt);
  const rest = dotAt === -1 ? '' : canonical.slice(dotAt);
  let grouped = '';
  for (let i = 0; i < integer.length; i += 1) {
    if (i > 0 && (integer.length - i) % 3 === 0) grouped += ',';
    grouped += integer[i];
  }
  return grouped + rest;
}

/** Counts the characters before `index` that are part of the canonical string (everything except grouping commas). */
function canonicalOffset(display: string, index: number): number {
  let count = 0;
  for (let i = 0; i < index; i += 1) if (display[i] !== ',') count += 1;
  return count;
}

/**
 * Turns the text a TextInput reports after one keystroke into the new canonical value.
 *
 * Why not just parse the field text: the field shows grouping commas ("1,500"), so a typed digit gives "1,5003", which
 * the paste rules would read as 1.5003. Instead the change is compared with what was on screen:
 * - one character inserted: a digit goes in at the caret; "." or "," is the decimal key (ignored if there is one already
 *   or `maxDecimals` is 0, so two dots cannot be typed); anything else is ignored;
 * - characters removed: those digits go; removing only a grouping comma removes the digit before it, so backspace never stalls;
 * - anything else (paste, autofill, select-and-replace): the inserted text goes through `parseAmountText`, spliced into
 *   the digits that stayed.
 */
export function editAmountText(previous: string, nextRaw: string, format: AmountFormat): string {
  const prevDisplay = formatAmountDisplay(previous);
  const next = toAscii(nextRaw);
  if (next === prevDisplay) return previous;

  let prefix = 0;
  const shortest = Math.min(prevDisplay.length, next.length);
  while (prefix < shortest && prevDisplay[prefix] === next[prefix]) prefix += 1;
  let suffix = 0;
  while (
    suffix < shortest - prefix &&
    prevDisplay[prevDisplay.length - 1 - suffix] === next[next.length - 1 - suffix]
  ) {
    suffix += 1;
  }
  const removed = prevDisplay.slice(prefix, prevDisplay.length - suffix);
  const inserted = next.slice(prefix, next.length - suffix);
  const at = canonicalOffset(prevDisplay, prefix);
  const end = canonicalOffset(prevDisplay, prevDisplay.length - suffix);

  if (removed === '' && inserted.length === 1) {
    const ch = inserted;
    if (DIGIT.test(ch)) return shapeCanonical(previous.slice(0, at) + ch + previous.slice(at), format);
    if ((ch === '.' || ch === ',') && !previous.includes('.') && format.maxDecimals > 0) {
      return shapeCanonical(`${previous.slice(0, at)}.${previous.slice(at)}`, format);
    }
    return previous;
  }

  if (inserted === '') {
    // Removing only a grouping comma removes the digit before it
    const from = end === at ? Math.max(0, at - 1) : at;
    return shapeCanonical(previous.slice(0, from) + previous.slice(end), format);
  }

  // A paste, an autofill or a selection replaced: parse what came in, keep what stayed. The text outside the change is
  // already canonical, so its commas are never re-read (a paste of "00" after "1,500" must give 150000, not 1.50000).
  const left = previous.slice(0, at);
  const right = previous.slice(end);
  let fragment: string;
  if (inserted.length === 1) {
    fragment = DIGIT.test(inserted) ? inserted : inserted === '.' || inserted === ',' ? '.' : '';
  } else {
    const parts = readAmountParts(inserted);
    fragment = parts.hasDot ? `${parts.integer}.${parts.decimals}` : parts.integer;
  }
  // One decimal mark only: a pasted decimal part is dropped when the text already has one
  if (fragment.includes('.') && (left + right).includes('.')) fragment = fragment.slice(0, fragment.indexOf('.'));
  return shapeCanonical(left + fragment + right, format);
}

/** The value to submit: no trailing dot, "" when nothing was typed ("12." is "12", "0." is "0"). */
export function finalizeAmount(canonical: string): string {
  return canonical.endsWith('.') ? canonical.slice(0, -1) : canonical;
}

/** True when the amount has at least one non-zero digit ("0", "0.00" and "" are not positive). */
export function isPositiveAmount(canonical: string): boolean {
  return /[1-9]/.test(canonical);
}

/** Compares two canonical amounts without numbers: -1 when a < b, 0 when equal, 1 when a > b. */
export function compareAmounts(a: string, b: string): -1 | 0 | 1 {
  const split = (value: string): [string, string] => {
    const [integer = '', decimals = ''] = finalizeAmount(value).split('.');
    return [integer.replace(/^0+/, ''), decimals.replace(/0+$/, '')];
  };
  const [aInt, aDec] = split(a);
  const [bInt, bDec] = split(b);
  if (aInt.length !== bInt.length) return aInt.length < bInt.length ? -1 : 1;
  if (aInt !== bInt) return aInt < bInt ? -1 : 1;
  const width = Math.max(aDec.length, bDec.length);
  const aPad = aDec.padEnd(width, '0');
  const bPad = bDec.padEnd(width, '0');
  if (aPad === bPad) return 0;
  return aPad < bPad ? -1 : 1;
}
