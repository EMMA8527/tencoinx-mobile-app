// Run: node --experimental-strip-types --test components/auth/login/signInRules.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextAfterRefusal, userIdOf } from './signInRules.ts';

test('a restricted account is offered support, an open one the usual log-in', () => {
  assert.equal(nextAfterRefusal('app', 'ACCOUNT_RESTRICTED'), 'restricted');
  assert.equal(nextAfterRefusal('support', 'ACCOUNT_OPEN'), 'usual');
});

test('any other refusal, a suspended account among them, stays where it is', () => {
  for (const code of [undefined, '', 'SOMETHING_NEW', 'account_restricted']) {
    assert.equal(nextAfterRefusal('app', code), null);
    assert.equal(nextAfterRefusal('support', code), null);
  }
  // Neither may loop back to the step it came from
  assert.equal(nextAfterRefusal('support', 'ACCOUNT_RESTRICTED'), null);
  assert.equal(nextAfterRefusal('app', 'ACCOUNT_OPEN'), null);
});

test('a password step without an id cannot go on', () => {
  assert.equal(userIdOf({ userId: 'u1' }), 'u1');
  for (const data of [undefined, null, {}, { userId: '' }, { userId: 7 }, 'u1']) assert.equal(userIdOf(data), null);
});
