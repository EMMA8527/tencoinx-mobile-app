/**
 * Dev-only: captures the Home and Market screens on Expo web with the API mocked in the browser (no backend, no real account).
 * Usage: NODE_PATH=<dir with playwright-core> [CHROMIUM_PATH=<browser binary>] node capture-markets.cjs [baseUrl] [name filter]
 * Every number is mock data. Coin names, tickers and moves mirror the design's examples; the prices are not real quotes.
 * Pages go to this folder as PNGs.
 */
const { chromium } = require('playwright-core');
const path = require('path');

const BASE = process.argv[2] || 'http://localhost:8099';
const OUT = __dirname;

const FAR = String(Date.now() + 86400000 * 30);
const user = { id: 'u1', email: 'demo@example.com', firstName: 'Emma', lastName: 'Paul', username: 'emmapaul' };
const me = {
  ...user, phone: '', createdAt: '2026-01-01T00:00:00Z', accountStatus: 'active', fingerprint: false, twoFactorAuth: false,
  lastActiveAt: '2026-12-10T00:00:00Z', devices: [],
  profile: { phoneVerified: true, kycLevel: 1, kycStatus: 'verified', vipLevel: 0, countryCode: 'NG', currencyCode: 'NGN', state: '', city: '', country: 'Nigeria', avatar: '', defaultCurrency: 'NGN', identityVerified: true, profileUpdated: true, pushNotificationEnable: true, emailNotificationEnable: true, transactionNotificationEnable: true, loginNotificationEnable: true },
};
const overview = {
  wallet: { label: 'Naira', currency: 'NGN', symbol: '₦', balance: '71000.00', availableBalance: '71000.00', balanceInUsd: '46.44' },
  crypto: { assets: [
    { tokenName: 'Bitcoin', tokenSymbol: 'BTC', balance: '0.15650000', balanceInUsd: '10520.40' },
    { tokenName: 'Ethereum', tokenSymbol: 'ETH', balance: '3.00000000', balanceInUsd: '10368.00' },
    { tokenName: 'Tether', tokenSymbol: 'USDT', balance: '20.25000000', balanceInUsd: '20.25' },
  ], balanceInUsd: '20908.65', balanceInLocal: null },
  total: { balanceInUsd: '20955.09', balanceInLocal: null },
  kyc: { status: 'verified', level: 1, label: 'Verified' }, vipTier: 'Bronze',
  exchangeRate: { usdToLocal: 1530, buy: 1530, sell: 1500 }, accountStatus: 'active', quickSend: [], actions: [],
};

// [symbol, name, price, 24h %, 7d %, 24h volume]
const COINS = [
  ['BTC', 'Bitcoin', 67234, 1.41, 4.8, 28.4e9], ['ETH', 'Ethereum', 3456, 2.34, 6.1, 14.2e9], ['USDT', 'Tether', 1, -0.02, 0.05, 52.1e9],
  ['BNB', 'BNB', 587.74, 0.82, 2.2, 1.9e9], ['SOL', 'Solana', 145.3, 5.67, 11.4, 3.3e9], ['XRP', 'XRP', 0.52, -1.23, -3.1, 1.2e9],
  ['USDC', 'USD Coin', 1, 0.01, 0.0, 6.4e9], ['ADA', 'Cardano', 0.45, 1.56, 3.9, 0.52e9], ['DOGE', 'Dogecoin', 0.162, -2.4, 7.7, 1.8e9],
  ['TRX', 'TRON', 0.121, 0.3, 1.1, 0.4e9], ['AVAX', 'Avalanche', 36.2, -4.5, -9.2, 0.6e9], ['LINK', 'Chainlink', 14.8, 3.1, 8.4, 0.5e9],
  ['DOT', 'Polkadot', 6.9, -0.7, -2.2, 0.2e9], ['MATIC', 'Polygon', 0.74, 1.9, -1.4, 0.3e9], ['SHIB', 'Shiba Inu', 0.00002567, 73.21, 88.1, 478.65e6],
  ['PEPE', 'Pepe', 0.00001234, 245.6, 310.2, 1.23e9], ['FLOKI', 'Floki Inu', 0.0002345, 189.4, 201.5, 856.21e6], ['WIF', 'Dogwifhat', 2.35, 152.35, 90.3, 643.12e6],
  ['BONK', 'Bonk', 0.00001876, 98.72, 120.4, 512.38e6], ['BOME', 'Book of Meme', 0.01234, 62.45, 40.2, 412.91e6], ['JASMY', 'JasmyCoin', 0.02456, 45.32, 30.8, 398.47e6],
  ['GRT', 'The Graph', 0.2345, 38.67, 25.1, 362.11e6], ['RNDR', 'Render', 7.45, 32.14, 19.9, 321.78e6], ['AR', 'Arweave', 28.74, 29.11, 14.3, 298.64e6],
  ['XEC', 'eCash', 0.0000234, -18.75, -22.4, 128.34e6], ['LUNC', 'Terra Classic', 0.0000912, -12.42, -15.8, 98.21e6], ['CFX', 'Conflux', 0.1234, -9.88, -11.2, 76.11e6],
  ['FTT', 'FTX Token', 1.23, -8.67, -9.9, 65.47e6], ['STX', 'Stacks', 1.45, -7.32, -4.4, 58.92e6], ['DASH', 'Dash', 24.56, -6.21, -8.8, 54.31e6],
  ['ZEC', 'Zcash', 28.74, -5.43, -2.9, 47.28e6], ['CHZ', 'Chiliz', 0.0678, -4.98, -6.6, 41.18e6], ['ICP', 'Internet Computer', 7.89, -4.32, -5.1, 38.75e6],
  ['BAT', 'Basic Attention Token', 0.1567, -3.91, -3.3, 32.62e6],
].map(([symbol, name, price, c24, c7, vol], i) => ({
  id: i + 1, cmcId: i + 1, rank: i + 1, cmc_rank: i + 1, symbol, baseCoin: symbol, quoteCoin: 'USD', name, price,
  change24h: c24, percent_change_24h: c24, percent_change_1h: 0.1, percent_change_7d: c7, volume24h: vol, marketCap: price * 1e8,
  logo: `https://mock.logos.test/${symbol}.svg`, formattedPrice: '', status: 'online',
}));

const logoSvg = (symbol) => `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><circle cx="32" cy="32" r="32" fill="#3a3b40"/><text x="32" y="42" font-family="sans-serif" font-size="28" font-weight="700" text-anchor="middle" fill="#d9d9dc">${symbol[0]}</text></svg>`;

const WATCHED = ['BTC', 'ETH', 'SOL', 'XRP', 'ADA', 'BNB'];
const RECENT = ['BTC', 'ETH', 'USDT', 'BNB', 'SOL', 'XRP'].map((symbol, i) => ({ symbol, viewedAt: Date.now() - i * 3600e3 }));

/** How the mocked tickers endpoint behaves. */
const SCENARIOS = {
  default: {},
  loading: { tickers: 'delay' },
  error: { tickers: 'fail' },
  errorCached: { tickers: 'failLater' },
  offline: { tickers: 'abort' },
  watchlist: { storage: { watched: WATCHED, recent: [] } },
  watchlistRecent: { storage: { watched: WATCHED, recent: RECENT } },
  watchlistEmpty: { storage: { watched: [], recent: [] } },
  watchlistLoading: { tickers: 'delay', storage: { watched: WATCHED, recent: [] } },
  watchlistUnpriced: { storage: { watched: ['BTC', 'KASPA', 'ETH'], recent: [] } },
};

async function capture(browser, name, route, scenarioKey, { dark = true, width = 393, height = 900, wait = 3000, act = null } = {}) {
  const sc = SCENARIOS[scenarioKey];
  // The fake clock used for 'errorCached' makes the shimmer and press animations spin on every frame, so those runs ask for
  // reduced motion (which also exercises that path). Every other capture runs in real time with motion on.
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, colorScheme: dark ? 'dark' : 'light', reducedMotion: sc.tickers === 'failLater' ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(([tok, exp, u, theme, storage]) => {
    const set = (k, v) => localStorage.setItem(k, v);
    set('tcx_token', tok); set('tcx_token_exp_at', exp); set('tcx_user', JSON.stringify(u)); set('tcx_last_email', u.email);
    set('tcx_user_id', u.id); set('tcx_last_activity_at', String(Date.now())); set('tcx_theme', theme);
    if (storage) set(`tcx_market_prefs_v1:${u.id}`, JSON.stringify(storage));
  }, ['mock-token', FAR, user, dark ? 'dark' : 'light', sc.storage ? { watched: sc.storage.watched, recent: sc.storage.recent } : null]);

  const state = { broken: false };
  await ctx.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === 'mock.logos.test') {
      return route.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: logoSvg(url.pathname.replace(/^\//, '').replace('.svg', '')) });
    }
    if (!url.pathname.includes('/api/')) {
      if (/cdn\.openxswitch\.com/.test(url.hostname)) {
        const sym = (url.pathname.split('/').pop() || 'x').replace('.svg', '').toUpperCase();
        return route.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: logoSvg(sym) });
      }
      return route.continue();
    }
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    const p = url.pathname;
    if (p.endsWith('/user/me')) return json(me);
    if (p.endsWith('/user/overview')) return json({ data: overview });
    if (p.endsWith('/market/tickers')) {
      if (sc.tickers === 'abort') return route.abort('connectionrefused');
      if (sc.tickers === 'fail' || (sc.tickers === 'failLater' && state.broken)) return json({ message: 'Service unavailable' }, 503);
      if (sc.tickers === 'delay') await new Promise((r) => setTimeout(r, 60000));
      const start = Math.max(1, Number(url.searchParams.get('start')) || 1);
      const limit = Math.min(100, Number(url.searchParams.get('limit')) || 10);
      const data = COINS.slice(start - 1, start - 1 + limit);
      return json({ success: true, total: data.length, start, limit, data });
    }
    if (p.endsWith('/platform/settings')) return json({ data: { tradingEnabled: true, cryptoWithdrawalsEnabled: true, cryptoDepositsEnabled: true, maintenanceMode: false } });
    return json({ data: [] });
  });

  const page = await ctx.newPage();
  if (sc.tickers === 'failLater') await page.clock.install();
  page.on('pageerror', (e) => console.log(`[${name}] pageerror:`, e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) console.log(`[${name}] console.error:`, m.text().slice(0, 300)); });
  await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(wait);
  if (sc.tickers === 'failLater') {
    // Break the API, then let the 5-minute price refresh (refetchInterval) fire: it fails and the cached rows stay
    state.broken = true;
    await page.clock.fastForward(5 * 60 * 1000 + 2000);
    for (let i = 0; i < 4; i += 1) { await page.waitForTimeout(500); await page.clock.fastForward(2000); }
    await page.waitForTimeout(800);
  }
  if (act) { await act(page); await page.waitForTimeout(700); }
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file });
  console.log('saved', file);
  await ctx.close();
}

const click = (testId) => async (page) => { await page.getByTestId(testId).click(); };
const scrollTo = (y) => async (page) => {
  await page.evaluate((top) => { [...document.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 40 && getComputedStyle(e).overflowY !== 'visible').forEach((e) => (e.scrollTop = top)); }, y);
};

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const only = process.argv[3];
  const tall = { height: 1180 };
  const jobs = [
    // Home v2
    ['home-dark-393', '/', 'default', { height: 1500 }],
    ['home-light-393', '/', 'default', { height: 1500, dark: false }],
    ['home-dark-393-hidden', '/', 'default', { height: 1500, act: async (page) => { await page.getByLabel('Hide balances').click(); } }],
    ['home-dark-393-top', '/', 'default', { height: 852 }],
    ['home-dark-375', '/', 'default', { height: 1500, width: 375 }],
    // Markets
    ['markets-dark', '/markets', 'default', tall],
    ['markets-light', '/markets', 'default', { ...tall, dark: false }],
    ['markets-dark-loading', '/markets', 'loading', { ...tall, wait: 2500 }],
    ['markets-light-loading', '/markets', 'loading', { ...tall, wait: 2500, dark: false }],
    ['markets-dark-error-cached', '/markets', 'errorCached', tall],
    ['markets-dark-error', '/markets', 'error', { ...tall, wait: 9000 }],
    ['markets-dark-offline', '/markets', 'offline', { ...tall, wait: 9000 }],
    ['markets-dark-search', '/markets', 'default', { ...tall, act: async (page) => { await page.getByTestId('markets-search').click(); await page.getByTestId('markets-search-field').fill('sol'); } }],
    ['markets-dark-search-empty', '/markets', 'default', { ...tall, act: async (page) => { await page.getByTestId('markets-search').click(); await page.getByTestId('markets-search-field').fill('zzzz'); } }],
    ['markets-dark-showmore', '/markets', 'default', { height: 1700, act: async (page) => { await page.getByLabel('Show more coins').click(); await page.waitForTimeout(1200); } }],
    ['markets-dark-375', '/markets', 'default', { height: 1100, width: 375 }],
    // Gainers and Losers
    ['gainers-dark', '/markets/gainers', 'default', tall],
    ['gainers-light', '/markets/gainers', 'default', { ...tall, dark: false }],
    ['gainers-dark-7d', '/markets/gainers', 'default', { ...tall, act: click('period-7d') }],
    ['gainers-dark-loading', '/markets/gainers', 'loading', { ...tall, wait: 2500 }],
    ['gainers-dark-error', '/markets/gainers', 'errorCached', tall],
    ['losers-dark', '/markets/losers', 'default', tall],
    ['losers-light', '/markets/losers', 'default', { ...tall, dark: false }],
    ['losers-dark-30d-disabled', '/markets/losers', 'default', { ...tall, act: async (page) => { await page.getByTestId('period-30d').click({ force: true }); } }],
    // New listings
    ['new-dark', '/markets/new', 'default', { height: 852 }],
    ['new-light', '/markets/new', 'default', { height: 852, dark: false }],
    // Watchlist
    ['watchlist-dark', '/markets/watchlist', 'watchlist', { height: 852 }],
    ['watchlist-light', '/markets/watchlist', 'watchlist', { height: 852, dark: false }],
    ['watchlist-dark-recent', '/markets/watchlist', 'watchlistRecent', { height: 852, act: click('watchlist-tabs-recent') }],
    ['watchlist-dark-recent-cleared', '/markets/watchlist', 'watchlistRecent', { height: 852, act: async (page) => { await page.getByTestId('watchlist-tabs-recent').click(); await page.getByTestId('recent-clear').click(); } }],
    ['watchlist-dark-empty', '/markets/watchlist', 'watchlistEmpty', { height: 852 }],
    ['watchlist-light-empty', '/markets/watchlist', 'watchlistEmpty', { height: 852, dark: false }],
    ['watchlist-dark-recent-empty', '/markets/watchlist', 'watchlistEmpty', { height: 852, act: click('watchlist-tabs-recent') }],
    ['watchlist-dark-edit', '/markets/watchlist', 'watchlist', { height: 852, act: click('watchlist-edit') }],
    ['watchlist-dark-picker', '/markets/watchlist', 'watchlist', { height: 852, act: click('watchlist-add') }],
    ['watchlist-light-picker', '/markets/watchlist', 'watchlist', { height: 852, dark: false, act: click('watchlist-add') }],
    ['watchlist-dark-loading', '/markets/watchlist', 'watchlistLoading', { height: 852, wait: 2500 }],
    ['watchlist-dark-unpriced', '/markets/watchlist', 'watchlistUnpriced', { height: 852 }],
    ['watchlist-dark-unstar-toast', '/markets/watchlist', 'watchlist', { height: 852, act: async (page) => { await page.getByLabel('Remove Solana from watchlist').click(); } }],
    // Narrow phones (375 pt) and the coin screen
    ['markets-light-375', '/markets', 'default', { height: 1100, width: 375, dark: false }],
    ['gainers-dark-375', '/markets/gainers', 'default', { height: 1100, width: 375 }],
    ['gainers-light-375', '/markets/gainers', 'default', { height: 1100, width: 375, dark: false }],
    ['losers-dark-375', '/markets/losers', 'default', { height: 1100, width: 375 }],
    ['watchlist-dark-375', '/markets/watchlist', 'watchlist', { height: 852, width: 375 }],
    ['home-light-375', '/', 'default', { height: 1500, width: 375, dark: false }],
    ['coin-detail-dark', '/crypto/coin-detail?symbol=BTC&coinId=BTC', 'default', { height: 1100 }],
    ['coin-detail-light', '/crypto/coin-detail?symbol=BTC&coinId=BTC', 'default', { height: 1100, dark: false }],
    // Convert placeholder
    ['convert-dark', '/crypto/convert', 'default', { height: 852 }],
    ['convert-light', '/crypto/convert', 'default', { height: 852, dark: false }],
  ];
  for (const [name, route, sc, opts] of jobs) if (!only || name.includes(only)) await capture(browser, name, route, sc, opts);
  await browser.close();
})();
