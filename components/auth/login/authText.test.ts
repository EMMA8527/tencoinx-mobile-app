import assert from 'node:assert/strict';
import test from 'node:test';
import {
  confirmPasswordProblem,
  emailProblem,
  formatWait,
  maskEmail,
  newPasswordProblem,
  readAuthFailure,
} from './authText.ts';

// Run: node --experimental-strip-types --test components/auth/login/authText.test.ts

test("a refusal keeps the server's own words", () => {
  assert.deepEqual(readAuthFailure('Invalid credentials.'), { kind: 'refused', message: 'Invalid credentials.' });
  assert.equal(readAuthFailure('The verification code is invalid or has expired.').kind, 'refused');
});

test('a throttle reads the wait it states, else a minute', () => {
  const pin = readAuthFailure('Too many incorrect PIN attempts. Try again in 12 minutes.');
  assert.equal(pin.kind === 'limited' && pin.waitSeconds, 720);
  const general = readAuthFailure('Too many requests. Please wait a moment and try again.');
  assert.equal(general.kind === 'limited' && general.waitSeconds, 60);
});

test('the PIN hard lock is told apart from a short lock', () => {
  const text =
    'PIN sign-in is locked after too many incorrect attempts. Sign in with your password and email code to unlock it.';
  assert.deepEqual(readAuthFailure(text), { kind: 'pinLocked', message: text });
});

test('no answer is unknown, never shown as a refusal', () => {
  for (const text of [undefined, '', 'Network request failed', 'Failed to fetch', 'Load failed', 'Request failed: 502',
    'Something went wrong. Please try again.', 'Login response is missing token data.']) {
    assert.equal(readAuthFailure(text).kind, 'unknown', String(text));
  }
});

test('email, mask and countdown', () => {
  assert.equal(emailProblem(' emma@example.com '), undefined);
  assert.ok(emailProblem('emmapaul'));
  assert.ok(emailProblem('emma@gmail'));
  assert.equal(maskEmail('emma@example.com'), 'e•••@example.com');
  assert.equal(maskEmail('nonsense'), '•••');
  assert.equal(formatWait(75), '1:15');
  assert.equal(formatWait(5), '0:05');
});

test("the new password follows the server's rule", () => {
  assert.equal(newPasswordProblem('vault2026'), undefined);
  for (const bad of ['', 'short1', 'lettersonly', '123456789', `a1${'x'.repeat(71)}`]) assert.ok(newPasswordProblem(bad), bad);
  assert.equal(confirmPasswordProblem('vault2026', 'vault2026'), undefined);
  assert.ok(confirmPasswordProblem('vault2026', 'vault2025'));
});
