import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatCompactUsd,
  formatSignedPercent,
  formatSpokenChange,
  formatTablePrice,
  matchesQuery,
  mergeMarketCoins,
  parseMarketCoins,
  rankMovers,
  type MarketCoin,
} from './market.ts';

// Run: node --experimental-strip-types --test utils/market.test.ts

const coin = (symbol: string, change24h: number | null, change7d: number | null = null): MarketCoin => ({
  symbol,
  name: symbol,
  logo: null,
  rank: null,
  price: 1,
  change1h: null,
  change24h,
  change7d,
  volume24h: null,
  marketCap: null,
});

test('parseMarketCoins drops unusable rows and repeated symbols', () => {
  const coins = parseMarketCoins([
    {
      symbol: 'BTC',
      baseCoin: 'BTC',
      name: 'Bitcoin',
      price: 67234,
      percent_change_24h: 1.41,
      volume24h: 0,
      cmc_rank: 1,
    },
    { symbol: 'BTC', price: 1 },
    { symbol: 'BAD', price: 0 },
    { price: 5 },
    'nope',
    { symbol: 'eth', price: '3456.5', change24h: '2.34', volume24h: 5e9 },
  ]);
  assert.deepEqual(
    coins.map((c) => c.symbol),
    ['BTC', 'ETH'],
  );
  assert.equal(coins[0].volume24h, null, 'a 0 volume is "not reported", not 0');
  assert.equal(coins[1].price, 3456.5);
  assert.equal(coins[1].change24h, 2.34);
  assert.deepEqual(parseMarketCoins(undefined), []);
});

test('rankMovers sorts gainers and losers per period and skips coins with no change', () => {
  const coins = [
    coin('A', 5, -1),
    coin('B', -7, 20),
    coin('C', null, 3),
    coin('D', 12, null),
    coin('E', 0, 0),
    coin('F', -2, -9),
  ];
  assert.deepEqual(
    rankMovers(coins, 'gainers', '24h').map((c) => c.symbol),
    ['D', 'A'],
  );
  assert.deepEqual(
    rankMovers(coins, 'losers', '24h').map((c) => c.symbol),
    ['B', 'F'],
  );
  assert.deepEqual(
    rankMovers(coins, 'gainers', '7d').map((c) => c.symbol),
    ['B', 'C'],
  );
  assert.deepEqual(
    rankMovers(coins, 'losers', '7d').map((c) => c.symbol),
    ['F', 'A'],
  );
});

test('rankMovers keeps market-cap order for equal changes', () => {
  const coins = [coin('X', 4), coin('Y', 4), coin('Z', 4)];
  assert.deepEqual(
    rankMovers(coins, 'gainers', '24h').map((c) => c.symbol),
    ['X', 'Y', 'Z'],
  );
});

test('mergeMarketCoins skips symbols already present', () => {
  const merged = mergeMarketCoins([coin('A', 1), coin('B', 1)], [coin('B', 9), coin('C', 1)]);
  assert.deepEqual(
    merged.map((c) => c.symbol),
    ['A', 'B', 'C'],
  );
  assert.equal(merged[1].change24h, 1);
});

test('formatTablePrice uses two decimals, significant digits and subscript zeros', () => {
  assert.equal(formatTablePrice(67234.4), '$67,234');
  assert.equal(formatTablePrice(1000), '$1,000');
  assert.equal(formatTablePrice(999.5), '$999.50');
  assert.equal(formatTablePrice(1), '$1.00');
  assert.equal(formatTablePrice(0.45), '$0.45');
  assert.equal(formatTablePrice(0.01234), '$0.01234');
  assert.equal(formatTablePrice(0.0678), '$0.0678');
  assert.equal(formatTablePrice(0.001), '$0.001');
  assert.equal(formatTablePrice(0.00001234), '$0.0₄1234');
  assert.equal(formatTablePrice(0.0002345), '$0.0₃2345');
  assert.equal(formatTablePrice(0.000000000012), '$0.0₁₀12');
  assert.equal(formatTablePrice(0), '–');
});

test('formatSignedPercent signs with a true minus and never shows -0', () => {
  assert.equal(formatSignedPercent(1.414), '+1.41%');
  assert.equal(formatSignedPercent(-0.02), '−0.02%');
  assert.equal(formatSignedPercent(-0.001), '0.00%');
  assert.equal(formatSignedPercent(245.6), '+245.60%');
  assert.equal(formatSignedPercent(12345.67), '+12,346%');
  assert.equal(formatSignedPercent(null), '–');
});

test('formatSpokenChange says the direction in words', () => {
  assert.equal(formatSpokenChange(1.41), 'up 1.41 percent in 24 hours');
  assert.equal(formatSpokenChange(-0.02, '7 days'), 'down 0.02 percent in 7 days');
  assert.equal(formatSpokenChange(null), 'no change reported for 24 hours');
});

test('formatCompactUsd picks one suffix and shows a dash for a missing figure', () => {
  assert.equal(formatCompactUsd(2.41e12), '$2.41T');
  assert.equal(formatCompactUsd(856_210_000), '$856M');
  assert.equal(formatCompactUsd(1_234_000_000), '$1.23B');
  assert.equal(formatCompactUsd(1_200_000_000), '$1.2B');
  assert.equal(formatCompactUsd(643_400), '$643K');
  assert.equal(formatCompactUsd(12_500), '$12.5K');
  assert.equal(formatCompactUsd(999_600), '$1M');
  assert.equal(formatCompactUsd(950), '$950');
  assert.equal(formatCompactUsd(4.5), '$4.5');
  assert.equal(formatCompactUsd(null), '–');
  assert.equal(formatCompactUsd(0), '–');
});

test('matchesQuery matches the name or the ticker', () => {
  const eth: MarketCoin = { ...coin('ETH', 1), name: 'Ethereum' };
  assert.ok(matchesQuery(eth, 'ether'));
  assert.ok(matchesQuery(eth, ' eth '));
  assert.ok(matchesQuery(eth, ''));
  assert.ok(!matchesQuery(eth, 'btc'));
});
