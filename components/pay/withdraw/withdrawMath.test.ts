import assert from 'node:assert/strict';
import test from 'node:test';
import { amountProblem, fromMinor, largestWithdrawal, quoteWithdrawal, toMinor } from './withdrawMath.ts';

// Run: node --experimental-strip-types --test components/pay/withdraw/withdrawMath.test.ts

test('amounts go to minor units and back without floats', () => {
  assert.equal(toMinor('1500.5'), 150050n);
  assert.equal(toMinor('12.'), 1200n);
  assert.equal(toMinor('0.07'), 7n);
  assert.equal(fromMinor(7n), '0.07');
  assert.equal(fromMinor(123456789012345678901n), '1234567890123456789.01');
  for (const bad of ['', '.5', '-1', '1,000', '1.234', 'abc']) assert.equal(toMinor(bad), null, bad);
});

test('the fee is added on top and rounded half up, as the server does', () => {
  assert.deepEqual(quoteWithdrawal('5000', 1.5), { amount: '5000.00', fee: '75.00', total: '5075.00' });
  // 0.5% of 1.00 is 0.005: half up is 0.01
  assert.equal(quoteWithdrawal('1', 0.5)?.fee, '0.01');
  // 0.5% of 0.99 is 0.00495: down
  assert.equal(quoteWithdrawal('0.99', 0.5)?.fee, '0.00');
  // 1.15 has no exact binary form; the fee is still exact
  assert.equal(quoteWithdrawal('100', 1.15)?.fee, '1.15');
  assert.equal(quoteWithdrawal('5000', 0)?.total, '5000.00');
});

test('no quote without an amount or a known fee', () => {
  assert.equal(quoteWithdrawal('', 1.5), null);
  assert.equal(quoteWithdrawal('0.00', 1.5), null);
  for (const percent of [null, Number.NaN, Number.POSITIVE_INFINITY, -1]) assert.equal(quoteWithdrawal('10', percent), null);
});

test('property: the largest withdrawal fits, and one minor unit more does not', () => {
  for (const percent of [0, 0.01, 0.5, 1, 1.25, 1.5, 2.75, 10, 100]) {
    for (let i = 1; i <= 400; i += 1) {
      const balance = fromMinor(BigInt(i * 7919));
      const max = largestWithdrawal(balance, percent, null, false);
      assert.ok(max, `${balance} at ${percent}%`);
      const minor = toMinor(max) ?? 0n;
      const available = toMinor(balance) ?? 0n;
      assert.ok((toMinor(quoteWithdrawal(max, percent)?.total ?? '') ?? available + 1n) <= available);
      assert.ok((toMinor(quoteWithdrawal(fromMinor(minor + 1n), percent)?.total ?? '') ?? 0n) > available);
    }
  }
});

test('the largest withdrawal respects the maximum and whole units', () => {
  assert.equal(largestWithdrawal('71000.00', 1.5, '2000000', false), '69950.74');
  assert.equal(largestWithdrawal('71000.00', 1.5, '50000', false), '50000.00');
  assert.equal(largestWithdrawal('71000.00', 1.5, null, true), '69950.00');
  assert.equal(largestWithdrawal('0.40', 0, null, true), null);
  assert.equal(largestWithdrawal('0', 1.5, null, false), null);
  assert.equal(largestWithdrawal('100', null, null, false), null);
});

test('problems, in the order the server checks them', () => {
  const limits = { min: '1000', max: '50000' };
  const check = (amount: string, balance: string | null, whole = false) => {
    const quote = quoteWithdrawal(amount, 1.5);
    assert.ok(quote);
    return amountProblem(quote, balance, limits, whole);
  };
  assert.equal(check('999.99', '10'), 'below_min');
  assert.equal(check('1000', '71000'), null);
  assert.equal(check('50000.01', '71000'), 'above_max');
  assert.equal(check('1000.50', '71000', true), 'not_whole');
  // The amount alone fits; with its fee it does not
  assert.equal(check('10000', '10149.99'), 'not_enough');
  assert.equal(check('10000', '10150.00'), null);
  // An unknown balance is the server's to judge
  assert.equal(check('10000', null), null);
});
