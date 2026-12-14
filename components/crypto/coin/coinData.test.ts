import assert from 'node:assert/strict';
import test from 'node:test';
import { findTickerRow, formatDetailPrice, readCoinActivity, readSupply } from './coinData.ts';

// Run: node --experimental-strip-types --test components/crypto/coin/coinData.test.ts

const ticker = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  symbol: 'BTC',
  baseCoin: 'BTC',
  name: 'Bitcoin',
  price: 67234,
  percent_change_24h: 1.41,
  percent_change_7d: 3.2,
  volume24h: 28.4e9,
  marketCap: 1.3e12,
  circulatingSupply: 19_600_000,
  maxSupply: 21_000_000,
  ...overrides,
});

test('readSupply reads the supply figures and treats 0, junk or a missing field as not reported', () => {
  assert.deepEqual(readSupply(ticker()), { circulatingSupply: 19_600_000, maxSupply: 21_000_000 });
  assert.deepEqual(readSupply(ticker({ maxSupply: null, circulatingSupply: 0 })), {
    circulatingSupply: null,
    maxSupply: null,
  });
  assert.deepEqual(readSupply({}), { circulatingSupply: null, maxSupply: null });
  assert.deepEqual(readSupply(null), { circulatingSupply: null, maxSupply: null });
});

test('findTickerRow matches symbol, base coin or CoinMarketCap id, case-insensitively', () => {
  const rows = [ticker(), ticker({ id: 2, symbol: 'ETH', baseCoin: 'ETH', name: 'Ethereum', price: 3456 })];
  assert.equal((findTickerRow(rows, 'eth') as { name: string }).name, 'Ethereum');
  assert.equal((findTickerRow(rows, '1') as { symbol: string }).symbol, 'BTC');
  assert.equal(findTickerRow(rows, 'DOGE'), null);
  assert.equal(findTickerRow('nope', 'BTC'), null);
});

test('formatDetailPrice keeps sub-dollar prices from rounding to zero', () => {
  assert.equal(formatDetailPrice(67234), '$67,234.00');
  assert.equal(formatDetailPrice(1), '$1.00');
  assert.equal(formatDetailPrice(0.52), '$0.5200');
  assert.equal(formatDetailPrice(0.00001234), '$0.00001234');
  assert.equal(formatDetailPrice(0), '–');
  assert.equal(formatDetailPrice(Number.NaN), '–');
});

test('readCoinActivity keeps the server wording, maps tone and direction, and fills the detail params', () => {
  const rows = readCoinActivity([
    {
      id: 'a1',
      refId: 'ref-1',
      title: 'Received BTC',
      formattedAmount: '+0.5 BTC',
      time: '2 hours ago',
      status: 'completed',
      statusLabel: 'Completed',
      txType: 'incoming',
      tokenSymbol: 'BTC',
      hash: '0xabc',
      blockchain: 'bitcoin',
    },
    { id: 'a2', title: 'Withdrawal BTC', formattedAmount: '-0.1 BTC', status: 'processing', txType: 'outgoing' },
    { id: 'a3', title: 'Sent BTC', formattedAmount: '-1 BTC', status: 'failed', statusLabel: 'Failed', txType: 'outgoing' },
    { id: 'broken', title: 'No amount' },
  ]);
  assert.equal(rows.length, 3);
  assert.deepEqual([rows[0].direction, rows[0].tone, rows[0].amount], ['in', 'success', '+0.5 BTC']);
  assert.equal(rows[0].params.refId, 'ref-1');
  assert.equal(rows[0].params.txHash, '0xabc');
  assert.equal(rows[0].params.network, 'bitcoin');
  assert.deepEqual([rows[1].direction, rows[1].tone, rows[1].statusLabel], ['out', 'warning', 'Pending']);
  assert.equal(rows[1].params.refId, 'a2');
  assert.equal(rows[2].tone, 'danger');
  assert.equal(readCoinActivity(null).length, 0);
});

