import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildHoldings,
  assetValueUsd,
  countUnpriced,
  findWalletAsset,
  isUnpriced,
  matchesHolding,
  networkHoldings,
  sameCoin,
  stripTestPrefix,
  unpricedNote,
} from './holdings.ts';
import type { CryptoWalletAsset } from '../../types/crypto.ts';
import type { MarketCoin } from '../../utils/market.ts';

// Run: node --experimental-strip-types --test components/assets/holdings.test.ts

const asset = (tokenSymbol: string, balance: string, balanceInUsd: string, tokenName = tokenSymbol): CryptoWalletAsset => ({
  tokenName,
  tokenSymbol,
  balance,
  balanceInUsd,
});

const coin = (symbol: string, price: number, change24h: number | null): MarketCoin => ({
  symbol,
  name: symbol,
  logo: null,
  rank: null,
  price,
  change1h: null,
  change24h,
  change7d: null,
  volume24h: null,
  marketCap: null,
});

test('stripTestPrefix drops one leading R and leaves plain tickers alone', () => {
  assert.equal(stripTestPrefix('RBTC'), 'BTC');
  assert.equal(stripTestPrefix('btc'), 'BTC');
  assert.equal(stripTestPrefix('R'), 'R');
});

test('sameCoin matches the exact ticker and the test-network prefix, nothing else', () => {
  assert.equal(sameCoin('BTC', 'btc'), true);
  assert.equal(sameCoin('RBTC', 'BTC'), true);
  assert.equal(sameCoin('ETH', 'BTC'), false);
});

test('isUnpriced: a held coin worth 0 with no market price is unpriced', () => {
  assert.equal(isUnpriced(2, 0, null), true);
});

test('isUnpriced: dust under half a cent is priced, not missing', () => {
  assert.equal(isUnpriced(0.00000001, 0, 67000), false);
  assert.equal(isUnpriced(0.001, 0, 67000), true);
});

test('isUnpriced: a value from the server, or nothing held, is never unpriced', () => {
  assert.equal(isUnpriced(1, 3456, 3456), false);
  assert.equal(isUnpriced(0, 0, null), false);
});

test('the server says whether a coin has a price; an older one leaves it to be read off the value', () => {
  const held = asset('MOON', '5000', '0');
  assert.equal(assetValueUsd({ ...held, hasPrice: false }, 2), null);
  // Priced, and really worth under a cent
  assert.equal(assetValueUsd({ ...held, hasPrice: true }, null), 0);
  assert.equal(assetValueUsd(held, null), null);
  assert.equal(assetValueUsd(asset('MOON', '0.0001', '0.00'), 2), 0);
  assert.equal(assetValueUsd(asset('USDT', '5', '5.00'), null), 5);
  // An empty wallet is worth nothing whatever the price
  assert.equal(assetValueUsd({ ...asset('MOON', '0', '0'), hasPrice: false }, null), 0);
});

test('a total says how many coins it leaves out', () => {
  assert.equal(unpricedNote(0), null);
  assert.match(unpricedNote(1) ?? '', /^1 coin has no price yet/);
  assert.match(unpricedNote(3) ?? '', /^3 coins have no price yet/);
});

test('buildHoldings values, sorts and marks unpriced coins; zero balances are dropped', () => {
  const holdings = buildHoldings(
    [
      asset('XYZ', '5', '0.00', 'Xyz coin'),
      asset('ETH', '3', '10368.00', 'Ethereum'),
      asset('BTC', '0.1565', '10520.40', 'Bitcoin'),
      asset('DOGE', '0', '0.00', 'Dogecoin'),
      asset('USDT', '20.25', '20.25', 'Tether'),
    ],
    [coin('BTC', 67234, 1.41), coin('ETH', 3456, 2.34)],
  );
  assert.deepEqual(
    holdings.map((h) => h.symbol),
    ['BTC', 'ETH', 'USDT', 'XYZ'],
  );
  const xyz = holdings[3];
  assert.equal(xyz.valueUsd, null);
  assert.equal(xyz.change24h, null);
  assert.equal(holdings[0].change24h, 1.41);
  // No ticker for USDT: it keeps the server's value and simply has no change
  assert.equal(holdings[2].valueUsd, 20.25);
  assert.equal(holdings[2].change24h, null);
  assert.equal(countUnpriced(holdings), 1);
});

test('buildHoldings finds the ticker behind a test-network prefix', () => {
  const [row] = buildHoldings([asset('RBTC', '1', '67000.00')], [coin('BTC', 67000, -0.5)]);
  assert.equal(row.symbol, 'RBTC');
  assert.equal(row.change24h, -0.5);
});

test('buildHoldings keeps the exact ticker ahead of a stripped one', () => {
  const [row] = buildHoldings([asset('RPL', '1', '3.00')], [coin('RPL', 3, 4), coin('PL', 9, -9)]);
  assert.equal(row.change24h, 4);
});

test('matchesHolding searches name and ticker, ignoring case; empty matches all', () => {
  const [row] = buildHoldings([asset('BTC', '1', '1.00', 'Bitcoin')], []);
  assert.equal(matchesHolding(row, 'bit'), true);
  assert.equal(matchesHolding(row, 'BT'), true);
  assert.equal(matchesHolding(row, 'eth'), false);
  assert.equal(matchesHolding(row, '  '), true);
});

test('networkHoldings lists non-zero balances per network for one coin, preferring the display name', () => {
  const withdrawable = [
    {
      symbol: 'USDT',
      blockchains: [
        { name: 'bsc', chainName: 'BNB Smart Chain', balance: '12.5' },
        { name: 'tron', balance: '7' },
        { name: 'eth', chainName: 'Ethereum', balance: '0' },
      ],
    },
    { symbol: 'BTC', blockchains: [{ name: 'bitcoin', balance: '1' }] },
  ];
  assert.deepEqual(networkHoldings(withdrawable, 'usdt'), [
    { network: 'BNB Smart Chain', balance: '12.5' },
    { network: 'tron', balance: '7' },
  ]);
  assert.deepEqual(networkHoldings(withdrawable, 'DOGE'), []);
  assert.deepEqual(networkHoldings(undefined, 'BTC'), []);
});

test('networkHoldings matches a test-network prefixed wallet token to its coin', () => {
  const rows = networkHoldings([{ symbol: 'RBTC', blockchains: [{ name: 'btc', balance: '0.5' }] }], 'BTC');
  assert.equal(rows.length, 1);
});

test('findWalletAsset returns the held line for a coin, ignores empty wallets and matches test-network symbols', () => {
  const assets = [
    { tokenName: 'Bitcoin', tokenSymbol: 'RBTC', balance: '0.5', balanceInUsd: '33000.00' },
    { tokenName: 'Ethereum', tokenSymbol: 'ETH', balance: '0', balanceInUsd: '0.00' },
  ];
  assert.equal(findWalletAsset(assets, 'BTC')?.tokenSymbol, 'RBTC');
  assert.equal(findWalletAsset(assets, 'ETH'), null);
  assert.equal(findWalletAsset(assets, 'DOGE'), null);
});
