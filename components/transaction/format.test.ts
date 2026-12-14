import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clockTime,
  dateTimeWithZone,
  dayKey,
  dayLabel,
  formatCrypto,
  formatDecimal,
  formatFiat,
  formatSignedCrypto,
  formatSummedFiat,
  isZeroAmount,
} from './format.ts';

// Run: node --import ./components/transaction/register-ts-imports.mjs --test components/transaction/*.test.ts

const lagos = { timeZone: 'Africa/Lagos', locale: 'en-US' };

test('formatDecimal groups and pads without rounding or a float', () => {
  assert.equal(formatDecimal('1234567.5', 2), '1,234,567.50');
  assert.equal(formatDecimal('5000', 2), '5,000.00');
  assert.equal(formatDecimal('0.10000000', 0), '0.1');
  assert.equal(formatDecimal('0.00000000', 0), '0');
  assert.equal(formatDecimal('0.123456789012345678', 0), '0.123456789012345678');
  // More digits than a double holds stay exact
  assert.equal(formatDecimal('12345678901234567890.12', 2), '12,345,678,901,234,567,890.12');
  assert.equal(formatDecimal('007.5', 2), '7.50');
});

test('formatDecimal handles signs, and shows what it cannot read as sent', () => {
  assert.equal(formatDecimal('-1500.5', 2), '-1,500.50');
  assert.equal(formatDecimal('-1500.5', 2, { absolute: true }), '1,500.50');
  // A negative zero is not drawn as a loss
  assert.equal(formatDecimal('-0.00', 2), '0.00');
  assert.equal(formatDecimal('1e5', 2), '1e5');
  assert.equal(formatDecimal('', 2), '');
  assert.equal(formatDecimal('1,000.00', 2), '1,000.00');
});

test('isZeroAmount', () => {
  assert.equal(isZeroAmount('0'), true);
  assert.equal(isZeroAmount('0.000000'), true);
  assert.equal(isZeroAmount('-0.0'), true);
  assert.equal(isZeroAmount('0.00000001'), false);
  assert.equal(isZeroAmount('abc'), false);
});

test('formatFiat puts the symbol before the amount, after the sign', () => {
  assert.equal(formatFiat('5000', '₦'), '₦5,000.00');
  assert.equal(formatFiat('-12.5', '$'), '-$12.50');
});

test('formatCrypto trims for lists and keeps the precision for receipts', () => {
  assert.equal(formatCrypto('0.50000000', 'BTC', { trim: true }), '0.5 BTC');
  assert.equal(formatCrypto('0.50000000', 'BTC', { trim: false }), '0.50000000 BTC');
  assert.equal(formatCrypto('-20.25', 'USDT', { trim: true }), '20.25 USDT');
  assert.equal(formatCrypto('1000000', 'USDT', { trim: true }), '1,000,000 USDT');
  assert.equal(formatCrypto('oops', 'BTC', { trim: true }), 'oops BTC');
});

test('formatSignedCrypto takes the sign from the direction, not from the amount', () => {
  assert.equal(formatSignedCrypto('credit', '0.5', 'ETH'), '+0.5 ETH');
  assert.equal(formatSignedCrypto('debit', '-0.5', 'ETH'), '-0.5 ETH');
  // 18 decimals: a tiny amount must not turn into 0
  assert.equal(formatSignedCrypto('credit', '0.000000000000000001', 'ETH'), '+0.000000000000000001 ETH');
});

test('formatSummedFiat shows the server total to 2 decimals and an en dash for nothing', () => {
  assert.equal(formatSummedFiat(1250.5, '₦'), '₦1,250.50');
  assert.equal(formatSummedFiat(-300, '₦'), '-₦300.00');
  assert.equal(formatSummedFiat(Number.NaN, '₦'), '–');
});

test('dayKey and dayLabel use the zone, not UTC', () => {
  // 23:30 UTC on 13 Dec is already 14 Dec in Lagos (UTC+1)
  assert.equal(dayKey('2026-12-13T23:30:00Z', lagos), '2026-12-14');
  const now = new Date('2026-12-14T12:00:00Z');
  assert.equal(dayLabel('2026-12-13T23:30:00Z', now, lagos), 'Today');
  assert.equal(dayLabel('2026-12-13T10:00:00Z', now, lagos), 'Yesterday');
  assert.equal(dayLabel('2026-12-10T10:00:00Z', now, lagos), 'Thu, Dec 10');
  assert.equal(dayLabel('2025-12-10T10:00:00Z', now, lagos), 'Wed, Dec 10, 2025');
});

test('a time that cannot be read is named, never drawn as today', () => {
  assert.equal(dayKey('not a time', lagos), null);
  assert.equal(dayLabel('not a time', new Date(), lagos), 'Earlier');
  assert.equal(clockTime('not a time', lagos), '–');
  assert.equal(dateTimeWithZone('not a time', lagos), null);
});

test('clockTime and dateTimeWithZone carry the zone', () => {
  assert.equal(clockTime('2026-12-14T13:12:00Z', lagos), '02:12 PM');
  assert.match(dateTimeWithZone('2026-12-14T13:12:00Z', lagos) ?? '', /Dec 14, 2026.*2:12 PM.*GMT\+1/);
});
