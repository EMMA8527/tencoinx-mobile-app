import assert from 'node:assert/strict';
import test from 'node:test';
import { currencyMark, formatAmount, formatCredit, formatMoney, formatMoneyShort, spokenMoney, UNKNOWN_FIGURE } from './money.ts';

// Run: node --test components/referral/money.test.ts

test('groups thousands and pads to the currency decimals without touching the digits', () => {
  assert.equal(formatAmount('44100'), '44,100.00');
  assert.equal(formatAmount('1234567.5'), '1,234,567.50');
  assert.equal(formatAmount('0.8'), '0.80');
  assert.equal(formatAmount('999'), '999.00');
  assert.equal(formatAmount('000120.5'), '120.50');
});

test('never rounds or cuts: the server precision wins', () => {
  assert.equal(formatAmount('0.123456789', 2), '0.123456789');
  assert.equal(formatAmount('12.999', 2), '12.999');
  assert.equal(formatAmount('12', 0), '12');
  assert.equal(formatAmount('12', 8), '12.00000000');
});

test('very large amounts stay exact (no float limit)', () => {
  assert.equal(formatAmount('12345678901234567890.12'), '12,345,678,901,234,567,890.12');
});

test('a malformed or missing amount is an en dash, never 0', () => {
  for (const bad of ['', 'abc', '-5', '1,200', '1.', '.5', '1e3', ' 5']) assert.equal(formatAmount(bad), UNKNOWN_FIGURE);
  assert.equal(formatMoney(null), UNKNOWN_FIGURE);
  assert.equal(formatMoney(undefined), UNKNOWN_FIGURE);
  assert.equal(formatMoney({ amount: 'x', currency: 'NGN' }), UNKNOWN_FIGURE);
  assert.equal(formatCredit({ amount: 'x', currency: 'NGN' }), UNKNOWN_FIGURE);
});

test('zero is a real value', () => {
  assert.equal(formatMoney({ amount: '0', currency: 'NGN' }), '₦0.00');
});

test('the symbol, or the code when a currency has none', () => {
  assert.equal(formatMoney({ amount: '2400', currency: 'NGN' }), '₦2,400.00');
  assert.equal(formatMoney({ amount: '10', currency: 'usd' }), '$10.00');
  assert.equal(formatMoney({ amount: '12.5', currency: 'USDT' }), 'USDT 12.50');
  assert.equal(formatCredit({ amount: '800', currency: 'NGN' }), '+₦800.00');
  assert.equal(currencyMark('ngn'), '₦');
  assert.equal(currencyMark('BTC'), 'BTC');
});

test('spoken money names the currency', () => {
  assert.equal(spokenMoney({ amount: '44100', currency: 'NGN' }), '44,100.00 naira');
  assert.equal(spokenMoney({ amount: '3', currency: 'BTC' }), '3.00 BTC');
  assert.equal(spokenMoney(null), 'not available');
});

test('narrow cells drop all-zero decimals from 1,000 up, and only those', () => {
  assert.equal(formatMoneyShort({ amount: '56400.00', currency: 'NGN' }), '₦56,400');
  assert.equal(formatMoneyShort({ amount: '1000', currency: 'NGN' }), '₦1,000');
  assert.equal(formatMoneyShort({ amount: '56400.50', currency: 'NGN' }), '₦56,400.50');
  assert.equal(formatMoneyShort({ amount: '999.00', currency: 'NGN' }), '₦999.00');
  assert.equal(formatMoneyShort({ amount: '0.00', currency: 'NGN' }), '₦0.00');
  assert.equal(formatMoneyShort({ amount: '12000.000001', currency: 'USDT' }), 'USDT 12,000.000001');
  assert.equal(formatMoneyShort(null), UNKNOWN_FIGURE);
});
