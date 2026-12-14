import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDetail } from './detail.ts';
import { explorerLink } from './explorer.ts';
import {
  activeFilterCount,
  buildQuery,
  describeFilters,
  kindFromParam,
  NO_FILTERS,
  statusFromParam,
} from './filters.ts';
import { parseCryptoPage, parseCryptoTx, parseMoneyPage, parseMoneyTx, parseTradePage, parseTradeTx } from './parse.ts';
import { groupByDay, mergePages, toRowModel } from './rows.ts';

// Run: node --import ./components/transaction/register-ts-imports.mjs --test components/transaction/*.test.ts
// The fixtures follow the backend's history items (transaction-history.util.ts, crypto-transaction-history.util.ts,
// CryptoService.getTradeTransactions).

const lagos = { timeZone: 'Africa/Lagos', locale: 'en-US' };

const moneyItem = (over: Record<string, unknown> = {}) => ({
  id: 'm1',
  type: 'WITHDRAW',
  reference: 'WD-0001',
  icon: 'withdraw',
  title: 'Withdrawal',
  sub: 'Via Bank Transfer',
  status: 'COMPLETED',
  statusLabel: 'Completed',
  amountLocal: '5000.00',
  totalAmount: '5050.00',
  formattedAmount: '-₦5,050.00',
  fee: '50.00',
  direction: 'debit',
  currency: 'NGN',
  symbol: '₦',
  date: '2026-12-14T13:12:00.000Z',
  time: '2 hours ago',
  hasReceipt: true,
  ...over,
});

const cryptoItem = (over: Record<string, unknown> = {}) => ({
  id: 'c1',
  reference: 'CW-0001',
  type: 'withdraw',
  txType: 'outgoing',
  title: 'Withdrawal USDT',
  sub: 'To: 0x1234...abcd',
  status: 'completed',
  statusLabel: 'Completed',
  amount: '25.50000000',
  networkFee: '1.00000000',
  platformFee: null,
  direction: 'debit',
  tokenSymbol: 'USDT',
  tokenName: 'Tether',
  blockchain: 'bsc',
  blockchainName: 'BNB Smart Chain',
  contractAddress: null,
  fromAddress: '0xfrom000000000000000000000000000000000001',
  toAddress: '0xto00000000000000000000000000000000000002',
  txHash: '0xabc123abc123abc123abc123abc123abc123abc123abc123abc123abc123abcd',
  hash: '0xabc123abc123abc123abc123abc123abc123abc123abc123abc123abc123abcd',
  explorerUrl: 'https://bscscan.com/tx/0xabc123abc123abc123abc123abc123abc123abc123abc123abc123abc123abcd',
  confirmation: 'Confirmed on-chain',
  confirmed: true,
  confirmedAt: '2026-12-14T13:20:00.000Z',
  note: null,
  createdAt: '2026-12-14T13:12:00.000Z',
  hasReceipt: true,
  ...over,
});

const tradeItem = (over: Record<string, unknown> = {}) => ({
  id: 't1',
  reference: 'BUY-0001',
  type: 'buy',
  title: 'Bought USDT',
  status: 'pending',
  saleState: null,
  cryptoAmount: '3.25000000',
  cryptoCurrency: 'USDT',
  fiatAmount: '5000.00',
  fiatCurrency: 'NGN',
  fee: '25.00000000',
  rate: '1530.00000000',
  cryptoUsdPrice: '1.00010000',
  network: 'BEP20',
  blockchain: 'BEP20',
  toAddress: '0xwallet0000000000000000000000000000000003',
  date: '2026-12-14',
  createdAt: '2026-12-14T09:00:00.000Z',
  ...over,
});

test('parseMoneyTx reads the server item and keeps amounts as strings', () => {
  const tx = parseMoneyTx(moneyItem());
  assert.ok(tx);
  assert.equal(tx.amount, '5000.00');
  assert.equal(tx.totalAmount, '5050.00');
  assert.equal(tx.direction, 'debit');
  assert.equal(tx.createdAt, '2026-12-14T13:12:00.000Z');
});

test('a row without what it needs is dropped and counted, not guessed', () => {
  assert.equal(parseMoneyTx(moneyItem({ reference: undefined })), null);
  assert.equal(parseMoneyTx(moneyItem({ amountLocal: undefined })), null);
  // A date with no time cannot place the row in a day
  assert.equal(parseMoneyTx(moneyItem({ date: '2026-12-14' })), null);
  assert.equal(parseMoneyTx('nope'), null);
  const page = parseMoneyPage({ items: [moneyItem(), { id: 'x' }], total: 2, page: 1, totalPages: 1 });
  assert.equal(page.items.length, 1);
  assert.equal(page.dropped, 1);
});

test('an answer that is not a page is refused loudly', () => {
  assert.throws(() => parseMoneyPage(null), /couldn't read/);
  assert.throws(() => parseCryptoPage({ items: 'x' }), /couldn't read/);
  assert.throws(() => parseTradePage([]), /couldn't read/);
});

test('the money summary is the server numbers; the trade summary is the wallet currency only', () => {
  const money = parseMoneyPage({
    items: [],
    symbol: '₦',
    currency: 'NGN',
    analytics: { totalSent: 100.5, totalReceived: 300, netFlow: 199.5, txCount: 4 },
  });
  assert.equal(money.summary?.totalReceived, 300);
  assert.equal(money.summary?.txCount, 4);
  const trade = parseTradePage({
    items: [],
    analytics: {
      currency: 'NGN',
      byCurrency: { NGN: { sent: '5000.00', received: '1200.50', net: '-3799.50', count: 3 }, GHS: { sent: '1', received: '1', net: '0', count: 1 } },
    },
  });
  assert.deepEqual(trade.summary, { currency: 'NGN', spent: '5000.00', received: '1200.50', count: 3 });
  assert.equal(parseTradePage({ items: [], analytics: { currency: 'USD', byCurrency: {} } }).summary, null);
});

test('crypto and trade rows parse, with the chain name (B96) and a sale state', () => {
  const crypto = parseCryptoTx(cryptoItem());
  assert.equal(crypto?.blockchain, 'bsc');
  assert.equal(crypto?.blockchainName, 'BNB Smart Chain');
  // An older server without blockchainName falls back to the stored text
  assert.equal(parseCryptoTx(cryptoItem({ blockchainName: undefined }))?.blockchainName, 'bsc');
  const sale = parseTradeTx(tradeItem({ type: 'sell', saleState: 'CRYPTO_SENT', status: 'pending' }));
  assert.equal(sale?.side, 'sell');
  assert.equal(sale?.saleState, 'CRYPTO_SENT');
  assert.equal(parseTradeTx(tradeItem({ type: 'swap' })), null);
});

test('mergePages shows a transaction once even when new activity shifts a page', () => {
  const a = parseMoneyTx(moneyItem({ id: 'a' }));
  const b = parseMoneyTx(moneyItem({ id: 'b', reference: 'WD-2' }));
  assert.ok(a && b);
  const merged = mergePages([{ items: [a, b] }, { items: [b, a] }]);
  assert.deepEqual(merged.map((tx) => tx.id), ['a', 'b']);
});

test('rows say what the server said and add the time of day in the zone', () => {
  const tx = parseMoneyTx(moneyItem());
  assert.ok(tx);
  const row = toRowModel(tx, lagos);
  assert.equal(row.amount, '-₦5,050.00');
  assert.equal(row.time, '02:12 PM');
  assert.equal(row.direction, 'out');
  assert.deepEqual(row.status, { label: 'Completed', tone: 'success' });
  const crypto = parseCryptoTx(cryptoItem());
  assert.ok(crypto);
  assert.equal(toRowModel(crypto, lagos).amount, '-25.5 USDT');
  const trade = parseTradeTx(tradeItem());
  assert.ok(trade);
  const tradeRow = toRowModel(trade, lagos);
  assert.equal(tradeRow.amount, '+3.25 USDT');
  assert.equal(tradeRow.direction, 'exchange');
  assert.equal(tradeRow.status.label, 'Waiting for payment');
});

test('groupByDay groups by the device day, keeps the server order and names today and yesterday', () => {
  const txs = [
    moneyItem({ id: '1', reference: 'r1', date: '2026-12-14T13:00:00Z' }),
    moneyItem({ id: '2', reference: 'r2', date: '2026-12-14T08:00:00Z' }),
    // 23:30 UTC is already the next day in Lagos
    moneyItem({ id: '3', reference: 'r3', date: '2026-12-13T23:30:00Z' }),
    moneyItem({ id: '4', reference: 'r4', date: '2026-12-12T10:00:00Z' }),
  ]
    .map(parseMoneyTx)
    .filter((tx): tx is NonNullable<typeof tx> => tx !== null);
  const groups = groupByDay(txs, new Date('2026-12-14T15:00:00Z'), lagos);
  assert.deepEqual(
    groups.map((g) => [g.label, g.rows.map((r) => r.reference)]),
    [
      ['Today', ['r1', 'r2', 'r3']],
      ['Sat, Dec 12', ['r4']],
    ],
  );
});

test('filters become the exact query the server takes, and nothing for "all"', () => {
  assert.deepEqual(buildQuery(NO_FILTERS, 1), { page: 1, limit: 20 });
  assert.deepEqual(buildQuery({ type: 'DEPOSIT', status: 'pending', period: 'month', search: '  ref 12 ' }, 3), {
    page: 3,
    limit: 20,
    type: 'DEPOSIT',
    status: 'pending',
    period: 'month',
    search: 'ref 12',
  });
  assert.equal(activeFilterCount({ type: 'buy', status: null, period: 'year', search: 'x' }), 2);
  assert.equal(describeFilters('trade', { type: 'buy', status: 'completed', period: 'week', search: '' }), 'Buys, Completed, This week');
  assert.equal(describeFilters('money', NO_FILTERS), null);
});

test('links choose a tab and a status only the tab can filter by', () => {
  assert.equal(kindFromParam('fiat'), 'money');
  assert.equal(kindFromParam('trade'), 'trade');
  assert.equal(kindFromParam('crypto'), 'crypto');
  assert.equal(kindFromParam('referral'), 'money');
  assert.equal(kindFromParam(undefined), 'money');
  assert.equal(statusFromParam('crypto', 'pending'), 'pending');
  // Crypto has no cancelled: the server folds it into failed
  assert.equal(statusFromParam('crypto', 'cancelled'), null);
  assert.equal(statusFromParam('money', 'cancelled'), 'cancelled');
  assert.equal(statusFromParam('money', 'bogus'), null);
});

test('the explorer link is the one the server sends, named after its host', () => {
  const hash = '0xabc123abc123abc123abc123abc123abc123abc123abc123abc123abc123abcd';
  const link = (blockchain: string, explorerUrl: string | null) => explorerLink({ blockchain, explorerUrl });
  const bsc = `https://bscscan.com/tx/${hash}`;
  assert.deepEqual(link('bsc', bsc), { url: bsc, name: 'bscscan.com' });
  // A chain this app has never heard of needs no new app
  assert.equal(link('base', `https://basescan.org/tx/${hash}`)?.name, 'basescan.org');
  assert.equal(link('tron', `https://tronscan.org/#/transaction/${hash}`)?.name, 'tronscan.org');
  assert.equal(link('bsc', null), null);
});

test('only a whole https link is opened', () => {
  const link = (explorerUrl: string) => explorerLink({ blockchain: 'bsc', explorerUrl });
  for (const url of ['', 'http://bscscan.com/tx/1', 'javascript:alert(1)', 'bscscan.com/tx/1', 'https://', 'https://user@evil.test/', 'https://localhost/tx/1']) {
    assert.equal(link(url), null, url);
  }
});

test("an older server's Etherscan answer for a chain it did not know is not a link", () => {
  const url = 'https://etherscan.io/tx/0xabc123';
  assert.equal(explorerLink({ blockchain: 'celo', explorerUrl: url }), null);
  assert.equal(explorerLink({ blockchain: 'ethereum', explorerUrl: url })?.name, 'etherscan.io');
});

test('the money detail adds up as the server says and names fee, total and credited', () => {
  const tx = parseMoneyTx(moneyItem());
  assert.ok(tx);
  const detail = buildDetail(tx, lagos);
  assert.equal(detail.kindLabel, 'Withdrawal');
  assert.deepEqual(detail.sections[0].rows, [
    { label: 'Amount', value: '₦5,000.00' },
    { label: 'Fee', value: '₦50.00' },
    { label: 'Total from your wallet', value: '₦5,050.00', emphasis: true },
  ]);
  const deposit = parseMoneyTx(moneyItem({ type: 'DEPOSIT', direction: 'credit', amountLocal: '9950.00', totalAmount: '10000.00', fee: '50.00', formattedAmount: '+₦9,950.00' }));
  assert.ok(deposit);
  const rows = buildDetail(deposit, lagos).sections[0].rows;
  assert.equal(rows[0].value, '₦10,000.00');
  assert.equal(rows[2].value, '₦9,950.00');
  assert.equal(rows[2].label, 'Credited to your wallet');
});

test('a receipt exists only once the transaction succeeded', () => {
  const done = parseMoneyTx(moneyItem());
  const pending = parseMoneyTx(moneyItem({ status: 'PENDING', hasReceipt: false }));
  const failed = parseMoneyTx(moneyItem({ status: 'FAILED', hasReceipt: false }));
  assert.ok(done && pending && failed);
  assert.equal(buildDetail(pending, lagos).receipt, null);
  assert.equal(buildDetail(failed, lagos).receipt, null);
  const receipt = buildDetail(done, lagos).receipt;
  assert.equal(receipt?.reference, 'WD-0001');
  assert.equal(receipt?.status, 'Completed');
  assert.ok(receipt?.rows.some((row) => row.label === 'Reference' && row.value === 'WD-0001'));
  assert.ok(receipt?.rows.every((row) => row.value.length > 0));
});

test('the crypto detail shows the network name, the addresses, the hash and an explorer link', () => {
  const tx = parseCryptoTx(cryptoItem());
  assert.ok(tx);
  const detail = buildDetail(tx, lagos);
  const all = detail.sections.flatMap((s) => s.rows);
  assert.equal(all.find((r) => r.label === 'Network')?.value, 'BNB Smart Chain');
  assert.equal(all.find((r) => r.label === 'Amount')?.value, '25.50000000 USDT');
  assert.equal(all.find((r) => r.label === 'Network fee')?.value, '1.00000000 USDT');
  assert.equal(all.find((r) => r.label === 'Transaction hash')?.copyLabel, 'Copy transaction hash');
  assert.equal(detail.explorer?.name, 'bscscan.com');
  assert.equal(detail.amount, '-25.5 USDT');
});

test('a deposit has no network fee row and a missing address reads as unknown, not empty', () => {
  const tx = parseCryptoTx(cryptoItem({ type: 'deposit', txType: 'incoming', direction: 'credit', fromAddress: null, txHash: null, hash: null, explorerUrl: null }));
  assert.ok(tx);
  const detail = buildDetail(tx, lagos);
  const all = detail.sections.flatMap((s) => s.rows);
  assert.equal(all.some((r) => r.label === 'Network fee'), false);
  assert.equal(all.find((r) => r.label === 'From')?.value, null);
  assert.equal(detail.explorer, null);
});

test('a buy waiting for payment gives the way back to its payment details and no receipt', () => {
  const tx = parseTradeTx(tradeItem());
  assert.ok(tx);
  const detail = buildDetail(tx, lagos);
  assert.equal(detail.awaitingPayment, true);
  assert.equal(detail.receipt, null);
  assert.equal(detail.status.label, 'Waiting for payment');
  assert.equal(detail.steps[1].state, 'current');
  const order = detail.sections[0].rows;
  assert.equal(order[0].value, 'NGN 5,000.00');
  // The server's rate is per USD: it is never shown as the price of a coin
  assert.equal(order.find((r) => r.label === 'Exchange rate')?.value, '1 USD = NGN 1,530.00');
  assert.equal(order.find((r) => r.label === 'USDT price')?.value, '$1.0001');
});

test('a completed sale has a receipt and says what it sold and what it got', () => {
  const tx = parseTradeTx(tradeItem({ type: 'sell', status: 'completed', saleState: 'PAID_OUT', title: 'Sold USDT' }));
  assert.ok(tx);
  const detail = buildDetail(tx, lagos);
  assert.equal(detail.awaitingPayment, false);
  assert.equal(detail.sections[0].rows[0].label, 'You sell');
  assert.equal(detail.sections[0].rows[2].label, 'You receive');
  assert.ok(detail.receipt);
  assert.equal(detail.amount, '-3.25 USDT');
});

test('money taken back is shown only on a withdrawal, and only above zero', () => {
  const takenBack = (over: Record<string, unknown>) => parseMoneyTx(moneyItem(over))?.takenBack;
  assert.equal(takenBack({ recoveredAmount: '5050.00' }), '5050.00');
  assert.equal(takenBack({ recoveredAmount: '0.01' }), '0.01');
  for (const recoveredAmount of [undefined, null, '', '0.00', '0', '-5.00', 'abc', '1e3', {}]) {
    const tx = parseMoneyTx(moneyItem({ recoveredAmount }));
    assert.ok(tx, 'an old server or an odd value never loses the row');
    assert.equal(tx.takenBack, null, String(recoveredAmount));
    assert.equal(buildDetail(tx, lagos).takenBack, null);
    assert.doesNotMatch(toRowModel(tx, lagos).time, /Taken back/);
  }
  assert.equal(takenBack({ type: 'DEPOSIT', recoveredAmount: '5.00' }), null);
});

test('a withdrawal taken back says how much and why, and never to send it again', () => {
  const part = parseMoneyTx(moneyItem({ status: 'FAILED', statusLabel: 'Failed', recoveredAmount: '1234.50' }));
  assert.ok(part);
  const detail = buildDetail(part, lagos);
  assert.equal(detail.takenBack?.amount, '₦1,234.50');
  assert.match(detail.takenBack?.why ?? '', /bank paid this withdrawal after we had returned the money/);
  assert.equal(detail.status.label, 'Failed');
  assert.doesNotMatch(`${detail.status.meaning} ${detail.status.next}`, /try again/i);
  assert.equal(toRowModel(part, lagos).time, '02:12 PM · Taken back ₦1,234.50');

  const all = parseMoneyTx(moneyItem({ recoveredAmount: '5050.00' }));
  assert.ok(all);
  const whole = buildDetail(all, lagos);
  assert.equal(whole.status.label, 'Completed');
  // The receipt is about the payment, which cost the customer once
  assert.ok(whole.receipt);
  assert.ok(!whole.receipt.rows.some((row) => row.label === 'Taken back'));
});
