import assert from 'node:assert/strict';
import test from 'node:test';
import { formatFiatAmount } from './portfolio.ts';

// Run: node --experimental-strip-types --test utils/portfolio.test.ts

test('formatFiatAmount groups and fixes two decimals from the string', () => {
  assert.equal(formatFiatAmount('71000.00', '₦'), '₦71,000.00');
  assert.equal(formatFiatAmount('71000.5', '₦'), '₦71,000.50');
  assert.equal(formatFiatAmount('0', '₦'), '₦0.00');
  assert.equal(formatFiatAmount('0.07', '₦'), '₦0.07');
  assert.equal(formatFiatAmount('1234567890123456789.99', '₦'), '₦1,234,567,890,123,456,789.99');
  assert.equal(formatFiatAmount('12.', '₦'), '₦12.00');
});

test('formatFiatAmount rounds a third decimal half up, carrying across digits', () => {
  assert.equal(formatFiatAmount('10.004', '₦'), '₦10.00');
  assert.equal(formatFiatAmount('10.005', '₦'), '₦10.01');
  assert.equal(formatFiatAmount('99.999', '₦'), '₦100.00');
});

test('formatFiatAmount keeps a minus and rejects non-numbers', () => {
  assert.equal(formatFiatAmount('-5.5', '₦'), '-₦5.50');
  assert.equal(formatFiatAmount('-0.001', '₦'), '₦0.00');
  assert.equal(formatFiatAmount('abc', '₦'), null);
  assert.equal(formatFiatAmount('1e5', '₦'), null);
  assert.equal(formatFiatAmount('', '₦'), null);
});
