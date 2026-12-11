/**
 * Dev-only: captures the Home screen on Expo web with the API mocked in the browser (no backend, no real account).
 * Usage: NODE_PATH=<dir with playwright-core> [CHROMIUM_PATH=<browser binary>] node capture-home.cjs [baseUrl] [name filter]
 * The numbers in the screenshots are mock data (BTC 1.41%, ETH 2.34%, USDT -0.02%, total about $20,955).
 */
const { chromium } = require('playwright-core');
const path = require('path');

const BASE = process.argv[2] || 'http://localhost:8099';
const OUT = __dirname;

const FAR = String(Date.now() + 86400000 * 30);
const user = { id: 'u1', email: 'demo@example.com', firstName: 'Emma', lastName: 'Paul', username: 'emmapaul' };
const me = (kycStatus, verified) => ({
  ...user, phone: '', createdAt: '2026-01-01T00:00:00Z', accountStatus: 'active', fingerprint: false, twoFactorAuth: false,
  lastActiveAt: '2026-12-10T00:00:00Z', devices: [],
  profile: { phoneVerified: true, kycLevel: 1, kycStatus, vipLevel: 0, countryCode: 'NG', currencyCode: 'NGN', state: '', city: '', country: 'Nigeria', avatar: '', defaultCurrency: 'NGN', identityVerified: verified, profileUpdated: true, pushNotificationEnable: true, emailNotificationEnable: true, transactionNotificationEnable: true, loginNotificationEnable: true },
});
const overview = (assets) => ({
  wallet: { label: 'Naira', currency: 'NGN', symbol: '₦', balance: '71000.00', availableBalance: '71000.00', balanceInUsd: '46.44' },
  crypto: { assets, balanceInUsd: assets.length ? '20908.65' : '0.00', balanceInLocal: null },
  total: { balanceInUsd: assets.length ? '20955.09' : '46.44', balanceInLocal: null },
  kyc: { status: 'verified', level: 1, label: 'Verified' }, vipTier: 'Bronze',
  exchangeRate: { usdToLocal: 1530, buy: 1530, sell: 1500 }, accountStatus: 'active', quickSend: [], actions: [],
});
const ASSETS = [
  { tokenName: 'Bitcoin', tokenSymbol: 'BTC', balance: '0.15650000', balanceInUsd: '10520.40' },
  { tokenName: 'Ethereum', tokenSymbol: 'ETH', balance: '3.00000000', balanceInUsd: '10368.00' },
  { tokenName: 'Tether', tokenSymbol: 'USDT', balance: '20.25000000', balanceInUsd: '20.25' },
];
const tickers = [
  { symbol: 'BTC', baseCoin: 'BTC', name: 'Bitcoin', price: 67234, change24h: 1.41, percent_change_24h: 1.41, percent_change_1h: 0.22, percent_change_7d: 4.8 },
  { symbol: 'ETH', baseCoin: 'ETH', name: 'Ethereum', price: 3456, change24h: 2.34, percent_change_24h: 2.34, percent_change_1h: -0.1, percent_change_7d: 6.1 },
  { symbol: 'USDT', baseCoin: 'USDT', name: 'Tether', price: 1, change24h: -0.02, percent_change_24h: -0.02, percent_change_1h: 0.01, percent_change_7d: 0.05 },
  { symbol: 'SOL', baseCoin: 'SOL', name: 'Solana', price: 182.4, change24h: -3.2, percent_change_24h: -3.2, percent_change_1h: -0.4, percent_change_7d: -8 },
].map((t, i) => ({ id: i, cmcId: i, rank: i + 1, cmc_rank: i + 1, quoteCoin: 'USD', logo: `https://cdn.openxswitch.com/public/logos/svg/${t.symbol.toLowerCase()}.svg`, formattedPrice: '', status: 'active', ...t }));

/** Scenarios: how the mocked API behaves and what is in the browser's storage. */
const SCENARIOS = {
  default: { assets: ASSETS, kyc: ['verified', true] },
  loading: { assets: ASSETS, kyc: ['verified', true], delayMs: 60000 },
  empty: { assets: [], kyc: ['verified', true] },
  review: { assets: ASSETS, kyc: ['pending', false] },
  unverified: { assets: ASSETS, kyc: ['unverified', false] },
  error: { assets: ASSETS, kyc: ['verified', true], failOverview: true },
  errorCached: { assets: ASSETS, kyc: ['verified', true], failOverviewAfterFirst: true, fastForwardMs: 70000 },
  offline: { assets: ASSETS, kyc: ['verified', true], overviewAbort: true },
};

async function capture(browser, name, scenarioKey, { width, height = 900, dark = true, hidden = false, wait = 2800, scrollTo = null, delay = null }) {
  const sc = SCENARIOS[scenarioKey];
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, colorScheme: dark ? 'dark' : 'light' });
  await ctx.addInitScript(([tok, exp, u, theme, hid]) => {
    const set = (k, v) => localStorage.setItem(k, v);
    set('tcx_token', tok); set('tcx_token_exp_at', exp); set('tcx_user', JSON.stringify(u)); set('tcx_last_email', u.email);
    set('tcx_user_id', u.id); set('tcx_last_activity_at', String(Date.now())); set('tcx_theme', theme);
    if (hid) set('tcx_balance_visible', 'false');
  }, ['mock-token', FAR, user, dark ? 'dark' : 'light', hidden]);

  let overviewCalls = 0;
  await ctx.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    const p = url.pathname;
    if (p.endsWith('/user/me')) return json(me(...sc.kyc));
    if (p.endsWith('/user/overview')) {
      overviewCalls += 1;
      if (sc.overviewAbort) return route.abort('connectionrefused');
      if (sc.failOverview || (sc.failOverviewAfterFirst && overviewCalls > 1)) return json({ message: 'Service unavailable' }, 503);
      if (sc.delayMs || delay) await new Promise((r) => setTimeout(r, delay ?? sc.delayMs));
      return json({ data: overview(sc.assets) });
    }
    if (p.endsWith('/market/tickers')) return json({ data: tickers });
    if (p.endsWith('/platform/settings')) return json({ data: { tradingEnabled: true, cryptoWithdrawalsEnabled: true, cryptoDepositsEnabled: true, maintenanceMode: false } });
    return json({ data: [] });
  });

  const page = await ctx.newPage();
  if (sc.fastForwardMs) await page.clock.install();
  page.on('pageerror', (e) => console.log(`[${name}] pageerror:`, e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.log(`[${name}] console.error:`, m.text().slice(0, 300)); });
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(wait);
  if (sc.fastForwardMs) { await page.clock.fastForward(sc.fastForwardMs); for (let i = 0; i < 6; i += 1) { await page.waitForTimeout(500); await page.clock.fastForward(4000); } await page.waitForTimeout(1000); }
  if (scrollTo) await page.evaluate((y) => { const els = [...document.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 40 && getComputedStyle(e).overflowY !== 'visible'); els.forEach((e) => (e.scrollTop = y)); }, scrollTo);
  if (scrollTo) await page.waitForTimeout(400);
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file });
  console.log('saved', file);
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const only = process.argv[3];
  const jobs = [
    ['home-dark-375', 'default', { width: 375, height: 812 }],
    ['home-dark-430', 'default', { width: 430, height: 932 }],
    ['home-light-375', 'default', { width: 375, height: 812, dark: false }],
    ['home-light-430', 'default', { width: 430, height: 932, dark: false }],
    ['home-dark-393-reference-size', 'default', { width: 393, height: 852 }],
    ['home-dark-393-tall', 'default', { width: 393, height: 1180 }],
    ['home-dark-loading-375', 'loading', { width: 375, height: 812, wait: 2500 }],
    ['home-light-loading-375', 'loading', { width: 375, height: 812, dark: false, wait: 2500 }],
    ['home-dark-hidden-375', 'default', { width: 375, height: 812, hidden: true }],
    ['home-light-hidden-375', 'default', { width: 375, height: 812, hidden: true, dark: false }],
    ['home-dark-empty-375', 'empty', { width: 375, height: 812 }],
    ['home-dark-empty-scrolled-375', 'empty', { width: 375, height: 812, scrollTo: 700 }],
    ['home-dark-review-375', 'review', { width: 375, height: 812 }],
    ['home-dark-unverified-375', 'unverified', { width: 375, height: 812, wait: 3500 }],
    ['home-dark-error-375', 'error', { width: 375, height: 812, wait: 12000 }],
    ['home-dark-error-cached-375', 'errorCached', { width: 375, height: 812, wait: 3000 }],
    ['home-dark-offline-375', 'offline', { width: 375, height: 812, wait: 12000 }],
    ['home-dark-scrolled-375', 'default', { width: 375, height: 812, scrollTo: 700 }],
  ];
  for (const [name, sc, opts] of jobs) if (!only || name.includes(only)) await capture(browser, name, sc, opts);
  await browser.close();
})();
