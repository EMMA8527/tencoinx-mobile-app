import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveSection } from './securitySection.ts';

// Run: node --experimental-strip-types --test components/settings/securitySection.test.ts

test('resolveSection keeps the three current keys', () => {
  assert.equal(resolveSection('protect'), 'protect');
  assert.equal(resolveSection('app'), 'app');
  assert.equal(resolveSection('report'), 'report');
});

test('resolveSection maps the keys the screen used before it was rewritten', () => {
  assert.equal(resolveSection('security-overview'), 'app');
  assert.equal(resolveSection('session-protection'), 'app');
  assert.equal(resolveSection('account-protection'), 'protect');
  assert.equal(resolveSection('anti-fraud'), 'protect');
  assert.equal(resolveSection('report-activity'), 'report');
  assert.equal(resolveSection('bug-bounty'), 'report');
});

test('resolveSection takes the first of a list and ignores anything unknown', () => {
  assert.equal(resolveSection(['report', 'app']), 'report');
  assert.equal(resolveSection('nope'), null);
  assert.equal(resolveSection('constructor'), null);
  assert.equal(resolveSection('__proto__'), null);
  assert.equal(resolveSection(''), null);
  assert.equal(resolveSection(undefined), null);
  assert.equal(resolveSection([]), null);
});
