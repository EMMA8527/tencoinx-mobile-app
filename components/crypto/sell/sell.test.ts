import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import type { Sale, SaleState } from './sale';
import type { SaleAttempt } from './saleAttempt';

// Run: node --experimental-strip-types --test components/crypto/sell/sell.test.ts

// The app imports without extensions; Node needs them
registerHooks({
  resolve: (specifier, context, next) =>
    next(/^\.\.?\//.test(specifier) && !specifier.endsWith('.ts') ? `${specifier}.ts` : specifier, context),
});

const { addDecimals, subtractDecimals, percentOf, maxToSell, exactNumber, sellIssue, limitsText } = await import('./sellMath.ts');
const { describeSale, nextCheckMs, readSale, readSales, readSaleState, readSellQuote } = await import('./sale.ts');
const { findAttemptedSale, isSameSale, parseAttempt, readSaleFailure } = await import('./saleAttempt.ts');
const { sellOptions } = await import('./sellOptions.ts');

const refusal = (message: string, status: number) => Object.assign(new Error(message), { status });

test('adds and subtracts 18-decimal amounts exactly', () => {
  assert.equal(addDecimals('0.1', '0.2'), '0.3');
  assert.equal(addDecimals('1.000000000000000001', '2'), '3.000000000000000001');
  assert.equal(subtractDecimals('20.25', '1.1'), '19.15');
  assert.equal(subtractDecimals('1', '1.000000000000000001'), null);
  assert.equal(subtractDecimals('1', 'abc'), null);
  assert.equal(subtractDecimals('5.10', '5.1'), '0');
});

test('Max leaves the network fee and fits a JSON number', () => {
  assert.equal(maxToSell('20.25', '1.1', 6), '19.15');
  assert.equal(maxToSell('1', '1', 6), null);
  assert.equal(maxToSell('1', '2', 6), null);
  assert.equal(maxToSell('1234.567890123456789012', '0', 18), '1234.56789012345');
  assert.equal(maxToSell('0.000000000000000001', '0', 18), '0.000000000000000001');
  assert.equal(percentOf('20.25', 50, 6), '10.125');
  assert.equal(percentOf('0.000001', 25, 6), null);
});

test('Max plus the fee never passes the balance, for random balances', () => {
  let seed = 7;
  const random = (below: number) => (seed = (seed * 48271) % 2147483647) % below;
  for (let i = 0; i < 2000; i += 1) {
    const decimals = [6, 8, 18][random(3)] ?? 6;
    const digits = Array.from({ length: decimals }, () => random(10)).join('');
    const balance = `${random(1_000_000)}.${digits}`;
    const fee = `${random(3)}.${digits.slice(0, 6)}`;
    const max = maxToSell(balance, fee, decimals);
    if (max === null) continue;
    assert.notEqual(exactNumber(max), null, max);
    assert.notEqual(subtractDecimals(balance, addDecimals(max, fee) ?? ''), null, `${balance} ${fee} ${max}`);
  }
});

test('an amount a JSON number cannot hold is refused, never rounded', () => {
  assert.equal(exactNumber('19.15'), 19.15);
  assert.equal(exactNumber('0.00000001'), 1e-8);
  assert.equal(exactNumber('5.'), 5);
  assert.equal(exactNumber('1234.567890123456789'), null);
  assert.equal(exactNumber(''), null);
  assert.equal(exactNumber('-1'), null);
});

test('sellIssue says why, in the order the customer can fix it', () => {
  const rules = {
    symbol: 'USDT', networkName: 'Tron', available: '20.25', fee: '1.1', balanceHidden: false,
    worth: { balance: '20.25', balanceInUsd: '20.25' }, limits: { min: 5, max: 15 },
  };
  assert.equal(sellIssue('', rules), null);
  assert.equal(sellIssue('0.', rules), null);
  assert.equal(sellIssue('10', rules), null);
  assert.match(sellIssue('21', rules) ?? '', /You have 20\.25 USDT/);
  assert.doesNotMatch(sellIssue('21', { ...rules, balanceHidden: true }) ?? '', /20\.25/);
  assert.match(sellIssue('20', rules) ?? '', /1\.1 USDT for the network fee/);
  assert.match(sellIssue('4.99', rules) ?? '', /smallest sale is \$5/);
  assert.match(sellIssue('16', rules) ?? '', /most you can sell at once is \$15/);
  // No price or no fee: the server decides
  assert.equal(sellIssue('1', { ...rules, worth: null }), null);
  assert.equal(sellIssue('20.25', { ...rules, fee: null, worth: null }), null);
  assert.equal(limitsText({ min: 5, max: 5000 }), 'Sell $5 to $5,000 at a time');
  assert.equal(limitsText({ min: 0, max: Infinity }), undefined);
  // A maximum of 0 refuses every sale, as the server does; no price is needed to say so
  const closed = { ...rules, worth: null, limits: { min: 0, max: 0 } };
  assert.match(sellIssue('1', closed) ?? '', /isn't open right now/);
  assert.equal(sellIssue('', closed), null);
  assert.match(limitsText(closed.limits) ?? '', /isn't open right now/);
});

const ALL: Record<SaleState, { status: string; settled: boolean }> = {
  SENDING: { status: 'pending', settled: false },
  CRYPTO_SENT: { status: 'pending', settled: false },
  QUIDAX_RECEIVED: { status: 'pending', settled: false },
  NEEDS_ATTENTION: { status: 'pending', settled: false },
  PAID_OUT: { status: 'success', settled: true },
  FAILED: { status: 'failed', settled: true },
  REFUNDED: { status: 'failed', settled: true },
  UNKNOWN: { status: 'pending', settled: false },
};

test('every server state reads truthfully, and only a server-final one settles', () => {
  for (const [name, expected] of Object.entries(ALL)) {
    const state = readSaleState(name);
    assert.equal(state, name);
    for (const needsReview of [false, true]) {
      const view = describeSale({ state, symbol: 'USDT', needsReview });
      assert.equal(view.status, expected.status, name);
      assert.equal(view.settled, expected.settled, name);
      if (view.status !== 'failed') assert.doesNotMatch(`${view.title} ${view.body}`, /fail|didn't go through/i);
      assert.doesNotMatch(`${view.title} ${view.body}`, /quidax|minute|hour/i);
    }
    assert.equal(nextCheckMs(state, 0) === false, expected.settled, name);
  }
  assert.equal(nextCheckMs(undefined, 0), 10_000);
  assert.equal(nextCheckMs('SENDING', 50), 30_000);
});

test('a state this app does not know is being checked, not failed', () => {
  for (const value of ['SWAPPED', 'paid_out', null, undefined, 4]) assert.equal(readSaleState(value), 'UNKNOWN');
});

test('steps follow the state', () => {
  const steps = (state: SaleState) => describeSale({ state, symbol: 'USDT', needsReview: false }).steps?.map((step) => step.state);
  assert.deepEqual(steps('SENDING'), ['current', 'waiting', 'waiting']);
  assert.deepEqual(steps('CRYPTO_SENT'), ['done', 'current', 'waiting']);
  assert.deepEqual(steps('QUIDAX_RECEIVED'), ['done', 'done', 'current']);
  assert.deepEqual(steps('PAID_OUT'), ['done', 'done', 'done']);
  assert.equal(steps('FAILED'), undefined);
});

const raw = {
  reference: 'QDX-1', saleState: 'SENDING', cryptoCurrency: 'USDT', cryptoNetwork: 'TRON', cryptoAmount: '10',
  fiatAmount: '15947.94', fiatCurrency: 'NGN', sendAmount: '11.1', networkFee: '1.1', needsReview: false,
  bankInfo: { bank_name: 'GTBank', metadata: { account_number: '******6789', account_name: 'EMMA PAUL' } },
};

test('reads a sale, and refuses one without its reference or amount', () => {
  const sale = readSale(raw);
  assert.equal(sale?.paidTo, 'GTBank •• 6789');
  assert.equal(sale?.networkFee, '1.1');
  assert.equal(readSale({ ...raw, reference: '' }), null);
  assert.equal(readSale({ ...raw, cryptoAmount: 10 }), null);
  assert.equal(readSale(null), null);
  assert.throws(() => readSales({ data: [] }));
});

test('a quote for another amount, or without its floor, is not shown', () => {
  const quote = { cryptoAmountExact: '10', fiatAmountExact: '15947.94', fiatCurrency: 'NGN', minFiatAmount: '15708.72', priceTolerancePercent: '1.5' };
  assert.equal(readSellQuote(quote, '10.0')?.minFiatAmount, '15708.72');
  assert.equal(readSellQuote(quote, '11'), null);
  assert.equal(readSellQuote({ ...quote, minFiatAmount: undefined }, '10'), null);
});

const attempt: SaleAttempt = {
  key: 'k1', token: 'USDT', network: 'tron', networkName: 'Tron', amount: '10.0', minFiatAmount: '15708.72',
  payoutAccountId: 'p1', payoutLabel: 'GTBank •• 6789', knownReferences: ['QDX-0'], uncertain: true, sentAt: 1000,
};

test('finds the sale an unanswered try made, and only that one', () => {
  const listed = (over: Record<string, unknown>): Sale[] =>
    readSales({ items: [{ ...raw, network: 'TRON', ...over }] });
  assert.equal(findAttemptedSale(listed({}), attempt)?.reference, 'QDX-1');
  assert.equal(findAttemptedSale(listed({ reference: 'QDX-0' }), attempt), null);
  assert.equal(findAttemptedSale(listed({ cryptoAmount: '10.5' }), attempt), null);
  assert.equal(findAttemptedSale(listed({ network: 'BSC' }), attempt), null);
});

test('no clear answer is never a failure', () => {
  const aborted = Object.assign(new Error('Aborted'), { name: 'AbortError' });
  for (const error of [new TypeError('Failed to fetch'), aborted, refusal('Something went wrong. Please try again.', 500), refusal('x', 504), 'odd']) {
    assert.deepEqual(readSaleFailure(error, null, 0), { kind: 'unknown' });
  }
});

test('the key is dropped only when no sale can exist under it', () => {
  const forget = (error: Error, since: number | null, now = 2000) => {
    const failure = readSaleFailure(error, since, now);
    return failure.kind === 'refused' && failure.forget;
  };
  const pin = refusal('Incorrect transaction PIN', 401);
  const low = refusal('Insufficient balance', 400);
  const ended = refusal('This sale did not go through. Please start a new sale.', 409);
  const nothingDone = Object.assign(refusal('We cannot place this sale right now.', 503), { code: 'NOTHING_DONE' });
  assert.equal(forget(pin, null), true);
  assert.equal(forget(low, null), true);
  assert.equal(forget(nothingDone, null), true);
  // After an unanswered try
  assert.equal(forget(pin, 1000), false);
  assert.equal(forget(refusal('wait', 429), 1000, 1e9), false);
  // It speaks of its own request, however long ago the first one was
  assert.equal(forget(nothingDone, 1000, 1e9), false);
  assert.equal(forget(low, 1000), false, 'the first try may still be running');
  assert.equal(forget(low, 1000, 1000 + 6 * 60_000), true);
  assert.equal(forget(ended, 1000), true);
  const moved = readSaleFailure(refusal('The price moved: this sale would now pay 1.00 NGN', 409), null, 0);
  assert.equal(moved.kind === 'refused' && moved.priceMoved, true);
});

test('an attempt survives storage; a damaged one is dropped', () => {
  assert.deepEqual(parseAttempt(JSON.stringify(attempt)), attempt);
  assert.equal(parseAttempt('{'), null);
  assert.equal(parseAttempt(JSON.stringify({ ...attempt, key: undefined })), null);
  assert.equal(parseAttempt(null), null);
  assert.equal(isSameSale(attempt, { ...attempt, amount: '10' }), true);
  assert.equal(isSameSale(attempt, { ...attempt, amount: '10.1' }), false);
});

test('only balances on networks the platform sells on are offered', () => {
  const coins = [
    { symbol: 'BTC', name: 'Bitcoin', decimals: 8, networks: [{ slug: 'bitcoin', name: 'Bitcoin', balance: '1', available: '1' }] },
    { symbol: 'USDT', name: 'Tether', decimals: 6, networks: [
      { slug: 'tron', name: 'Tron', balance: '5', available: '5' },
      { slug: 'bsc', name: 'BNB Smart Chain', balance: '20.25', available: '20.25' },
      { slug: 'ethereum', name: 'Ethereum', balance: '9', available: '9' },
    ] },
  ];
  const trade = [{ symbol: 'usdt', name: 'Tether', decimals: 6, blockchains: [
    { blockchain: 'TRON', displayName: 'Tron (TRC20)' },
    { blockchain: 'BEP20', displayName: 'BNB Smart Chain' },
  ] }];
  assert.deepEqual(sellOptions(coins, trade).map((o) => [o.id, o.quoteNetwork]), [['USDT:bsc', 'BEP20'], ['USDT:tron', 'TRON']]);
  // All of it on its way out: still listed, after what can be sold now
  const held = coins.map((coin) => ({ ...coin, networks: coin.networks.map((n) => (n.slug === 'bsc' ? { ...n, available: '0' } : n)) }));
  assert.deepEqual(sellOptions(held, trade).map((o) => [o.id, o.balance, o.available]), [['USDT:tron', '5', '5'], ['USDT:bsc', '20.25', '0']]);
});
