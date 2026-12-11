/**
 * Dev-only: captures the on-device QR on Receive and the transaction report (Expo web, API mocked in the browser).
 * Also records every host the page contacts and fails if any request goes to a QR service.
 * Usage: NODE_PATH=<dir with playwright-core> [CHROMIUM_PATH=<browser binary>] node capture-qr.cjs [baseUrl]
 * The wallet address below is the well-known BIP-173 example address, not a real deposit address.
 */
const { chromium } = require('playwright-core');
const path = require('path');

const BASE = process.argv[2] || 'http://localhost:8099';
const OUT = __dirname;
const ADDRESS = 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq';
const FAR = String(Date.now() + 86400000 * 30);
const user = { id: 'u1', email: 'demo@example.com', firstName: 'Emma', lastName: 'Paul', username: 'emmapaul' };
const me = {
  ...user, phone: '', createdAt: '2026-01-01T00:00:00Z', accountStatus: 'active', fingerprint: false, twoFactorAuth: false,
  lastActiveAt: '2026-12-10T00:00:00Z', devices: [],
  profile: { phoneVerified: true, kycLevel: 1, kycStatus: 'verified', vipLevel: 0, countryCode: 'NG', currencyCode: 'NGN', identityVerified: true, profileUpdated: true, defaultCurrency: 'NGN' },
};
const chain = (slug, name, symbol) => ({ slug, name, symbol, decimals: 8, isTestnet: false, standards: [], media: { url: '' }, blockExplorer: '' });
const tokens = [
  { name: 'Bitcoin', symbol: 'BTC', decimals: 8, isNative: true, standards: [], media: { url: '' }, features: [], blockchains: [chain('bitcoin', 'bitcoin', 'BTC')] },
  { name: 'Tether', symbol: 'USDT', decimals: 6, isNative: false, standards: [], media: { url: '' }, features: [], blockchains: [chain('tron', 'tron', 'TRX')] },
];
const logoSvg = (s) => `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><circle cx="32" cy="32" r="32" fill="#3a3b40"/><text x="32" y="42" font-family="sans-serif" font-size="28" font-weight="700" text-anchor="middle" fill="#d9d9dc">${s[0]}</text></svg>`;

// Receive reads the token list once on mount, so it is opened from Home like a user would (a cold deep link shows no coin).
const fromHome = async (page) => { await page.getByText('Receive', { exact: true }).first().click(); };
const hosts = new Set();
async function capture(browser, name, route, { dark, width = 393, height = 1100, act = null, via = null }) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, colorScheme: dark ? 'dark' : 'light' });
  await ctx.addInitScript(([tok, exp, u, theme]) => {
    const set = (k, v) => localStorage.setItem(k, v);
    set('tcx_token', tok); set('tcx_token_exp_at', exp); set('tcx_user', JSON.stringify(u)); set('tcx_last_email', u.email);
    set('tcx_user_id', u.id); set('tcx_last_activity_at', String(Date.now())); set('tcx_theme', theme);
  }, ['mock-token', FAR, user, dark ? 'dark' : 'light']);
  await ctx.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    hosts.add(url.hostname);
    if (!url.pathname.includes('/api/')) {
      if (/cdn\.openxswitch\.com/.test(url.hostname)) return route.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: logoSvg('B') });
      return route.continue();
    }
    const json = (body) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    const p = url.pathname;
    if (p.endsWith('/user/me')) return json(me);
    if (p.endsWith('/crypto/tokens-with-chains')) return json({ success: true, data: tokens });
    if (p.endsWith('/crypto/wallets')) return json({ success: true, data: { address: ADDRESS } });
    if (p.endsWith('/platform/settings')) return json({ data: { tradingEnabled: true, cryptoWithdrawalsEnabled: true, cryptoDepositsEnabled: true, maintenanceMode: false } });
    return json({ data: [] });
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`[${name}] pageerror:`, e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) console.log(`[${name}] console.error:`, m.text().slice(0, 300)); });
  await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(4000);
  if (via) { await via(page); await page.waitForTimeout(3000); }
  if (act) { await act(page); await page.waitForTimeout(700); }
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file });
  console.log('saved', file);
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  await capture(browser, 'receive-dark', '/', { dark: true, via: fromHome });
  await capture(browser, 'receive-light', '/', { dark: false, via: fromHome });
  await capture(browser, 'receive-dark-375', '/', { dark: true, width: 375, via: fromHome });
  const scrollQr = async (page) => { await page.evaluate(() => { [...document.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 40 && getComputedStyle(e).overflowY !== 'visible').forEach((e) => (e.scrollTop = 99999)); }); };
  await capture(browser, 'report-dark', '/transaction/transaction-report', { dark: true, height: 900, act: scrollQr });
  await capture(browser, 'report-light', '/transaction/transaction-report', { dark: false, height: 900, act: scrollQr });
  await browser.close();
  console.log('hosts contacted:', [...hosts].sort().join(', '));
  if ([...hosts].some((h) => /qr-?server|goqr|qr-code/i.test(h))) { console.log('FAIL: a request went to a QR service'); process.exit(1); }
  console.log('OK: no request to a QR service');
})();
