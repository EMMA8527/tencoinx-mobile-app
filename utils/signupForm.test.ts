import assert from 'node:assert/strict';
import test from 'node:test';
import {
  EMPTY_SIGNUP_FORM,
  describeMissing,
  fieldFromServerMessage,
  firstErrorField,
  fullPhoneNumber,
  missingRequiredFields,
  toSignupPayload,
  validateField,
  validateSignup,
  type SignupFormValues,
} from './signupForm.ts';

// Run: node --experimental-strip-types --test utils/signupForm.test.ts

const complete: SignupFormValues = {
  fullName: 'Emma Paul',
  phone: '803 123 4567',
  email: 'emma.paul@gmail.com',
  username: 'emmapaul',
  invitationCode: '',
  password: 'secret123',
  confirmPassword: 'secret123',
  acceptTerms: true,
  acceptPrivacy: true,
};

test('a complete form has no errors and nothing missing', () => {
  assert.deepEqual(validateSignup(complete, '+234'), {});
  assert.deepEqual(missingRequiredFields(complete), []);
});

test('an empty form misses every required field in form order and never lists the optional code', () => {
  assert.deepEqual(missingRequiredFields(EMPTY_SIGNUP_FORM), [
    'fullName',
    'phone',
    'email',
    'username',
    'password',
    'confirmPassword',
    'terms',
    'privacy',
  ]);
});

test('describeMissing reads as a sentence', () => {
  assert.equal(describeMissing([]), '');
  assert.equal(describeMissing(['email']), 'Complete email address to continue.');
  assert.equal(
    describeMissing(['fullName', 'email', 'privacy']),
    'Complete full name, email address and Privacy Policy to continue.',
  );
});

test('full name needs two words because the API takes first and last name', () => {
  assert.match(validateField('fullName', { ...complete, fullName: 'Emma' }, '+234') ?? '', /first and last name/);
  assert.equal(validateField('fullName', { ...complete, fullName: '  Emma   Paul ' }, '+234'), undefined);
  assert.equal(validateField('fullName', { ...complete, fullName: '   ' }, '+234'), 'Enter your full name.');
});

test('a part longer than 100 characters is rejected before the server does it', () => {
  const long = { ...complete, fullName: `Emma ${'P'.repeat(101)}` };
  assert.equal(validateField('fullName', long, '+234'), 'That name is too long.');
});

test('phone: the trunk zero is dropped and the length is checked with the country code', () => {
  assert.equal(fullPhoneNumber('+234', '0803 123 4567'), '+2348031234567');
  assert.equal(fullPhoneNumber('+234', '803-123-4567'), '+2348031234567');
  assert.equal(validateField('phone', { ...complete, phone: '12' }, '+234'), 'Enter a valid phone number for the selected country.');
  assert.equal(validateField('phone', { ...complete, phone: '' }, '+234'), 'Enter your phone number.');
  assert.equal(validateField('phone', { ...complete, phone: '8'.repeat(18) }, '+234'), 'Enter a valid phone number for the selected country.');
});

test('email must be a full address', () => {
  assert.match(validateField('email', { ...complete, email: 'emma.paul@gmail' }, '+234') ?? '', /full email address/);
  assert.equal(validateField('email', { ...complete, email: ' emma@example.com ' }, '+234'), undefined);
});

test('password follows the server rule: 8 to 72, a letter and a number', () => {
  const check = (password: string) => validateField('password', { ...complete, password }, '+234');
  assert.match(check('abc12') ?? '', /at least 8/);
  assert.match(check('abcdefgh') ?? '', /letter and one number/);
  assert.match(check('12345678') ?? '', /letter and one number/);
  assert.match(check(`a1${'x'.repeat(71)}`) ?? '', /at most 72/);
  assert.equal(check('abcdefg1'), undefined);
});

test('confirm password must match', () => {
  assert.match(validateField('confirmPassword', { ...complete, confirmPassword: 'other' }, '+234') ?? '', /don't match/);
});

test('the optional invitation code is only checked when something is typed', () => {
  assert.equal(validateField('invitationCode', { ...complete, invitationCode: '' }, '+234'), undefined);
  assert.match(validateField('invitationCode', { ...complete, invitationCode: 'AB' }, '+234') ?? '', /at least 3/);
  assert.equal(validateField('invitationCode', { ...complete, invitationCode: 'TCX-EMMA24' }, '+234'), undefined);
});

test('both agreements are required and each has its own message', () => {
  const errors = validateSignup({ ...complete, acceptTerms: false, acceptPrivacy: false }, '+234');
  assert.match(errors.terms ?? '', /Terms and Conditions/);
  assert.match(errors.privacy ?? '', /Privacy Policy/);
});

test('firstErrorField follows form order', () => {
  const errors = validateSignup({ ...complete, email: 'nope', password: 'x' }, '+234');
  assert.equal(firstErrorField(errors), 'email');
  assert.equal(firstErrorField({}), undefined);
});

test('server messages are matched to their field', () => {
  assert.equal(fieldFromServerMessage('phone number already registered'), 'phone');
  assert.equal(fieldFromServerMessage('Email already registered'), 'email');
  assert.equal(fieldFromServerMessage('username is taken'), 'username');
  assert.equal(fieldFromServerMessage('Invalid invitation code'), 'invitationCode');
  assert.equal(fieldFromServerMessage('Something went wrong'), null);
});

test('toSignupPayload sends what SignupDto needs and never invents data', () => {
  const payload = toSignupPayload(
    { ...complete, fullName: ' Ada  Grace Okafor ', username: 'AdaO_1', email: ' Ada@Example.com ', invitationCode: ' tcx-1 ' },
    { phonePrefix: '+234', countryId: 'country-ng', pin: '1234', confirmPin: '1234' },
  );
  assert.deepEqual(payload, {
    firstName: 'Ada',
    lastName: 'Grace Okafor',
    email: 'Ada@Example.com',
    phone: '+2348031234567',
    username: 'adao_1',
    password: 'secret123',
    confirmPassword: 'secret123',
    country_id: 'country-ng',
    invitationCode: 'tcx-1',
    pin: '1234',
    confirmPin: '1234',
  });
});
