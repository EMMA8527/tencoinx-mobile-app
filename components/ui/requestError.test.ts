import assert from 'node:assert/strict';
import test from 'node:test';
import { requestErrorText, requestOutcome } from './requestError.ts';

// Run: node --experimental-strip-types --test components/ui/requestError.test.ts

const withStatus = (message: string, status: number) => Object.assign(new Error(message), { status });

test('a refusal from the server is rejected and keeps its own words', () => {
  const wrongPin = withStatus('Incorrect transaction PIN', 401);
  assert.equal(requestOutcome(wrongPin), 'rejected');
  assert.equal(requestErrorText(wrongPin, 'fallback'), 'Incorrect transaction PIN');
  assert.equal(requestOutcome(new Error('Incorrect transaction PIN')), 'rejected');
});

test('no response, a timeout and a 5xx are never a failure', () => {
  const timeout = new Error('Aborted');
  timeout.name = 'AbortError';
  for (const error of [
    new TypeError('Network request failed'),
    timeout,
    withStatus('Something went wrong. Please try again.', 500),
    withStatus('Timed out', 408),
    new Error('Request failed: 504'),
    'not an error',
    undefined,
  ]) {
    assert.equal(requestOutcome(error), 'unknown');
    assert.equal(requestErrorText(error, 'fallback'), 'fallback');
  }
});

test('a bare 4xx is still a refusal, and an empty message falls back', () => {
  assert.equal(requestOutcome(new Error('Request failed: 400')), 'rejected');
  assert.equal(requestErrorText(withStatus('  ', 400), 'fallback'), 'fallback');
});
