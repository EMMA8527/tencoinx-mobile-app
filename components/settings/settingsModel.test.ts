import assert from 'node:assert/strict';
import test from 'node:test';
import { summariseVerification } from './settingsModel.ts';

// Run: node --experimental-strip-types --test components/settings/settingsModel.test.ts

test('a verified account reads as verified whatever the status text says', () => {
  for (const status of ['verified', 'pending', 'failed', 'unverified'] as const) {
    assert.equal(summariseVerification(true, status).chip.label, 'Verified');
    assert.equal(summariseVerification(true, status).chip.tone, 'success');
  }
});

test('an account that is not verified shows the state of its attempt', () => {
  assert.deepEqual(summariseVerification(false, 'pending').chip, { label: 'In review', tone: 'warning' });
  assert.deepEqual(summariseVerification(false, 'failed').chip, { label: 'Not approved', tone: 'danger' });
  assert.deepEqual(summariseVerification(false, 'unverified').chip, { label: 'Not verified', tone: 'neutral' });
});

test('a status of verified counts even when the identity flag is missing', () => {
  assert.equal(summariseVerification(false, 'verified').chip.label, 'Verified');
});
