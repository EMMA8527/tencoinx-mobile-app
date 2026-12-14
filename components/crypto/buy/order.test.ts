import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

// Run: node --experimental-strip-types --test components/crypto/buy/order.test.ts

// The app imports without extensions; Node needs them
registerHooks({
  resolve: (specifier, context, next) =>
    next(/^\.\.?\//.test(specifier) && !specifier.endsWith('.ts') ? `${specifier}.ts` : specifier, context),
});

const {
  ATTEMPT_LIFETIME_MS,
  EMPTY_MEMORY,
  addedCharges,
  amountIssue,
  forgetOrder,
  formatCountdown,
  formatCrypto,
  formatFiat,
  limitText,
  orderPhase,
  parseBuyOrder,
  parseBuyQuote,
  parseListedOrders,
  parseMemory,
  parseOrderStatus,
  priceChange,
  rememberOrder,
  secondsLeft,
  subtractAmounts,
  withStatus,
} = await import('./order.ts');

const NOW = Date.parse('2026-12-14T10:00:00Z');

/** POST /crypto/buy, as toTradeResponse shapes it (crypto.service.ts). */
const answer = {
  reference: 'QDX-1',
  type: 'BUY_CRYPTO',
  status: 'PENDING',
  fiatAmount: '5000.00',
  fiatCurrency: 'NGN',
  fee: '50',
  cryptoAmount: '3.125',
  cryptoCurrency: 'USDT',
  cryptoNetwork: 'TRON',
  rate: null,
  createdAt: '2026-12-14T09:55:00.000Z',
  bankInfo: { accountName: 'Test Collections', accountNumber: '9900112233', name: 'Test Bank', amountExpected: '5053.75', reference: 'PAY-1' },
};

function order(changes: Record<string, unknown> = {}) {
  const parsed = parseBuyOrder({ ...answer, ...changes });
  assert.ok(parsed);
  return parsed;
}
const saved = (changes: Record<string, unknown> = {}, markedSent = false) => ({
  order: order(changes),
  quotedCrypto: '3.125',
  networkName: 'Tron',
  markedSent,
});
const closing = (expiresAt: string) => ({ bankInfo: { ...answer.bankInfo, expiresAt } });

test('an order is read with the exact amount to pay', () => {
  assert.deepEqual(order().payment, {
    kind: 'bank_transfer',
    bankName: 'Test Bank',
    accountNumber: '9900112233',
    accountName: 'Test Collections',
    amount: '5053.75',
    reference: 'PAY-1',
    expiresAt: null,
  });
});

test('half an account is never shown', () => {
  for (const field of ['accountName', 'accountNumber', 'name', 'amountExpected']) {
    assert.equal(order({ bankInfo: { ...answer.bankInfo, [field]: '' } }).payment, null, field);
  }
  assert.equal(order({ bankInfo: { ...answer.bankInfo, amountExpected: '0.00' } }).payment, null);
  assert.equal(order({ bankInfo: { ...answer.bankInfo, amountExpected: '5,053.75' } }).payment, null);
  assert.equal(order({ bankInfo: null }).payment, null);
});

test('an answer that is not an order is refused', () => {
  assert.equal(parseBuyOrder(undefined), null);
  assert.equal(parseBuyOrder([]), null);
  assert.equal(parseBuyOrder({ ...answer, reference: undefined }), null);
  assert.equal(parseBuyOrder({ ...answer, status: 'SOMETHING' }), null);
  assert.equal(parseBuyOrder({ ...answer, fiatAmount: 5000 }), null);
});

test('a quote is read from its exact strings, never the rounded numbers', () => {
  const data = { token: 'USDT', network: 'tron', fiatCurrency: 'NGN', merchantReference: 'm1', cryptoAmount: 3.1, fiatAmountExact: '5000', cryptoAmountExact: '3.12500001' };
  assert.equal(parseBuyQuote(data)?.cryptoAmount, '3.12500001');
  assert.equal(parseBuyQuote({ ...data, cryptoAmountExact: undefined }), null);
  assert.equal(parseBuyQuote({ ...data, cryptoAmountExact: '0' }), null);
});

test('the phase follows the server status', () => {
  assert.equal(orderPhase(saved(), NOW), 'pay');
  assert.equal(orderPhase(saved({}, true), NOW), 'sent');
  assert.equal(orderPhase(saved({ status: 'PROCESSING' }), NOW), 'confirming');
  assert.equal(orderPhase(saved({ status: 'COMPLETED' }), NOW), 'completed');
  assert.equal(orderPhase(saved({ status: 'CANCELLED' }, true), NOW), 'expired');
  assert.equal(orderPhase(saved({ status: 'FAILED' }), NOW), 'failed');
});

test('when the account closes, paying stops even before the server says so', () => {
  assert.equal(orderPhase(saved(closing('2026-12-14T10:00:01Z')), NOW), 'pay');
  assert.equal(orderPhase(saved(closing('2026-12-14T10:00:00Z')), NOW), 'closed');
  assert.equal(orderPhase(saved(closing('2026-12-14T09:00:00Z'), true), NOW), 'closed');
  assert.equal(orderPhase(saved({ ...closing('2026-12-14T09:00:00Z'), status: 'PROCESSING' }), NOW), 'confirming');
});

test('a status only moves forward', () => {
  assert.equal(withStatus(order(), 'processing').status, 'processing');
  assert.equal(withStatus(order({ status: 'PROCESSING' }), 'pending').status, 'processing');
  assert.equal(withStatus(order({ status: 'COMPLETED' }), 'failed').status, 'completed');
  assert.equal(parseOrderStatus(' Processing '), 'processing');
  assert.equal(parseOrderStatus('swap_reversed'), null);
});

test('the countdown', () => {
  assert.equal(secondsLeft(null, NOW), null);
  assert.equal(secondsLeft('not a time', NOW), null);
  assert.equal(secondsLeft('2026-12-14T10:00:00.400Z', NOW), 1);
  assert.equal(secondsLeft('2026-12-14T09:59:00Z', NOW), 0);
  assert.equal(formatCountdown(0), '0:00');
  assert.equal(formatCountdown(1745), '29:05');
  assert.equal(formatCountdown(3729), '1:02:09');
});

test('charges are the exact difference', () => {
  assert.equal(addedCharges(order()), '53.75');
  assert.equal(addedCharges(order({ bankInfo: null })), null);
  assert.equal(subtractAmounts('0.3', '0.1'), '0.2');
  assert.equal(subtractAmounts('900719925474099301.01', '900719925474099300'), '1.01');
  assert.equal(subtractAmounts('5000', '5000.00'), '0.00');
  assert.equal(subtractAmounts('1', '2'), null);
  assert.equal(subtractAmounts('1e3', '2'), null);
});

test('figures are shown in full', () => {
  assert.equal(formatFiat('5053.75', '₦'), '₦5,053.75');
  assert.equal(formatFiat('2000.0', '₦'), '₦2,000.00');
  assert.equal(formatFiat('1000', '₦'), '₦1,000.00');
  assert.equal(formatFiat('10.125', '₦'), '₦10.125');
  assert.equal(formatCrypto('3.12500000', 'USDT'), '3.125 USDT');
  assert.equal(formatCrypto('1200', 'USDT'), '1,200 USDT');
  assert.equal(formatCrypto('0.00001234', 'BTC'), '0.00001234 BTC');
});

test('a changed price is noticed', () => {
  assert.equal(priceChange(saved({ cryptoAmount: '3.1250' })), null);
  assert.equal(priceChange(saved({ cryptoAmount: '3.1' })), 'less');
  assert.equal(priceChange(saved({ cryptoAmount: '3.2' })), 'more');
});

test('limits include both ends', () => {
  assert.equal(amountIssue('', '1000', '5000'), 'empty');
  assert.equal(amountIssue('0.00', null, null), 'empty');
  assert.equal(amountIssue('999.99', '1000', '5000'), 'below');
  assert.equal(amountIssue('1000.', '1000', '5000'), null);
  assert.equal(amountIssue('5000.00', '1000', '5000'), null);
  assert.equal(amountIssue('5000.01', '1000', '5000'), 'above');
  assert.equal(limitText('min', 1000.5), '1000.5');
  assert.equal(limitText('min', 0), null);
  assert.equal(limitText('max', Number.POSITIVE_INFINITY), null);
  // A maximum of 0 refuses every buy, as the server does
  assert.equal(limitText('max', 0), '0');
  assert.equal(amountIssue('1', null, limitText('max', 0)), 'above');
});

test('only buys are read from the trade list', () => {
  const row = { reference: 'QDX-1', type: 'buy', status: 'pending', fiatAmount: '5000.00', fiatCurrency: 'NGN', cryptoAmount: '3.125', cryptoCurrency: 'USDT' };
  assert.deepEqual(parseListedOrders({ items: [row, { ...row, type: 'sell' }, null, { type: 'buy' }] }).map((item) => item.reference), ['QDX-1']);
  assert.deepEqual(parseListedOrders(null), []);
});

test('memory survives a restart', () => {
  const attempt = { idempotencyKey: 'k', token: 'USDT', network: 'tron', networkName: 'Tron', amount: '5000', currency: 'NGN', quotedCrypto: '3.125', startedAt: NOW };
  const memory = { ...rememberOrder(EMPTY_MEMORY, saved(closing('2026-12-14T10:30:00Z'), true)), attempt };
  assert.deepEqual(parseMemory(JSON.stringify(memory), NOW), memory);
  assert.equal(parseMemory(JSON.stringify(memory), NOW + ATTEMPT_LIFETIME_MS + 1).attempt, null);
});

test('damaged memory is dropped', () => {
  for (const stored of [null, '', '{', '[]', 'null', '{"orders":[{"order":{}}],"attempt":7}']) {
    assert.deepEqual(parseMemory(stored, NOW), EMPTY_MEMORY);
  }
});

test('an order is remembered once, newest first', () => {
  const second = { ...saved({ reference: 'QDX-2' }) };
  let memory = rememberOrder(rememberOrder(EMPTY_MEMORY, saved()), second);
  memory = rememberOrder(memory, { ...saved(), markedSent: true });
  assert.deepEqual(memory.orders.map((item) => [item.order.reference, item.markedSent]), [['QDX-2', false], ['QDX-1', true]]);
  assert.deepEqual(forgetOrder(memory, 'QDX-2').orders.map((item) => item.order.reference), ['QDX-1']);
});
