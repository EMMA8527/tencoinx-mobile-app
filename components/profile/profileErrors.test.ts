import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../services/apiError.ts';
import { sortErrors, wrongSecret } from './profileErrors.ts';

const unknown = 'No answer.';

test('a wrong password is a refusal on its field', () => {
  const error = new ApiError('Invalid credentials.', 401);
  assert.deepEqual(sortErrors(error, { rules: [wrongSecret('current', 'Wrong.')], unknown }), {
    fields: { current: 'Wrong.' }, form: null,
  });
});

test('a list of refusals lands on the matching fields, the first message winning', () => {
  const error = new ApiError('city is required\naddress is too short\naddress must be a street address', 422);
  const rules = [{ field: 'address' as const, match: /^address/ }, { field: 'city' as const, match: /^city/ }];
  assert.deepEqual(sortErrors(error, { rules, unknown }), {
    fields: { city: 'City is required', address: 'Address is too short' }, form: null,
  });
});

test('too many requests stays on the form even with one field', () => {
  const sorted = sortErrors(new ApiError('Too many requests.', 429), { onlyField: 'username', unknown });
  assert.deepEqual(sorted, { fields: {}, form: 'Too many requests.' });
});

test('one field takes an unclaimed input refusal', () => {
  const sorted = sortErrors(new ApiError('username already taken', 409), { onlyField: 'username', unknown });
  assert.deepEqual(sorted, { fields: { username: 'Username already taken' }, form: null });
});

test('no answer and a 5xx are never shown as refused', () => {
  for (const error of [new TypeError('Failed to fetch'), new ApiError('We could not save this.', 503)]) {
    assert.deepEqual(sortErrors(error, { unknown }), { fields: {}, form: unknown });
  }
});
