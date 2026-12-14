import assert from 'node:assert/strict';
import test from 'node:test';
import { friendsFact, friendsLimitFrom, headlineSubtitle, ordinal, POLICY_FACTS, progressText, rulesCopy, trackLabel } from './programme.ts';

// Run: node --test components/referral/programme.test.ts

test('ordinals, including the teens', () => {
  const got = [1, 2, 3, 4, 5, 6, 11, 12, 13, 21, 22, 23, 101, 111].map(ordinal);
  assert.deepEqual(got, ['1st', '2nd', '3rd', '4th', '5th', '6th', '11th', '12th', '13th', '21st', '22nd', '23rd', '101st', '111th']);
});

test('the policy facts are 20% and five per friend, and say nothing about a cap', () => {
  assert.equal(POLICY_FACTS.ratePercent, '20');
  assert.equal(POLICY_FACTS.perFriend, 5);
  assert.equal(POLICY_FACTS.friends.kind, 'unstated');
  assert.equal(friendsFact(POLICY_FACTS.friends), null);
});

test('the server decides whether friends are capped', () => {
  assert.deepEqual(friendsFact(friendsLimitFrom(null)), { value: 'No limit' });
  assert.deepEqual(friendsFact(friendsLimitFrom(50)), { value: '50' });
  assert.equal(progressText(3, 5), '3 of 5');
});

test('the rules restate the policy and no more', () => {
  const copy = rulesCopy(POLICY_FACTS);
  const all = JSON.stringify(copy);
  assert.match(copy.steps[3]?.description ?? '', /20% of the trading fee, up to 5 times per friend/);
  assert.match(copy.important, /first 5 eligible commissions from each friend\. After the 5th/);
  assert.match(copy.rules[0]?.body ?? '', /20% of the trading fee .* not of the trade amount/);
  assert.match(copy.finePrint, /doesn't guarantee referral income/);
  assert.match(copy.exampleSentence ?? '', /\$10\.00 trading fee earns you \$2\.00.*not a guaranteed amount/);
  // Policy is silent on a cap and on "automatic" credit: neither may appear
  assert.doesNotMatch(all, /No limit|as many friends|automatically|instantly|guaranteed income/i);
  assert.deepEqual(copy.rules.map((rule) => rule.id), ['rate', 'limit', 'eligibility', 'earnings', 'withdrawal']);
});

test('the friends rule appears only when the server states a cap, and follows it', () => {
  const unlimited = rulesCopy({ ...POLICY_FACTS, friends: { kind: 'unlimited' } });
  assert.equal(unlimited.rules[2]?.id, 'friends');
  assert.equal(unlimited.rules[2]?.chip, 'No limit');
  const capped = rulesCopy({ ...POLICY_FACTS, friends: { kind: 'capped', max: 10 } });
  assert.equal(capped.rules[2]?.body, 'You can invite up to 10 friends.');
});

test('a rate the policy does not fix drops the worked example and follows the server everywhere', () => {
  const facts = { ratePercent: '15', perFriend: 3, friends: { kind: 'unstated' } as const };
  const copy = rulesCopy(facts);
  assert.equal(copy.exampleSentence, null);
  assert.match(copy.important, /15% on the first 3 eligible commissions .* After the 3rd/);
  assert.equal(copy.rules[1]?.chip, '3 times');
  assert.equal(headlineSubtitle(facts), "Earn 15% of your friends' trading fees on the first 3 eligible commissions from each friend.");
  assert.equal(trackLabel(facts), 'Commission per friend: 1st to 3rd commission, 15% each; the 4th and after, no commission');
  assert.equal(rulesCopy({ ...facts, perFriend: 1 }).rules[1]?.chip, '1 time');
});

test('the headline matches the policy sentence', () => {
  assert.equal(headlineSubtitle(POLICY_FACTS), "Earn 20% of your friends' trading fees on the first 5 eligible commissions from each friend.");
});
