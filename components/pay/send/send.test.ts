import assert from 'node:assert/strict';
import test from 'node:test';
import { compareAmounts } from '../../ui/amountText.ts';
import { requestOutcome } from '../../ui/requestError.ts';
import { isOwnLookup, parseRecipientQuery } from './recipientQuery.ts';
import { attemptFor, readStoredAttempt, withTimeout, type SendDetails } from './sendAttempt.ts';
import { amountProblem, maxSendable, toDecimalString, withTwoDecimals } from './sendAmount.ts';
import { parseMemberBeneficiaries, parseRecentContacts, parseRecipient, parseSentTransfer } from './sendData.ts';

// Run: node --experimental-strip-types --test components/pay/send/send.test.ts

const lookup = (text: string, dial: string | null = '+234') => {
  const parsed = parseRecipientQuery(text, dial);
  return parsed.kind === 'ready' ? `${parsed.lookup.searchBy}:${parsed.lookup.query}` : parsed.kind;
};

test('the typed text picks the lookup', () => {
  assert.equal(lookup('  '), 'empty');
  assert.equal(lookup('@'), 'empty');
  assert.equal(lookup('@AdaObi'), 'username:adaobi');
  assert.equal(lookup('ada_obi'), 'username:ada_obi');
  assert.equal(lookup('@0803123456'), 'username:0803123456');
  assert.equal(lookup('Ada@Example.com'), 'email:ada@example.com');
  assert.equal(lookup('tcx-8f3k2q'), 'uid:TCX-8F3K2Q');
});

test('unfinished text runs no lookup', () => {
  for (const text of ['ad', 'ada@', 'ada@example', 'tcx-', '0803 12', 'ada obi', 'a'.repeat(21)]) {
    assert.equal(lookup(text), 'incomplete', text);
  }
});

test('phone numbers go out in international form', () => {
  assert.equal(lookup('0803 123 4567'), 'phone:+23408031234567'); // the server drops the trunk 0
  assert.equal(lookup('+234 (803) 123-4567'), 'phone:+2348031234567');
  assert.equal(lookup('2348031234567'), 'phone:+2348031234567');
  assert.equal(lookup('00234 803 123 4567'), 'phone:+2348031234567');
  assert.equal(lookup('0803 123 4567', null), 'incomplete');
  assert.equal(lookup('+2348031234567890'), 'incomplete');
});

test('own details are recognised', () => {
  const own = { username: 'EmmaPaul', email: 'demo@example.com', phone: '2348012345678', uid: 'TCX-1' };
  assert.ok(isOwnLookup({ searchBy: 'username', query: 'emmapaul' }, own));
  assert.ok(isOwnLookup({ searchBy: 'phone', query: '+2348012345678' }, own));
  assert.ok(!isOwnLookup({ searchBy: 'email', query: 'ada@example.com' }, own));
  assert.ok(!isOwnLookup({ searchBy: 'uid', query: 'TCX-1' }, {}));
});

test('amount rules, without floats', () => {
  const limits = { min: '100', max: '1000000', balance: '71000.10' };
  const problem = (amount: string) => amountProblem(amount, limits, compareAmounts);
  assert.equal(problem(''), 'empty');
  assert.equal(problem('0.00'), 'empty');
  assert.equal(problem('99.99'), 'below-min');
  assert.equal(problem('100'), null);
  assert.equal(problem('71000.1'), null);
  assert.equal(problem('71000.11'), 'above-balance');
  assert.equal(amountProblem('1000000.01', { ...limits, balance: '2000000' }, compareAmounts), 'above-max');
  assert.equal(amountProblem('9007199254740993', { min: null, max: null, balance: '9007199254740992' }, compareAmounts), 'above-balance');
  assert.equal(amountProblem('5', { min: null, max: null, balance: null }, compareAmounts), null);
});

test('limits and maximum', () => {
  assert.equal(toDecimalString(Number.POSITIVE_INFINITY), null);
  assert.equal(toDecimalString(1e21), null);
  assert.equal(toDecimalString(5000), '5000');
  assert.equal(toDecimalString('71000.00'), '71000.00');
  assert.equal(maxSendable({ min: null, max: '500', balance: '71000' }, compareAmounts), '500');
  assert.equal(maxSendable({ min: null, max: null, balance: '42.50' }, compareAmounts), '42.50');
  assert.equal(maxSendable({ min: null, max: '500', balance: '0.00' }, compareAmounts), null);
  assert.equal(withTwoDecimals('5000'), '5000.00');
  assert.equal(withTwoDecimals('5000.5'), '5000.50');
});

const details: SendDetails = {
  userId: 'u1', receiverId: 'r1', recipientName: 'Tunde O***', recipientUsername: 'tunde', amount: '5000.00', currencySymbol: '₦', note: '',
};

test('the key stays with the transfer and changes with it', () => {
  let n = 0;
  const newKey = () => `key-0000${(n += 1)}`;
  const first = attemptFor(null, details, newKey);
  assert.equal(attemptFor(first, { ...details }, newKey).idempotencyKey, first.idempotencyKey);
  for (const change of [{ amount: '5000.01' }, { receiverId: 'r2' }, { note: 'Rent' }, { userId: 'u2' }]) {
    assert.notEqual(attemptFor(first, { ...details, ...change }, newKey).idempotencyKey, first.idempotencyKey);
  }
});

test('a stored attempt is read back for its owner only', () => {
  const attempt = attemptFor(null, details, () => 'key-00001');
  const stored = JSON.stringify(attempt);
  assert.deepEqual(readStoredAttempt(stored, 'u1'), attempt);
  assert.equal(readStoredAttempt(stored, 'u2'), null);
  assert.equal(readStoredAttempt(stored, ''), null);
  for (const bad of [null, '', '{', 'null', '[]', '"x"', JSON.stringify({ ...attempt, idempotencyKey: 'x' })]) {
    assert.equal(readStoredAttempt(bad, 'u1'), null);
  }
});

test('a timeout is an unknown outcome, a refusal is not', async () => {
  const timedOut = await withTimeout(new Promise<never>(() => {}), 5).catch((error: unknown) => error);
  assert.equal(requestOutcome(timedOut), 'unknown');
  const refused = await withTimeout(Promise.reject(new Error('Incorrect transaction PIN')), 50).catch((error: unknown) => error);
  assert.equal(requestOutcome(refused), 'rejected');
  assert.equal(await withTimeout(Promise.resolve(1), 50), 1);
});

test('answers are read, and never guessed at', () => {
  assert.equal(parseRecipient({ data: [] }), null);
  assert.equal(parseRecipient({ data: { username: 'x' } }), null);
  const found = parseRecipient({ data: { id: 'r1', username: 'tunde', displayName: 'Tunde O***', firstName: 'Tunde', currencyCode: 'NGN', isVerified: true } });
  assert.equal(found?.displayName, 'Tunde O***');
  assert.equal(parseSentTransfer({ success: true }), null);
  assert.deepEqual(
    parseSentTransfer({ data: { reference: 'SND-1', amount: '5000.00', recipient: { username: 'tunde', firstName: 'Tunde', otherName: null, lastName: 'Okafor' } } }),
    { reference: 'SND-1', amount: '5000.00', recipientName: 'Tunde Okafor', recipientUsername: 'tunde' },
  );
});

test('quick picks keep only members that can be looked up', () => {
  const picks = parseMemberBeneficiaries({
    data: [
      { type: 'TCX_USER', tcxUserId: 'r1', tcxUsername: 'tunde', nickname: 'Tunde Okafor' },
      { type: 'TCX_USER', tcxUserId: 'r2', tcxUsername: null, nickname: 'No Username' },
      { type: 'BANK', bankName: 'GTBank' },
    ],
  });
  assert.deepEqual(picks, [{ id: 'r1', username: 'tunde', name: 'Tunde Okafor', avatar: null }]);
  assert.equal(parseRecentContacts([{ id: 'r3', name: 'Ada', username: '@ada', avatar: null }, { id: 'r4', name: 'X', username: null }]).length, 1);
});
