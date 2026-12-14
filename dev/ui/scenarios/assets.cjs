const { overview, tickers } = require('../fixtures.cjs');

// Tickers with the supply figures the real endpoint sends
const withSupply = tickers.map((t) => ({
  ...t,
  circulatingSupply: { BTC: 19600000, ETH: 120200000, USDT: 110000000000 }[t.symbol] ?? null,
  maxSupply: { BTC: 21000000 }[t.symbol] ?? null,
}));
const tickerList = { success: true, total: withSupply.length, start: 1, limit: 100, data: withSupply };
const unknownCoin = { success: true, data: {} };
// A coin outside the cached list: the screen asks for it by symbol
const detailsFor = ({ url }) => {
  const symbol = decodeURIComponent(url.pathname.split('/').pop() || '').toUpperCase();
  const row = withSupply.find((t) => t.symbol === symbol);
  return row ? { success: true, data: row } : unknownCoin;
};

const asset = (tokenSymbol, tokenName, balance, balanceInUsd) => ({ tokenSymbol, tokenName, balance, balanceInUsd });
const withAssets = (assets, extra = {}) => ({
  data: { ...overview, crypto: { ...overview.crypto, assets }, ...extra },
});

const many = withAssets([
  asset('BTC', 'Bitcoin', '0.15650000', '10520.40'),
  asset('ETH', 'Ethereum', '3.00000000', '10368.00'),
  asset('SOL', 'Solana', '12.50000000', '1816.25'),
  asset('BNB', 'BNB', '2.00000000', '1175.48'),
  asset('XRP', 'XRP', '800.00000000', '416.00'),
  asset('USDT', 'Tether', '20.25000000', '20.25'),
  asset('MOON', 'Moonshot', '5000.00000000', '0.00'),
  asset('DOGE', 'Dogecoin', '0', '0.00'),
]);
// What a server since B326 sends: it names the coin without a price, and its own zero means nothing
const unpriced = withAssets([
  { ...asset('BTC', 'Bitcoin', '0.15650000', '10520.40'), hasPrice: true },
  { ...asset('MOON', 'Moonshot', '5000.00000000', '0'), hasPrice: false },
  { ...asset('USDT', 'Tether', '20.25000000', '20.25'), hasPrice: true },
]);
const noCrypto = withAssets([], { crypto: { assets: [], balanceInUsd: '0.00', balanceInLocal: null } });
const noRate = { data: { ...overview, total: { balanceInUsd: null, balanceInLocal: null }, exchangeRate: null, wallet: { ...overview.wallet, balanceInUsd: null } } };

const withdrawable = {
  data: [
    { symbol: 'BTC', name: 'Bitcoin', decimals: 8, blockchains: [{ name: 'bitcoin', chainName: 'Bitcoin', balance: '0.15650000' }] },
    { symbol: 'USDT', name: 'Tether', decimals: 6, blockchains: [{ name: 'bsc', chainName: 'BNB Smart Chain', balance: '12.25000000' }, { name: 'tron', chainName: 'Tron', balance: '8.00000000' }] },
  ],
};
const transfers = {
  data: {
    items: [
      { id: 't1', refId: 'r1', title: 'Received BTC', sub: 'Bitcoin · Bitcoin', status: 'completed', statusLabel: 'Completed', formattedAmount: '+0.1 BTC', amount: '0.1', time: '2 hours ago', txType: 'incoming', tokenSymbol: 'BTC', tokenName: 'Bitcoin', blockchain: 'bitcoin', createdAt: '2026-12-14T08:00:00Z' },
      { id: 't2', refId: 'r2', title: 'Withdrawal BTC', sub: 'To: bc1qxy...0wlh', status: 'processing', statusLabel: 'Processing', formattedAmount: '-0.02 BTC', amount: '0.02', time: 'Yesterday', txType: 'outgoing', tokenSymbol: 'BTC', tokenName: 'Bitcoin', blockchain: 'bitcoin', createdAt: '2026-12-13T08:00:00Z' },
      { id: 't3', refId: 'r3', title: 'Sent BTC', sub: 'Bitcoin · Bitcoin', status: 'failed', statusLabel: 'Failed', formattedAmount: '-0.5 BTC', amount: '0.5', time: '3 days ago', txType: 'outgoing', tokenSymbol: 'BTC', tokenName: 'Bitcoin', blockchain: 'bitcoin', createdAt: '2026-12-11T08:00:00Z' },
    ],
    total: 3, page: 1, limit: 5, totalPages: 1, analytics: {},
  },
};

// Metro serves anything under /assets as a file, so the tab cannot be opened by its address: go there from Home
const openAssets = async (page) => {
  await page.getByText(/^assets$/i).last().click();
  await page.waitForTimeout(1500);
};

module.exports = {
  api: {
    'GET /user/overview': { data: overview },
    'GET /market/tickers': tickerList,
    'GET /market/tickers/*': detailsFor,
    'GET /crypto/withdraw/assets': withdrawable,
    'GET /crypto/transactions': transfers,
  },
  shots: [
    // ---- Assets tab ----
    { name: 'assets-dark', route: '/', act: openAssets, api: { 'GET /user/overview': many } },
    { name: 'assets-tall-dark', route: '/', act: openAssets, height: 1250, api: { 'GET /user/overview': many } },
    { name: 'assets-light', route: '/', act: openAssets, dark: false, api: { 'GET /user/overview': many } },
    { name: 'assets-dark-375', route: '/', act: openAssets, width: 375, api: { 'GET /user/overview': many } },
    { name: 'assets-3coins-dark', route: '/', act: openAssets },
    { name: 'assets-hidden-dark', route: '/', act: openAssets, storage: { tcx_balance_visible: 'false' }, api: { 'GET /user/overview': many } },
    { name: 'assets-loading-dark', route: '/', act: openAssets, wait: 1500, api: { 'GET /user/overview': 'loading' } },
    { name: 'assets-empty-dark', route: '/', act: openAssets, api: { 'GET /user/overview': noCrypto } },
    { name: 'assets-norate-dark', route: '/', act: openAssets, api: { 'GET /user/overview': noRate } },
    { name: 'assets-error-dark', route: '/', act: openAssets, wait: 9500, api: { 'GET /user/overview': { $status: 500, body: { message: 'Server error' } } } },
    { name: 'assets-offline-dark', route: '/', act: openAssets, wait: 9500, api: { 'GET /user/overview': 'offline' } },
    { name: 'assets-prices-failed-dark', route: '/', act: openAssets, wait: 9500, api: { 'GET /user/overview': many, 'GET /market/tickers': { $status: 500, body: { message: 'Server error' } } } },
    {
      name: 'assets-error-cached-dark',
      route: '/', act: openAssets,
      wait: 72000,
      api: { 'GET /user/overview': ({ count }) => (count === 1 ? many : { $status: 500, body: { message: 'Server error' } }) },
    },
    {
      name: 'assets-search-dark',
      route: '/',
      api: { 'GET /user/overview': many },
      act: async (page) => {
        await openAssets(page);
        await page.getByRole('button', { name: 'Search coins' }).click();
        await page.getByLabel('Search coins').last().fill('sol');
      },
    },
    // ---- A coin with no price ----
    { name: 'home-noprice-dark', route: '/', height: 1250, api: { 'GET /user/overview': unpriced } },
    { name: 'home-noprice-light-375', route: '/', dark: false, width: 375, height: 1250, api: { 'GET /user/overview': unpriced } },
    { name: 'home-noprice-hidden-dark', route: '/', height: 1250, storage: { tcx_balance_visible: 'false' }, api: { 'GET /user/overview': unpriced } },
    { name: 'home-priced-dark', route: '/', height: 1250 },
    { name: 'assets-noprice-light', route: '/', act: openAssets, dark: false, api: { 'GET /user/overview': unpriced } },
    // ---- Coin detail ----
    { name: 'coin-noprice-light', route: '/crypto/coin-detail?assetId=MOON', dark: false, height: 900, api: { 'GET /user/overview': unpriced, 'GET /crypto/transactions': { data: { items: [] } } } },
    { name: 'coin-dark', route: '/crypto/coin-detail?symbol=BTC&coinId=BTC', height: 1250 },
    { name: 'coin-light', route: '/crypto/coin-detail?symbol=BTC&coinId=BTC', dark: false, height: 1250 },
    { name: 'coin-dark-375', route: '/crypto/coin-detail?symbol=BTC&coinId=BTC', width: 375, height: 1250 },
    { name: 'coin-asset-param-dark', route: '/crypto/coin-detail?assetId=USDT', height: 1250 },
    { name: 'coin-notheld-dark', route: '/crypto/coin-detail?symbol=SOL&coinId=SOL', height: 1000, api: { 'GET /user/overview': noCrypto, 'GET /crypto/transactions': { data: { items: [] } } } },
    { name: 'coin-noprice-dark', route: '/crypto/coin-detail?assetId=MOON', height: 900, api: { 'GET /user/overview': many, 'GET /crypto/transactions': { data: { items: [] } } } },
    { name: 'coin-unknown-dark', route: '/crypto/coin-detail?symbol=NOPE&coinId=NOPE' },
    { name: 'coin-loading-dark', route: '/crypto/coin-detail?symbol=NOPE&coinId=NOPE', wait: 1500, api: { 'GET /market/tickers/*': 'loading' } },
    { name: 'coin-error-dark', route: '/crypto/coin-detail?symbol=NOPE&coinId=NOPE', wait: 9500, api: { 'GET /market/tickers/*': { $status: 500, body: { message: 'Server error' } } } },
    { name: 'coin-trading-paused-dark', route: '/crypto/coin-detail?symbol=BTC&coinId=BTC', height: 1250, api: { 'GET /platform/settings': { data: { tradingEnabled: false, cryptoWithdrawalsEnabled: true, cryptoDepositsEnabled: true, maintenanceMode: false } } } },
    // ---- Convert ----
    { name: 'convert-dark', route: '/crypto/convert' },
    { name: 'convert-light', route: '/crypto/convert', dark: false },
    { name: 'convert-dark-375', route: '/crypto/convert', width: 375 },
  ],
};
