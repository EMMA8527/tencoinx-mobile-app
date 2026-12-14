import assert from 'node:assert/strict';
import test from 'node:test';
import {
  amountIssue,
  approxUsd,
  availableText,
  brokenUsdLimit,
  compareDecimals,
  feeIssue,
  formatCoinAmount,
  isPlainDecimal,
  normalizeAmount,
  outgoingNote,
  readSendQuote,
} from './transferMath.ts';

// Run: node --experimental-strip-types --test components/crypto/transfer/transferMath.test.ts

test('only plain decimals are read', () => {
  for (const good of ['0', '12', '0.5', '12.', '1234567890.123456789012345678']) assert.equal(isPlainDecimal(good), true);
  for (const bad of ['', '.', '.5', '-1', '1e-8', '0x10', '1,000', 'NaN']) assert.equal(isPlainDecimal(bad), false);
});

test('an 18-decimal balance is shown to the last digit', () => {
  assert.equal(formatCoinAmount('1234567.123456789012345678'), '1,234,567.123456789012345678');
  assert.equal(formatCoinAmount('0.000000000000000001'), '0.000000000000000001');
  assert.equal(formatCoinAmount('1500.5000'), '1,500.5');
  assert.equal(formatCoinAmount('0.000'), '0');
  assert.equal(formatCoinAmount('007'), '7');
  assert.equal(formatCoinAmount('not a number'), 'not a number');
});

test('one amount has one spelling', () => {
  for (const text of ['1500.5', '1500.50', '01500.500']) assert.equal(normalizeAmount(text), '1500.5');
  assert.equal(normalizeAmount('12.'), '12');
});

test('the dollar value follows the server\'s own price, rounded down', () => {
  const btc = { balance: '0.15650000', balanceInUsd: '10520.40' };
  assert.equal(approxUsd('0.1565', btc), '10,520.40');
  assert.equal(approxUsd('0.07825', btc), '5,260.20');
  assert.equal(approxUsd('0.000000000000000001', btc), '0.00');
  assert.equal(approxUsd('3.339', { balance: '20.25', balanceInUsd: '20.25' }), '3.33');
});

test('no price means no value, never a guess', () => {
  assert.equal(approxUsd('1', { balance: '5', balanceInUsd: '0' }), null);
  assert.equal(approxUsd('1', { balance: '0', balanceInUsd: '0' }), null);
  assert.equal(approxUsd('', { balance: '5', balanceInUsd: '5' }), null);
  assert.equal(brokenUsdLimit('1000000', { balance: '5', balanceInUsd: '0' }, { min: 1, max: 10 }), null);
});

test('limits are exact at the edge', () => {
  const usdt = { balance: '60000.000000000000000001', balanceInUsd: '60000.000000000000000001' };
  const limits = { min: 1, max: 50000 };
  assert.equal(brokenUsdLimit('1', usdt, limits), null);
  assert.equal(brokenUsdLimit('0.999999999999999999', usdt, limits), 'below-min');
  assert.equal(brokenUsdLimit('50000', usdt, limits), null);
  assert.equal(brokenUsdLimit('50000.000000000000000001', usdt, limits), 'above-max');
  assert.equal(brokenUsdLimit('2.49', usdt, { min: 2.5, max: 50000 }), 'below-min');
});

test('limits that have not loaded block nothing', () => {
  const usdt = { balance: '10', balanceInUsd: '10' };
  assert.equal(brokenUsdLimit('0.01', usdt, { min: 0, max: Number.POSITIVE_INFINITY }), null);
});

test('a maximum of 0 is a limit, a minimum of 0 is none', () => {
  const usdt = { balance: '10', balanceInUsd: '10' };
  assert.equal(brokenUsdLimit('0.01', usdt, { min: 0, max: 0 }), 'above-max');
  assert.equal(brokenUsdLimit('0.01', usdt, { min: 0, max: 5 }), null);
});

test('comparison holds to the 18th decimal', () => {
  assert.equal(compareDecimals('1.000000000000000001', '1'), 1);
  assert.equal(compareDecimals('1.50', '1.5'), 0);
  assert.equal(compareDecimals('9007199254740993', '9007199254740992'), 1);
  assert.equal(compareDecimals('', '1'), null);
});

const rules = {
  symbol: 'USDT',
  networkName: 'Tron',
  available: '120.5',
  worth: { balance: '120.5', balanceInUsd: '120.5' },
  limits: { min: 1, max: 100 },
};

test('an amount is checked against the balance, then the limits', () => {
  assert.equal(amountIssue('', rules), null);
  assert.equal(amountIssue('0.', rules), null);
  assert.equal(amountIssue('50', rules), null);
  assert.equal(amountIssue('120.500000000000000001', rules), 'You have 120.5 USDT available on Tron.');
  assert.equal(amountIssue('121', { ...rules, balanceHidden: true }), 'This is more than your available USDT on Tron.');
  assert.equal(amountIssue('0.4', rules), 'The smallest send is $1. This is about $0.40.');
  assert.equal(amountIssue('110', rules), 'The most you can send at once is $100. This is about $110.00.');
  assert.equal(amountIssue('0.4', { ...rules, worth: null }), null);
  const closed = { ...rules, worth: null, limits: { min: 0, max: 0 } };
  assert.equal(amountIssue('1', closed), "Sending crypto isn't open right now. Try again later.");
  assert.equal(amountIssue('', closed), null);
});

test('what is on its way out is said, exactly, and only when there is some', () => {
  const coin = { symbol: 'USDT', networkName: 'Tron', balanceHidden: false };
  const note = (balance: string, available: string, hidden = false) =>
    outgoingNote({ balance, available }, { ...coin, balanceHidden: hidden });
  assert.equal(note('20.25', '15'), "5.25 USDT is on its way out, so it isn't counted here.");
  assert.equal(note('3.000000000000000001', '3'), "0.000000000000000001 USDT is on its way out, so it isn't counted here.");
  assert.equal(note('1250', '0.5'), "1,249.5 USDT is on its way out, so it isn't counted here.");
  assert.equal(note('5', '0.00'), 'All your USDT on Tron is on its way out.');
  assert.equal(note('20.25', '15', true), "Some of your USDT on Tron is on its way out, so it isn't counted here.");
  for (const [balance, available] of [['5', '5.00'], ['5', '6'], ['0', '0'], ['x', '1']] as const) assert.equal(note(balance, available), null);
  assert.equal(availableText({ balance: '20.25', available: '15' }, 'USDT', false), 'Available 15 USDT, 5.25 on its way out');
  assert.equal(availableText({ balance: '5', available: '5' }, 'USDT', false), 'Available 5 USDT');
  assert.equal(availableText({ balance: '20.25', available: '15' }, 'USDT', true), 'Available •••• USDT');
});

const answer = { fee: 1, feeExact: '1.2', feeToken: 'USDT', feeInUsdExact: '1.2', receiveAmountExact: '48.8' };

test('the estimate is read from its exact strings, or not at all', () => {
  assert.deepEqual(readSendQuote(answer), { fee: '1.2', feeToken: 'USDT', feeInUsd: '1.2', receives: '48.8' });
  assert.equal(readSendQuote({ ...answer, feeExact: undefined }), null);
  assert.equal(readSendQuote({ ...answer, feeExact: '1e-8' }), null);
  assert.equal(readSendQuote({ fee: 1.2, feeToken: 'USDT', receiveAmount: 48.8 }), null);
  assert.equal(readSendQuote(null), null);
});

test('a fee that eats the amount blocks; a fee in another coin only warns', () => {
  const quote = { fee: '1.2', feeToken: 'USDT', feeInUsd: '1.2', receives: '48.8' };
  const context = { symbol: 'USDT', networkName: 'Tron', feeTokenAvailable: '0' };
  assert.equal(feeIssue(quote, context), null);
  assert.equal(feeIssue({ ...quote, receives: '0' }, context)?.kind, 'error');
  assert.equal(feeIssue({ ...quote, feeToken: 'TRX', receives: '50' }, context)?.kind, 'warning');
  assert.equal(feeIssue({ ...quote, feeToken: 'TRX', receives: '50' }, { ...context, feeTokenAvailable: '1.2' }), null);
});
