import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deviceViews,
  displayPhone,
  fullNameProblem,
  heldBalances,
  identityState,
  passwordProblem,
  readAccountExtras,
  usernameProblem,
  type SignedInDevice,
} from './profileModel.ts';

const device = (id: string, lastSeenAt: string | null, isCurrent = false): SignedInDevice => ({
  id, deviceId: `ua-${id}`, deviceName: 'iPhone', platform: 'iOS', lastSeenAt, isCurrent,
});

test('only identityVerified means verified, whatever the KYC status says', () => {
  assert.equal(identityState({ identityVerified: false, kycStatus: 'VERIFIED' }), 'none');
  assert.equal(identityState({ identityVerified: true, kycStatus: 'PENDING' }), 'verified');
  assert.equal(identityState({ idVerificationIsProcessing: true, kycStatus: 'PENDING' }), 'review');
  assert.equal(identityState({ kycStatus: 'FAILED' }), 'failed');
  assert.equal(identityState(null), 'none');
});

test('edits stay closed unless the server says true', () => {
  assert.equal(readAccountExtras({}).nameEditable, false);
  assert.equal(readAccountExtras({ nameEditable: 'true' }).nameEditable, false);
  assert.equal(readAccountExtras({ nameEditable: true }).nameEditable, true);
  assert.equal(readAccountExtras(null).usernameChangeAvailable, false);
});

test('an address counts only once the customer has saved one', () => {
  const profile = { address: '12 Marina Road', city: 'Lagos', state: '--' };
  assert.equal(readAccountExtras({ profile }).address, null);
  assert.deepEqual(readAccountExtras({ profile: { ...profile, state: 'Lagos', addressDeclaredAt: '2026-12-01' } }).address, {
    address: '12 Marina Road', city: 'Lagos', state: 'Lagos',
  });
});

test('phones read as international numbers', () => {
  assert.equal(displayPhone('2348012345678'), '+2348012345678');
  assert.equal(displayPhone('+234 801'), '+234801');
  assert.equal(displayPhone(null), null);
  assert.equal(displayPhone(''), null);
});

test('"this device" is only claimed for a single device', () => {
  assert.equal(deviceViews([device('a', '2026-12-01')])[0]?.mark, 'this');
  const views = deviceViews([device('a', '2026-12-01'), device('b', '2026-12-05', true), device('c', null)]);
  assert.deepEqual(views.map(({ id, mark }) => [id, mark]), [['b', 'latest'], ['a', null], ['c', null]]);
});

test('a device with no name falls back to its platform, then to a plain label', () => {
  const [view] = deviceViews([{ ...device('a', 'not a date'), deviceName: null }]);
  assert.equal(view?.name, 'iOS');
  assert.equal(view?.lastSignIn, null);
  assert.equal(deviceViews([{ ...device('a', null), deviceName: ' ', platform: null }])[0]?.name, 'Unknown device');
});

test('held balances keep the server string and catch the smallest dust', () => {
  const held = heldBalances({
    wallet: { currency: 'NGN', symbol: '₦', balance: '0.00' },
    crypto: { assets: [
      { tokenName: 'Bitcoin', tokenSymbol: 'BTC', balance: '0.00000001' },
      { tokenName: 'Tether', tokenSymbol: 'USDT', balance: '0.00000000' },
    ] },
  });
  assert.deepEqual(held, [{ kind: 'crypto', name: 'Bitcoin', amount: '0.00000001', code: 'BTC', symbol: null }]);
  assert.equal(heldBalances({ wallet: { currency: 'NGN', symbol: '₦', balance: '0.01' } }).length, 1);
  assert.deepEqual(heldBalances({}), []);
});

test('input rules match the server', () => {
  assert.equal(passwordProblem('abcdefg1'), null);
  assert.ok(passwordProblem('abc1'));
  assert.ok(passwordProblem('abcdefgh'));
  assert.ok(passwordProblem(`${'a'.repeat(72)}1`));
  assert.equal(usernameProblem(' Ada_01 '), null);
  assert.ok(usernameProblem('ad'));
  assert.ok(usernameProblem('ada-01'));
  assert.equal(fullNameProblem('Ada  Obi'), null);
  assert.ok(fullNameProblem(' Ada '));
});
