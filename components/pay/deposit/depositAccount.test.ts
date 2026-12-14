import assert from 'node:assert/strict';
import test from 'node:test';
import {
  depositView,
  findDepositCountry,
  groupAccountNumber,
  largestDeposit,
  parseDepositDetails,
  shareAccountText,
  type DepositFacts,
} from './depositAccount.ts';

const bank = { bankName: 'Wema Bank', accountName: 'Emma Paul', accountNumber: '0123456789' };
const nigeria = { countryCode: 'NG', currencyCode: 'NGN', depositEnabled: true, paymentMethods: ['bank_transfer'] };
const facts: DepositFacts = {
  profileLoaded: true,
  profileFailed: false,
  verified: true,
  underReview: false,
  restricted: false,
  countryLoaded: true,
  country: { depositEnabled: true, bankTransfer: true, mobileMoney: false },
  details: { bank, mobileMoney: null },
  detailsFailed: false,
};

test('reads the deposit answer with and without its envelope', () => {
  const body = { BANK_TRANSFER: bank, MOBILE_MONEY: null };
  assert.deepEqual(parseDepositDetails({ success: true, data: body }), { bank, mobileMoney: null });
  assert.deepEqual(parseDepositDetails(body), { bank, mobileMoney: null });
  assert.equal(parseDepositDetails(null), null);
  assert.equal(parseDepositDetails({ data: [] }), null);
});

test('an account without a number is no account', () => {
  assert.deepEqual(parseDepositDetails({ BANK_TRANSFER: { ...bank, accountNumber: ' ' } }), { bank: null, mobileMoney: null });
});

test('a mobile money number gets its prefix once', () => {
  const read = (phoneNumber: string) =>
    parseDepositDetails({ MOBILE_MONEY: { network: 'MTN', phonePrefix: '+233', phoneNumber } })?.mobileMoney?.phone;
  assert.equal(read('233551234567'), '+233 551234567');
  assert.equal(read('0551234567'), '+233 551234567');
});

test('the country row is matched by country and currency', () => {
  const dollars = { ...nigeria, currencyCode: 'USD', paymentMethods: [] };
  assert.equal(findDepositCountry([dollars, nigeria], 'ng', 'NGN')?.bankTransfer, true);
  assert.equal(findDepositCountry([dollars, nigeria], 'NG', 'GHS'), null);
  assert.equal(findDepositCountry([nigeria], undefined, 'NGN'), null);
  assert.equal(findDepositCountry([{ ...nigeria, paymentMethods: ['MOBILE_MONEY'] }], 'NG', 'NGN')?.mobileMoney, true);
});

test('the lower published limit wins and an unset one is ignored', () => {
  assert.equal(largestDeposit(5_000_000, 1_000_000), '1000000');
  assert.equal(largestDeposit(Number.POSITIVE_INFINITY, 5_000_000), '5000000');
  assert.equal(largestDeposit(0, undefined), null);
});

test('the state is the strongest reason', () => {
  assert.equal(depositView(facts), 'account');
  assert.equal(depositView({ ...facts, restricted: true, verified: false }), 'paused');
  assert.equal(depositView({ ...facts, verified: false }), 'unverified');
  assert.equal(depositView({ ...facts, verified: false, underReview: true }), 'reviewing');
  assert.equal(depositView({ ...facts, profileLoaded: false, verified: false }), 'loading');
  assert.equal(depositView({ ...facts, profileLoaded: false, profileFailed: true }), 'failed');
  const country = { depositEnabled: false, bankTransfer: true, mobileMoney: false };
  assert.equal(depositView({ ...facts, country }), 'unavailable');
});

test('no account: create only when the country has bank transfer', () => {
  const none = { ...facts, details: { bank: null, mobileMoney: null } };
  assert.equal(depositView(none), 'create');
  assert.equal(depositView({ ...none, countryLoaded: false, country: null }), 'loading');
  const momo = { depositEnabled: true, bankTransfer: false, mobileMoney: true };
  assert.equal(depositView({ ...none, country: momo }), 'mobile-only');
});

test('a failed refresh keeps the saved account', () => {
  assert.equal(depositView({ ...facts, detailsFailed: true }), 'account');
  assert.equal(depositView({ ...facts, details: null, detailsFailed: true }), 'failed');
});

test('grouping and sharing never change the number', () => {
  assert.equal(groupAccountNumber('0123456789'), '012 345 6789');
  assert.equal(groupAccountNumber('12345678'), '1234 5678');
  assert.equal(shareAccountText(bank), 'Bank: Wema Bank\nAccount number: 0123456789\nAccount name: Emma Paul');
});
