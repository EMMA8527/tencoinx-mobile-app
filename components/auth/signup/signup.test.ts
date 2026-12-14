import assert from 'node:assert/strict';
import test from 'node:test';
import { EMPTY_SIGNUP, fieldError, internationalPhone, isFilledIn, normalizeFullName, passwordRules, signupErrors, type SignupValues } from './signupForm.ts';
import { readAgreementVersions, readSignupReply } from './signupReply.ts';

// Run: node --experimental-strip-types --test components/auth/signup/signup.test.ts

const good: SignupValues = {
  fullName: 'Emma Paul',
  phone: '803 123 4567',
  email: 'emma@example.com',
  invitationCode: '',
  password: 'tencoin2026',
  confirmPassword: 'tencoin2026',
  acceptedTerms: true,
  acceptedPrivacy: true,
};
const errorsWith = (change: Partial<SignupValues>) => signupErrors({ ...good, ...change }, '+234');

test('a complete form has no errors; an empty one names every required field', () => {
  assert.deepEqual(errorsWith({}), {});
  assert.deepEqual(Object.keys(signupErrors(EMPTY_SIGNUP, '+234')), ['fullName', 'phone', 'email', 'password', 'confirmPassword', 'acceptedTerms', 'acceptedPrivacy']);
  assert.equal(isFilledIn(good), true);
  assert.equal(isFilledIn({ ...good, email: ' ' }), false);
  assert.equal(isFilledIn({ ...good, acceptedPrivacy: false }), true);
});

test('full name: two names, no digits, normalised', () => {
  assert.equal(normalizeFullName('  Emma \t Paul '), 'Emma Paul');
  assert.ok(errorsWith({ fullName: 'Emma' }).fullName);
  assert.ok(errorsWith({ fullName: 'Emma 2' }).fullName);
  assert.equal(errorsWith({ fullName: "Ọláyínká O. D'Angelo-Musa" }).fullName, undefined);
});

test('phone: one calling code, however it was typed', () => {
  assert.equal(internationalPhone('+234', '803 123 4567'), '+2348031234567');
  assert.equal(internationalPhone('234', '+234 803 123 4567'), '+2348031234567');
  assert.equal(internationalPhone('+234', '00234 803 123 4567'), '+2348031234567');
  assert.equal(internationalPhone('+234', '0803 123 4567'), '+23408031234567', 'the server drops the trunk 0');
  assert.ok(errorsWith({ phone: '+254 712 345 678' }).phone, 'another country is not glued onto this one');
  assert.ok(errorsWith({ phone: '803' }).phone);
});

test('email, invitation code and password rules', () => {
  assert.ok(errorsWith({ email: 'emma.paul@gmail' }).email);
  assert.equal(errorsWith({ email: ' emma@mail.example.ng ' }).email, undefined);
  assert.ok(errorsWith({ invitationCode: 'AB' }).invitationCode);
  assert.deepEqual(passwordRules('abc1').map((rule) => rule.met), [false, true, true]);
  assert.ok(errorsWith({ password: 'a1'.repeat(37) }).password);
  assert.ok(fieldError('confirmPassword', { ...good, confirmPassword: 'tencoin2025' }, '+234'));
});

test('replies: created only with the user in it', () => {
  assert.deepEqual(readSignupReply(201, { message: 'ok', user: { id: 'u1' } }), { kind: 'created' });
  assert.deepEqual(readSignupReply(200, {}), { kind: 'unknown' });
});

test('replies: duplicates and validation land on their fields', () => {
  assert.deepEqual(readSignupReply(409, { message: 'email already registered' }), { kind: 'fields', errors: { email: 'Email already registered.' }, message: undefined });
  assert.deepEqual(readSignupReply(409, { message: 'phone number already registered' }), { kind: 'fields', errors: { phone: 'Phone number already registered.' }, message: undefined });
  const reply = readSignupReply(422, { message: ['email must be an email', 'This phone number should have 10 digits after +234', 'pins do not match'] });
  assert.deepEqual(reply, {
    kind: 'fields',
    errors: { email: 'Enter a full email address, like emma@example.com.', phone: 'This phone number should have 10 digits after +234.' },
    message: 'Pins do not match.',
  });
  const name = readSignupReply(422, { message: ['Full name: write each name in one alphabet'] });
  assert.ok(name.kind === 'fields' && name.errors.fullName);
});

test('replies: new agreement versions, throttling, and answers that prove nothing', () => {
  assert.equal(readSignupReply(422, { message: 'The Terms and Conditions or Privacy Policy have been updated. Refresh to load the current versions, then accept them to continue.' }).kind, 'agreements');
  assert.deepEqual(readSignupReply(429, { message: 'Too many requests. Please wait a moment and try again.' }), { kind: 'refused', message: 'Too many requests. Please wait a moment and try again.' });
  assert.equal(readSignupReply(503, { message: 'We could not create your account just now. Please try again.' }).kind, 'refused');
  assert.equal(readSignupReply(503, {}).kind, 'unknown');
  assert.equal(readSignupReply(500, { message: 'Something went wrong. Please try again.' }).kind, 'unknown');
  assert.equal(readSignupReply(403, null).kind, 'refused');
});

test('agreement versions come whole from the server or not at all', () => {
  assert.deepEqual(readAgreementVersions({ termsVersion: 'v1', privacyVersion: 'v2', tradingEnabled: true }), { termsVersion: 'v1', privacyVersion: 'v2' });
  assert.equal(readAgreementVersions({ termsVersion: 'v1' }), null);
  assert.equal(readAgreementVersions({ termsVersion: '', privacyVersion: 'v2' }), null);
  assert.equal(readAgreementVersions(undefined), null);
});
