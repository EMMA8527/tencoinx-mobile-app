import assert from 'node:assert/strict';
import test from 'node:test';
import { compareAmounts } from '../ui/amountText.ts';
import { amountProblem } from './withdrawal.ts';

// Run: node --test components/referral/withdrawal.test.ts

const bounds = { minimum: '5000.00', available: '44100.00' };
const check = (amount: string) => amountProblem(amount, bounds, compareAmounts);

test('nothing or zero waits quietly', () => {
  for (const amount of ['', '0', '0.', '0.00', '000']) assert.deepEqual(check(amount), { kind: 'empty' });
});

test('below the minimum, even by a kobo', () => {
  assert.deepEqual(check('4999.99'), { kind: 'below_minimum' });
  assert.deepEqual(check('1'), { kind: 'below_minimum' });
});

test('the minimum and the whole balance are allowed', () => {
  assert.equal(check('5000'), null);
  assert.equal(check('5000.00'), null);
  assert.equal(check('44100'), null);
  assert.equal(check('44100.00'), null);
});

test('above what is available, even by a kobo', () => {
  assert.deepEqual(check('44100.01'), { kind: 'above_available' });
  assert.deepEqual(check('1000000'), { kind: 'above_available' });
});

test('a trailing dot while typing is read as the whole number', () => {
  assert.equal(check('6000.'), null);
});
