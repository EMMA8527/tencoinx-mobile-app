import assert from 'node:assert/strict';
import test from 'node:test';
import {
  compareAmounts,
  editAmountText,
  finalizeAmount,
  formatAmountDisplay,
  isPositiveAmount,
  parseAmountText,
  type AmountFormat,
} from './amountText.ts';

// Run: node --experimental-strip-types --test components/ui/amountText.test.ts

const fiat: AmountFormat = { maxDecimals: 2 };
const crypto: AmountFormat = { maxDecimals: 8 };
const whole: AmountFormat = { maxDecimals: 0 };

/** Types `keys` one character at a time into an empty field, the way the keyboard reports it (display text each time). */
function type(keys: string, format: AmountFormat, start = ''): string {
  let value = start;
  for (const key of keys) value = editAmountText(value, formatAmountDisplay(value) + key, format);
  return value;
}

test('parseAmountText reads pasted text with grouping commas', () => {
  assert.equal(parseAmountText('1,234,567.89', fiat), '1234567.89');
  assert.equal(parseAmountText('12,345', fiat), '12345');
  assert.equal(parseAmountText('₦ 1,500.50', fiat), '1500.50');
  assert.equal(parseAmountText('NGN 2 500', fiat), '2500');
  assert.equal(parseAmountText('1 234,5', fiat), '1234.5');
});

test('parseAmountText reads European and Indian grouping', () => {
  assert.equal(parseAmountText('1.234,56', fiat), '1234.56');
  assert.equal(parseAmountText('1.234.567', fiat), '1234567');
  assert.equal(parseAmountText('12,34,567', fiat), '1234567');
  assert.equal(parseAmountText('1,23,456.78', fiat), '123456.78');
});

test('parseAmountText treats one comma as the decimal mark unless exactly three digits follow', () => {
  assert.equal(parseAmountText('1,5', fiat), '1.5');
  assert.equal(parseAmountText('1,50', fiat), '1.50');
  assert.equal(parseAmountText('0,5', fiat), '0.5');
  assert.equal(parseAmountText('0,500', crypto), '0.500');
  assert.equal(parseAmountText('1,500', fiat), '1500');
  assert.equal(parseAmountText(',5', fiat), '0.5');
});

test('parseAmountText strips leading zeros and keeps one before the mark', () => {
  assert.equal(parseAmountText('007', fiat), '7');
  assert.equal(parseAmountText('000', fiat), '0');
  assert.equal(parseAmountText('0012.50', fiat), '12.50');
  assert.equal(parseAmountText('.5', fiat), '0.5');
  assert.equal(parseAmountText('', fiat), '');
  assert.equal(parseAmountText('abc', fiat), '');
});

test('parseAmountText cuts at a second decimal mark instead of guessing digits back in', () => {
  assert.equal(parseAmountText('1.5.3', fiat), '1.5');
  assert.equal(parseAmountText('1,5,3', fiat), '1.5');
  assert.equal(parseAmountText('1..5', fiat), '1.');
});

test('parseAmountText cuts, never rounds, to the decimal limit', () => {
  assert.equal(parseAmountText('1.999', fiat), '1.99');
  assert.equal(parseAmountText('0.123456789', crypto), '0.12345678');
  assert.equal(parseAmountText('15.9', whole), '15');
  assert.equal(parseAmountText('1,5', whole), '1');
});

test('parseAmountText caps integer digits', () => {
  assert.equal(parseAmountText('1234567890', { maxDecimals: 2, maxIntegerDigits: 4 }), '1234');
  assert.equal(parseAmountText('9'.repeat(40), fiat).length, 15);
});

test('parseAmountText reads Arabic-Indic, Persian and fullwidth digits and separators', () => {
  assert.equal(parseAmountText('١٢٣٤٫٥', fiat), '1234.5');
  assert.equal(parseAmountText('١٬٢٣٤٫٥٠', fiat), '1234.50');
  assert.equal(parseAmountText('۱۲۳۴', fiat), '1234');
  assert.equal(parseAmountText('１２３．４', fiat), '123.4');
  assert.equal(parseAmountText('٣٫٥', fiat), '3.5');
});

test('parseAmountText never produces a negative figure', () => {
  assert.equal(parseAmountText('-12.5', fiat), '12.5');
});

test('formatAmountDisplay groups the integer part only', () => {
  assert.equal(formatAmountDisplay(''), '');
  assert.equal(formatAmountDisplay('0'), '0');
  assert.equal(formatAmountDisplay('999'), '999');
  assert.equal(formatAmountDisplay('1000'), '1,000');
  assert.equal(formatAmountDisplay('1234567.8912'), '1,234,567.8912');
  assert.equal(formatAmountDisplay('1234.'), '1,234.');
  assert.equal(formatAmountDisplay('0.12345678'), '0.12345678');
});

test('typing digits one at a time groups thousands and keeps the value exact', () => {
  assert.equal(type('1500', fiat), '1500');
  assert.equal(type('1500000', fiat), '1500000');
  // The grouped display must never be re-read as a decimal: "1,500" then "0" is 15,000
  assert.equal(type('15000', fiat), '15000');
});

test('typing a decimal key from a dot keyboard or a comma keyboard gives the same value', () => {
  assert.equal(type('1500.5', fiat), '1500.5');
  assert.equal(type('1500,5', fiat), '1500.5');
  assert.equal(type('1500,50', fiat), '1500.50');
  assert.equal(type('.', fiat), '0.');
  assert.equal(type(',5', fiat), '0.5');
});

test('typing a second decimal mark is ignored', () => {
  assert.equal(type('1.5.', fiat), '1.5');
  assert.equal(type('1.5.3', fiat), '1.53');
  assert.equal(type('1,5,', fiat), '1.5');
});

test('typing past the decimal limit is ignored and a whole-unit field takes no decimal key', () => {
  assert.equal(type('1.234', fiat), '1.23');
  assert.equal(type('1.', whole), '1');
  assert.equal(type('0.123456789', crypto), '0.12345678');
});

test('typing leading zeros does not stack them', () => {
  assert.equal(type('0', fiat), '0');
  assert.equal(type('00', fiat), '0');
  assert.equal(type('007', fiat), '7');
  assert.equal(type('0.05', fiat), '0.05');
});

test('typing ignores characters that are not digits or a decimal key', () => {
  assert.equal(type('1a2-3 ', fiat), '123');
});

test('typing an Arabic-Indic digit or decimal key works', () => {
  assert.equal(type('١٢٣٤', fiat), '1234');
  assert.equal(type('١٢٣٤٫٥', fiat), '1234.5');
});

test('deleting removes one digit', () => {
  assert.equal(editAmountText('1500', '1,50', fiat), '150');
  assert.equal(editAmountText('5', '', fiat), '');
  assert.equal(editAmountText('1.5', '1.', fiat), '1.');
  assert.equal(editAmountText('1.', '1', fiat), '1');
});

test('backspace over a grouping comma removes the digit before it instead of stalling', () => {
  // The field showed "1,500"; the keyboard reports "1500" because only the comma went
  assert.equal(editAmountText('1500', '1500', fiat), '500');
  assert.equal(editAmountText('1234567', '1,234567', fiat), '123567');
});

test('a paste is parsed and spliced into the digits that stayed', () => {
  assert.equal(editAmountText('', '1,234,567.89', fiat), '1234567.89');
  // "00" pasted after "1,500" is 150000, not 1.50000
  assert.equal(editAmountText('1500', '1,50000', fiat), '150000');
  // a pasted decimal part is dropped when the text already has a decimal mark
  assert.equal(editAmountText('1.5', '1.53.4', fiat), '1.53');
  assert.equal(editAmountText('', '٣٫٥', fiat), '3.5');
});

test('finalizeAmount drops a trailing dot only', () => {
  assert.equal(finalizeAmount('12.'), '12');
  assert.equal(finalizeAmount('0.'), '0');
  assert.equal(finalizeAmount('12.50'), '12.50');
  assert.equal(finalizeAmount(''), '');
});

test('isPositiveAmount needs a non-zero digit', () => {
  assert.equal(isPositiveAmount(''), false);
  assert.equal(isPositiveAmount('0'), false);
  assert.equal(isPositiveAmount('0.00'), false);
  assert.equal(isPositiveAmount('0.01'), true);
  assert.equal(isPositiveAmount('100'), true);
});

test('compareAmounts compares by digits, never as numbers', () => {
  assert.equal(compareAmounts('1500.5', '1500.50'), 0);
  assert.equal(compareAmounts('9', '10'), -1);
  assert.equal(compareAmounts('10', '9'), 1);
  assert.equal(compareAmounts('0.1', '0.09'), 1);
  assert.equal(compareAmounts('', '0'), 0);
  assert.equal(compareAmounts('1.', '1'), 0);
  assert.equal(compareAmounts('123456789012345678', '123456789012345679'), -1);
  assert.equal(compareAmounts('0.30000000000000004', '0.3'), 1);
});

test('typing never loses or invents a digit: random sequences match the digits typed', () => {
  let seed = 12345;
  const next = (n: number): number => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed % n;
  };
  const keys = '0123456789.,';
  for (let run = 0; run < 300; run += 1) {
    let typed = '';
    let expected = '';
    let hasDot = false;
    for (let i = 0; i < 12; i += 1) {
      const key = keys[next(keys.length)] as string;
      typed = editAmountText(typed, formatAmountDisplay(typed) + key, crypto);
      if (key === '.' || key === ',') {
        if (!hasDot) {
          hasDot = true;
          expected = expected === '' ? '0.' : `${expected}.`;
        }
      } else if (expected === '0' && key !== '0') expected = key;
      else if (!(expected === '0' && key === '0')) {
        const decimals = hasDot ? expected.length - expected.indexOf('.') - 1 : 0;
        if (!hasDot || decimals < 8) expected += key;
      }
    }
    assert.equal(typed, expected);
  }
});
