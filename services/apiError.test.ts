// Run: node --experimental-strip-types --test services/apiError.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ApiError, endsSession, isSessionRefusal, needsIdentity, refusalText } from './apiError.ts';

test('an expired session is retried', () => {
  assert.equal(isSessionRefusal(401, 'Unauthorized'), true);
  assert.equal(isSessionRefusal(401, undefined), true);
});

test('a wrong PIN, password or code is never sent twice', () => {
  for (const message of ['Incorrect transaction PIN', 'Invalid credentials', 'Invalid code']) {
    assert.equal(isSessionRefusal(401, message), false);
  }
});

test('only a 401 can be about the session', () => {
  assert.equal(isSessionRefusal(403, 'Unauthorized'), false);
  assert.equal(isSessionRefusal(500, undefined), false);
});

test('an error keeps its status and message', () => {
  const error = new ApiError('Something went wrong', 500);
  assert.equal(error.status, 500);
  assert.equal(error.message, 'Something went wrong');
  assert.ok(error instanceof Error);
});

test('a refusal is shown in its own words, the first one of a list', () => {
  assert.equal(refusalText('email already registered'), 'email already registered');
  assert.equal(refusalText(['city should not be empty', 'state should not be empty']), 'City should not be empty');
  for (const nothing of [undefined, null, '', '  ', [], [null], { a: 1 }]) assert.equal(refusalText(nothing), undefined);
});

test('only a refusal ends the session; a lost connection or a server error does not', () => {
  for (const status of [400, 401, 403]) assert.equal(endsSession(new ApiError('no', status)), true);
  for (const status of [404, 429, 500, 503]) assert.equal(endsSession(new ApiError('no', status)), false);
  assert.equal(endsSession(new TypeError('Network request failed')), false);
});

test('only the 400 that asks for identity opens the verify step', () => {
  assert.equal(needsIdentity(new ApiError('Verify your identity before receiving crypto', 400)), true);
  assert.equal(needsIdentity(new ApiError('Verify your identity before receiving crypto', 500)), false);
  assert.equal(needsIdentity(new ApiError('Unsupported chain: tron', 400)), false);
  assert.equal(needsIdentity(new Error('Verify your identity before receiving crypto')), false);
});

test('a 12-hour hold is shown in the server\'s words and is not about the session', () => {
  const hold = 'Withdrawals are locked after a PIN reset. Please try again in 12 hours.';
  assert.equal(refusalText(hold), hold);
  assert.equal(isSessionRefusal(403, hold), false);
});
