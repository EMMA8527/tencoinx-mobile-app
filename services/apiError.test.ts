// Run: node --experimental-strip-types --test services/apiError.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ApiError, isSessionRefusal, needsIdentity, refusalText, SessionEndedError } from './apiError.ts';

test('a bare 401 is about the session', () => {
  assert.equal(isSessionRefusal(401, 'Unauthorized'), true);
  assert.equal(isSessionRefusal(401, undefined), true);
});

test('a wrong PIN, password or code does not end the session', () => {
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

test('an ended session is a clear refusal with words for the customer', () => {
  const error = new SessionEndedError();
  assert.ok(error instanceof ApiError);
  assert.equal(error.status, 401);
  assert.doesNotMatch(error.message, /unauthorized/i);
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
