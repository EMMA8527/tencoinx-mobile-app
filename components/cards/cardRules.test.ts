import assert from 'node:assert/strict';
import test from 'node:test';
import {
  actionAvailability,
  cardStatusWords,
  checkFundingAmount,
  clampIndex,
  firstInvalid,
  indexAtOffset,
  manageAvailability,
  nationalDigits,
  nationalNumberOf,
  readHolderName,
  readSavedAddress,
  reconcileNetwork,
  requestStatusWords,
  validateDeliveryForm,
  type AmountOrder,
  type DeliveryForm,
} from './cardRules.ts';
import { compareAmounts } from '../ui/amountText.ts';
import type { DeliveryCountry, Money, NetworkOption } from './types.ts';

// Run: node --experimental-strip-types --test components/cards/cardRules.test.ts

const order: AmountOrder = compareAmounts;

const usd = (amount: string): Money => ({ amount, currency: 'USD' });

test('a frozen card turns off Fund, Withdraw and Copy and keeps Freeze', () => {
  const context = { card: { status: 'frozen' as const }, offline: false, verified: true, balance: '420.00' };
  for (const action of ['fund', 'withdraw', 'copy'] as const) {
    const result = actionAvailability(action, context);
    assert.equal(result.enabled, false);
  }
  assert.deepEqual(actionAvailability('freeze', context), { enabled: true });
});

test('offline outranks every other reason, and says so', () => {
  const context = { card: { status: 'frozen' as const }, offline: true, verified: false, balance: '0.00' };
  for (const action of ['fund', 'withdraw', 'freeze', 'copy'] as const) {
    assert.deepEqual(actionAvailability(action, context), { enabled: false, reason: "You're offline." });
  }
});

test('Fund needs a verified user, Withdraw needs money on the card, an unknown balance blocks nothing', () => {
  const active = { status: 'active' as const };
  assert.deepEqual(actionAvailability('fund', { card: active, offline: false, verified: false, balance: '5.00' }), {
    enabled: false,
    reason: 'Verify your identity to fund a card.',
  });
  assert.deepEqual(actionAvailability('withdraw', { card: active, offline: false, verified: true, balance: '0.00' }), {
    enabled: false,
    reason: 'Nothing to withdraw yet.',
  });
  assert.deepEqual(actionAvailability('withdraw', { card: active, offline: false, verified: true, balance: '0.01' }), { enabled: true });
  assert.deepEqual(actionAvailability('withdraw', { card: active, offline: false, verified: true, balance: null }), { enabled: true });
});

test('Card PIN is for physical cards only; the row stays and says why', () => {
  assert.deepEqual(manageAvailability('pin', { kind: 'virtual', offline: false }), { enabled: false, reason: 'Physical cards only.' });
  assert.deepEqual(manageAvailability('pin', { kind: 'physical', offline: false }), { enabled: true });
  assert.deepEqual(manageAvailability('details', { kind: 'virtual', offline: true }), { enabled: false, reason: "You're offline." });
});

test('status words are exhaustive and a frozen card is neutral, not a warning', () => {
  assert.deepEqual(cardStatusWords('frozen'), { label: 'Frozen', tone: 'neutral' });
  assert.deepEqual(cardStatusWords('active'), { label: 'Active', tone: 'success' });
  assert.deepEqual(requestStatusWords('on_its_way'), { label: 'On its way', tone: 'warning' });
  assert.deepEqual(requestStatusWords('declined'), { label: 'Declined', tone: 'danger' });
});

test('clampIndex keeps the carousel inside the list', () => {
  assert.equal(clampIndex(3, 2), 1);
  assert.equal(clampIndex(-1, 2), 0);
  assert.equal(clampIndex(1, 0), 0);
});

test('the carousel settles on the nearest card, and on the last one at the end of the list', () => {
  // 329 wide cards with a 12 gap: a snap every 341 points, on a 393 point screen
  assert.equal(indexAtOffset(0, 341, 3, 1023, 393), 0);
  assert.equal(indexAtOffset(170, 341, 3, 1023, 393), 0);
  assert.equal(indexAtOffset(171, 341, 3, 1023, 393), 1);
  // Two cards: the list ends at 297, short of the second snap point at 341
  assert.equal(indexAtOffset(297, 341, 2, 690, 393), 1);
  assert.equal(indexAtOffset(0, 341, 0, 0, 393), 0);
});

const networks: NetworkOption[] = [
  { id: 'visa', name: 'Visa', unavailableReason: null },
  { id: 'verve', name: 'Verve', unavailableReason: 'Not available for USD cards' },
  { id: 'mastercard', name: 'Mastercard', unavailableReason: null },
];

test('the chosen network stays while it can be chosen', () => {
  assert.deepEqual(reconcileNetwork(networks, 'mastercard'), { id: 'mastercard', moved: false });
});

test('an unavailable choice moves to the first available network and says it moved', () => {
  assert.deepEqual(reconcileNetwork(networks, 'verve'), { id: 'visa', moved: true });
  assert.deepEqual(reconcileNetwork(networks, 'gone'), { id: 'visa', moved: true });
});

test('with nothing chosen yet the first available is picked quietly; with none available nothing is', () => {
  assert.deepEqual(reconcileNetwork(networks, null), { id: 'visa', moved: false });
  assert.deepEqual(reconcileNetwork([networks[1] as NetworkOption], 'verve'), { id: null, moved: false });
});

const rules = { min: usd('5.00'), max: usd('2000.00'), available: usd('1250.00') };

test('funding: empty, zero and below the minimum', () => {
  assert.deepEqual(checkFundingAmount('', 'USD', rules, order), { kind: 'empty' });
  assert.deepEqual(checkFundingAmount('0.00', 'USD', rules, order), { kind: 'empty' });
  assert.deepEqual(checkFundingAmount('4.99', 'USD', rules, order), { kind: 'below_min', min: rules.min });
  assert.equal(checkFundingAmount('5', 'USD', rules, order), null);
});

test('funding: the balance is named before the maximum, and the edge is allowed', () => {
  assert.deepEqual(checkFundingAmount('1250.01', 'USD', rules, order), { kind: 'above_balance', available: rules.available });
  assert.equal(checkFundingAmount('1250.00', 'USD', rules, order), null);
  const rich = { ...rules, available: usd('9000.00') };
  assert.deepEqual(checkFundingAmount('2000.01', 'USD', rich, order), { kind: 'above_max', max: rich.max });
});

test('funding: amounts compare as strings, with no float rounding', () => {
  const tight = { min: usd('0.10'), max: usd('1000.00'), available: usd('0.30') };
  assert.equal(checkFundingAmount('0.30', 'USD', tight, order), null);
  assert.deepEqual(checkFundingAmount('0.3000001', 'USD', tight, order), { kind: 'above_balance', available: tight.available });
});

test('funding: a bound in another currency is skipped, never compared', () => {
  const mixed = { min: usd('5.00'), max: usd('2000.00'), available: { amount: '10.00', currency: 'NGN' } };
  assert.equal(checkFundingAmount('1500', 'USD', mixed, order), null);
});

const nigeria: DeliveryCountry = {
  code: 'NG',
  name: 'Nigeria',
  dialCode: '+234',
  flag: '',
  nationalNumberLength: 10,
  deliveryTime: '2 to 5 business days within Nigeria',
  unavailableReason: null,
  states: [{ name: 'Lagos', cities: ['Ikeja'] }],
};
const complete: DeliveryForm = { phone: '812 345 6789', countryCode: 'NG', state: 'Lagos', city: 'Ikeja', street: 'Plot 12, Allen Avenue, Ikeja' };

test('a complete address has no errors', () => {
  assert.deepEqual(validateDeliveryForm(complete, nigeria), {});
  assert.equal(firstInvalid({}), null);
});

test('the three errors of the design, with the country\'s own figures', () => {
  const errors = validateDeliveryForm({ ...complete, phone: '812 345 67', city: null, street: 'Plot 12' }, nigeria);
  assert.equal(errors.phone, 'Enter all 10 digits after +234.');
  assert.equal(errors.city, 'Choose a city or LGA in Lagos.');
  assert.equal(errors.street, 'Add the street and area so the courier can find you.');
  assert.equal(errors.state, undefined);
  assert.equal(firstInvalid(errors), 'phone');
});

test('a leading zero and spaces are fine in a phone number, letters are not', () => {
  assert.equal(nationalDigits('0812 345-6789'), '8123456789');
  assert.equal(nationalDigits('81234abc'), null);
  assert.equal(validateDeliveryForm({ ...complete, phone: '0812 345 6789' }, nigeria).phone, undefined);
  assert.equal(validateDeliveryForm({ ...complete, phone: '81234abc' }, nigeria).phone, 'Use digits only.');
  assert.equal(validateDeliveryForm({ ...complete, phone: '  ' }, nigeria).phone, 'Enter your phone number.');
});

test('no country, or a country the issuer does not serve, blocks the form with a reason', () => {
  assert.equal(validateDeliveryForm(complete, null).country, 'Choose a country.');
  const blocked = { ...nigeria, unavailableReason: 'We do not deliver here yet' };
  assert.equal(validateDeliveryForm(complete, blocked).country, 'We do not deliver here yet');
});

test('a missing state asks for the state before the city', () => {
  const errors = validateDeliveryForm({ ...complete, state: null, city: null }, nigeria);
  assert.equal(errors.state, 'Choose a state in Nigeria.');
  assert.equal(errors.city, undefined);
});

test('the street has a floor and a ceiling', () => {
  assert.equal(validateDeliveryForm({ ...complete, street: 'x'.repeat(201) }, nigeria).street, 'Use 200 characters or fewer.');
  assert.equal(validateDeliveryForm({ ...complete, street: '   ' }, nigeria).street, 'Add the street and area so the courier can find you.');
});

test('the saved phone is offered only when it fits the country', () => {
  assert.equal(nationalNumberOf('2348123456789', '+234', 10), '8123456789');
  assert.equal(nationalNumberOf('08123456789', '+234', 10), '8123456789');
  assert.equal(nationalNumberOf('14155550123', '+234', 10), null);
});

test('the holder name is the verified name, then the typed one, never a split', () => {
  assert.equal(readHolderName({ verifiedName: 'Emma Paul', fullName: 'Emma P' }), 'Emma Paul');
  assert.equal(readHolderName({ verifiedName: null, fullName: 'Emma Paul' }), 'Emma Paul');
  assert.equal(readHolderName({ firstName: 'Emma', lastName: 'Paul' }), '');
  assert.equal(readHolderName(null), '');
});

test('a saved address counts only when the user declared it', () => {
  const profile = { address: '12 Allen Avenue', city: 'Ikeja', state: 'Lagos', country: 'Nigeria' };
  assert.equal(readSavedAddress({ profile: { ...profile, addressDeclaredAt: null } }), null);
  assert.equal(readSavedAddress({ profile: { ...profile, state: '--', addressDeclaredAt: null } }), null);
  assert.deepEqual(readSavedAddress({ profile: { ...profile, addressDeclaredAt: '2026-12-01T10:00:00Z' } }), {
    country: 'Nigeria',
    state: 'Lagos',
    city: 'Ikeja',
    street: '12 Allen Avenue',
  });
  assert.equal(readSavedAddress({ profile: { addressDeclaredAt: '2026-12-01T10:00:00Z', address: '', city: 'x', state: 'y' } }), null);
  assert.equal(readSavedAddress(undefined), null);
});
