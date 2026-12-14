import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

// Run: node --experimental-strip-types --test components/crypto/transfer/sendAttempts.test.ts

// The app imports without extensions; Node needs them
registerHooks({
  resolve: (specifier, context, next) =>
    next(/^\.\.?\//.test(specifier) && !specifier.endsWith('.ts') ? `${specifier}.ts` : specifier, context),
});
const { describeSendError, isSameSend, parseSendAttempt } = await import('./sendAttempts.ts');

const evm = '0x71C7656EC7ab88b098defB751B7401B5f6d8976F';
const attempt = { key: 'k1', sentAt: 1000, token: 'USDT', chain: 'tron', networkName: 'Tron', address: 'TAbc', amount: '5' };

test('any changed detail is another send', () => {
  assert.equal(isSameSend(attempt, { ...attempt }), true);
  for (const change of [{ token: 'USDC' }, { chain: 'bsc' }, { address: 'TAbd' }, { address: 'tabc' }, { amount: '5.000001' }]) {
    assert.equal(isSameSend(attempt, { ...attempt, ...change }), false, JSON.stringify(change));
  }
});

test('the same amount or 0x address written another way is the same send', () => {
  assert.equal(isSameSend(attempt, { ...attempt, amount: '5.00' }), true);
  assert.equal(isSameSend({ ...attempt, address: evm }, { ...attempt, address: evm.toLowerCase() }), true);
});

test('a stored send is read back whole or not at all, and never with a PIN', () => {
  assert.deepEqual(parseSendAttempt({ ...attempt, pin: '1234' }), attempt);
  for (const bad of [null, 'x', [], { ...attempt, key: undefined }, { ...attempt, amount: '5x' }, { ...attempt, sentAt: '1' }]) {
    assert.equal(parseSendAttempt(bad), null);
  }
});

test('only the balance refusal is explained; everything else goes through untouched', () => {
  assert.ok(describeSendError(new Error('Insufficient balance')).message.startsWith('Insufficient balance. '));
  const other = new Error('Incorrect transaction PIN');
  assert.equal(describeSendError(other), other);
});
