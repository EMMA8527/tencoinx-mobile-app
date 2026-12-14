import assert from 'node:assert/strict';
import test from 'node:test';
import type { MeResponse } from '@/types/general';
import { internationalDigits, maskPhone, OTHER_COUNTRY, phoneCountries, phoneError, splitPhone } from './phoneNumber.ts';
import { durationText, limitsText, readKycCountries, readTierLimits, thingsToHaveReady } from './serverData.ts';
import { addressErrors, nextStep, readVerification, stepsDone } from './verificationState.ts';
import { readWidgetEvent } from './widgetEvent.ts';

// Run: node --experimental-strip-types --test components/verification/flow/flow.test.ts

const base = {
  id: 'u1', email: 'a@example.com', phone: '2348012345678', firstName: 'Emma', lastName: 'Paul', username: 'emma',
  createdAt: '', accountStatus: 'ACTIVE', fingerprint: false, twoFactorAuth: false, lastActiveAt: '', devices: [],
};
type Profile = MeResponse['profile'] & { address?: string | null; addressDeclaredAt?: string | null };
const profile: Profile = {
  phoneVerified: true, kycLevel: 1, kycStatus: 'PENDING', vipLevel: 0, countryCode: 'NG', currencyCode: 'NGN', state: '--',
  city: '', country: 'Nigeria', avatar: '', defaultCurrency: 'NGN', identityVerified: false, profileUpdated: true,
  pushNotificationEnable: true, emailNotificationEnable: true, transactionNotificationEnable: true, loginNotificationEnable: true,
};
const read = (changes: Partial<Profile> = {}) => readVerification({ ...base, profile: { ...profile, ...changes } });

test('only identityVerified is an approval', () => {
  assert.equal(read({ kycStatus: 'VERIFIED', kycLevel: 2 }).identity, 'unverified');
  assert.equal(read({ identityVerified: true }).identity, 'verified');
});

test('PENDING alone means not started; the processing flag means a check is open', () => {
  assert.equal(read().identity, 'unverified');
  assert.equal(read({ idVerificationIsProcessing: true }).identity, 'checking');
  assert.equal(read({ kycStatus: 'FAILED', reviewMessage: 'Blurred photo' }).identity, 'refused');
  assert.equal(read({ kycStatus: 'FAILED', reviewMessage: 'Blurred photo' }).message, 'Blurred photo');
});

test('the next step follows the order the server needs', () => {
  assert.equal(nextStep(read({ phoneVerified: false })), 'phone');
  assert.equal(nextStep(read()), 'identity');
  assert.equal(nextStep(read({ kycStatus: 'FAILED' })), 'retry-identity');
  assert.equal(nextStep(read({ idVerificationIsProcessing: true, phoneVerified: false })), 'wait');
  assert.equal(nextStep(read({ identityVerified: true })), 'address');
  const done = read({ identityVerified: true, address: '1 Awolowo Road', city: 'Ikeja', state: 'Lagos', addressDeclaredAt: '2026-12-14' });
  assert.equal(nextStep(done), 'none');
  assert.equal(stepsDone(done), 3);
});

test('a sign-up city and state are not a declared address', () => {
  assert.equal(read({ city: 'Ikeja', state: 'Lagos' }).address, null);
});

test('address rules match DeclareAddressDto', () => {
  assert.deepEqual(addressErrors({ address: ' 12  Allen Avenue ', city: 'Ikeja', state: 'Lagos' }), {});
  assert.deepEqual(Object.keys(addressErrors({ address: '1 A', city: '--', state: ' ' })), ['address', 'city', 'state']);
  assert.ok(addressErrors({ address: 'a'.repeat(201), city: 'x', state: 'x' }).address);
});

const countries = phoneCountries([
  { countryCode: 'NG', country: 'Nigeria', phonePrefix: '+234', flag: '' },
  { countryCode: 'GH', country: 'Ghana', phonePrefix: '233', flag: '' },
]);

test('a stored number splits into its country and the rest', () => {
  assert.deepEqual(splitPhone('2348012345678', countries, 'GH'), { country: countries[0], national: '8012345678' });
  assert.deepEqual(splitPhone('447911123456', countries, 'NG'), { country: OTHER_COUNTRY, national: '447911123456' });
  assert.equal(splitPhone(null, countries, 'GH').country, countries[1]);
});

test('the number sent is always international', () => {
  assert.equal(internationalDigits(countries[0], '0803 123 4567'), '23408031234567');
  assert.equal(internationalDigits(countries[0], '+234 803 123 4567'), '2348031234567');
  assert.equal(internationalDigits(OTHER_COUNTRY, '44 7911 123456'), '447911123456');
  assert.ok(phoneError(OTHER_COUNTRY, '08031234567'));
  assert.ok(phoneError(countries[0], ' '));
  assert.equal(phoneError(countries[0], '8031234567'), null);
  assert.equal(maskPhone('2348012345678'), '+234 •••• 5678');
});

test('KYC answers are read defensively', () => {
  const [nigeria] = readKycCountries({ data: [{ code: 'NG', name: 'Nigeria', documentTypes: [{ type: 'NIN', label: 'NIN', requiresIdNumber: true }, { label: 'no type' }] }, 4] });
  assert.equal(nigeria.documents.length, 1);
  assert.deepEqual(thingsToHaveReady(nigeria.documents[0]), ['Your NIN', 'Your face, for a live selfie']);
  assert.deepEqual(readKycCountries(null), []);
  const [tier] = readTierLimits({ data: [{ level: 1, dailyLimitLocal: 50000, monthlyLimitLocal: null }] });
  assert.equal(limitsText(tier, (amount) => `N${amount}.00`), 'Up to N50000 a day');
  assert.equal(limitsText(undefined, (amount) => amount), null);
  assert.equal(durationText('2-5'), 'About 2-5 minutes');
  assert.equal(durationText(''), null);
});

test('widget messages are sorted as before, and never as an approval', () => {
  assert.equal(readWidgetEvent('{"type":"success"}'), 'submitted');
  assert.equal(readWidgetEvent('{"status":true}'), 'submitted');
  assert.equal(readWidgetEvent('{"verification_status":"Completed"}'), 'submitted');
  assert.equal(readWidgetEvent('{"event":"close"}'), 'closed');
  assert.equal(readWidgetEvent('{"type":"error"}'), 'failed');
  assert.equal(readWidgetEvent('{"type":"loading"}'), 'other');
  assert.equal(readWidgetEvent('success'), 'other');
});
