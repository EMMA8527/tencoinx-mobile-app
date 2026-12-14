const { me, settings } = require('../fixtures.cjs');

const route = '/crypto/sell';
const coins = { data: [
  { symbol: 'USDT', name: 'Tether', decimals: 6, blockchains: [{ name: 'tron', chainName: 'Tron', balance: '20.25' }, { name: 'bsc', chainName: 'BNB Smart Chain', balance: '4.5' }] },
  { symbol: 'USDC', name: 'USD Coin', decimals: 6, blockchains: [{ name: 'base', chainName: 'Base', balance: '1250.123456' }] },
  { symbol: 'BTC', name: 'Bitcoin', decimals: 8, blockchains: [{ name: 'bitcoin', chainName: 'Bitcoin', balance: '0.1565' }] },
] };
// Part of the first balance and all of the second are on their way out
const leaving = { data: [
  { symbol: 'USDT', name: 'Tether', decimals: 6, blockchains: [{ name: 'tron', chainName: 'Tron', balance: '20.25', available: '15' }, { name: 'bsc', chainName: 'BNB Smart Chain', balance: '4.5', available: '0' }] },
] };
const assets = { data: [
  { symbol: 'USDT', name: 'Tether', decimals: 6, logoUrl: null, blockchains: [{ blockchain: 'tron', displayName: 'Tron (TRC20)' }, { blockchain: 'bsc', displayName: 'BNB Smart Chain' }] },
  { symbol: 'USDC', name: 'USD Coin', decimals: 6, logoUrl: null, blockchains: [{ blockchain: 'base', displayName: 'Base' }] },
] };
const accounts = { data: [
  { id: '0190a000-0000-7000-8000-000000000001', bankName: 'GTBank', accountName: 'EMMA PAUL', accountNumber: '0123456789', paymentMethod: 'BANK_TRANSFER', isDefault: true },
  { id: '0190a000-0000-7000-8000-000000000002', bankName: 'Access Bank', accountName: 'PAUL EMMA', accountNumber: '9876543210', paymentMethod: 'BANK_TRANSFER', isDefault: false },
] };
const quote = ({ url }) => {
  const amount = url.searchParams.get('amount');
  const fiat = (Number(amount) * 1594.79).toFixed(2);
  return { data: { action: 'sell', token: 'USDT', network: 'tron', fiatCurrency: 'NGN', fiatAmountExact: fiat, cryptoAmountExact: amount, indicative: true, priceTolerancePercent: '1.5', minFiatAmount: (Number(fiat) * 0.985).toFixed(2) } };
};
const sale = (saleState, more = {}) => ({ data: {
  reference: 'QDX-7F31A9C2', type: 'SELL_CRYPTO', status: 'PENDING', saleState, fiatAmount: '15947.90', fiatCurrency: 'NGN', fee: '0',
  cryptoAmount: '10', cryptoCurrency: 'USDT', cryptoNetwork: 'TRON', sendAmount: '11.1', networkFee: '1.1', needsReview: false, createdAt: '2026-12-14T09:00:00Z',
  bankInfo: { bank_name: 'GTBank', metadata: { account_number: '******6789', account_name: 'EMMA PAUL' } }, ...more,
} });
const refuse = (status, message) => ({ $status: status, body: { statusCode: status, message } });
const nothingDone = { $status: 503, body: { statusCode: 503, message: "We can't place this sale right now. Please try again later.", code: 'NOTHING_DONE' } };
const pickBsc = async (page) => { await page.getByTestId('sell-coin').click(); await page.waitForTimeout(600); await page.getByTestId('sell-coin-picker-USDT:bsc').click(); await page.waitForTimeout(1200); };
const none = { data: { items: [], total: 0 } };

const type = async (page, amount = '10') => {
  await page.getByTestId('sell-amount').fill(amount);
  await page.waitForTimeout(2200);
};
const review = async (page) => { await type(page); await page.getByTestId('sell-continue').click(); await page.waitForTimeout(700); };
const pin = async (page) => { await review(page); await page.getByTestId('sell-confirm').click(); await page.waitForTimeout(900); };
const digits = async (page, wait = 2500, id = 'sell-pin') => { for (const d of '1234') await page.getByTestId(`${id}-pad-${d}`).click(); await page.waitForTimeout(wait); };
const send = async (page) => { await pin(page); await digits(page); };
const count = (page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('sell_attempt')).length);

module.exports = {
  api: {
    'GET /platform/settings': { data: { ...settings, cryptoSellMin: 5, cryptoSellMax: 5000 } },
    'GET /crypto/withdraw/assets': coins,
    'GET /crypto/trade-assets': assets,
    'GET /crypto/wallets': { data: { address: 'TXYZa1b2c3d4e5f6g7h8i9j0k1l2m3n4o5' } },
    'GET /crypto/withdraw/estimate-fee': { data: { token: 'USDT', feeToken: 'USDT', feeExact: '1.1' } },
    'GET /profile/payout-accounts': accounts,
    'GET /crypto/trade-quote': quote,
    'GET /crypto/trade-transactions': none,
    'POST /crypto/sell': sale('SENDING'),
    'GET /crypto/sell/*': sale('SENDING'),
  },
  shots: [
    { name: 'form-dark', route },
    { name: 'form-quoted-dark', route, act: type },
    { name: 'form-quoted-light', route, dark: false, act: type },
    { name: 'form-quoted-dark-375', route, width: 375, height: 667, act: type },
    { name: 'form-max-fee', route, act: async (p) => { await p.getByLabel('Sell the most you can, after the network fee').click(); await p.waitForTimeout(2200); } },
    { name: 'form-over-fee', route, act: (p) => type(p, '20') },
    { name: 'form-below-limit', route, dark: false, act: (p) => type(p, '2') },
    { name: 'form-no-account', route, api: { 'GET /profile/payout-accounts': { data: [] } }, act: type },
    { name: 'picker', route, act: async (p) => { await p.getByTestId('sell-coin').click(); await p.waitForTimeout(700); } },
    { name: 'leaving-part-dark', route, api: { 'GET /crypto/withdraw/assets': leaving }, act: async (p) => { await p.getByLabel('Sell the most you can, after the network fee').click(); await p.waitForTimeout(2200); } },
    { name: 'leaving-part-light-375', route, dark: false, width: 375, api: { 'GET /crypto/withdraw/assets': leaving }, act: (p) => type(p, '18') },
    { name: 'leaving-part-hidden-dark', route, storage: { tcx_balance_visible: 'false' }, api: { 'GET /crypto/withdraw/assets': leaving } },
    { name: 'leaving-all-dark', route, api: { 'GET /crypto/withdraw/assets': leaving }, act: pickBsc },
    { name: 'leaving-picker-dark', route, api: { 'GET /crypto/withdraw/assets': leaving }, act: async (p) => { await p.getByTestId('sell-coin').click(); await p.waitForTimeout(700); } },
    { name: 'max-zero-light', route, dark: false, api: { 'GET /platform/settings': { data: { ...settings, cryptoSellMin: 0, cryptoSellMax: 0 } } }, act: (p) => type(p) },
    { name: 'nothing-done-dark', route, api: { 'POST /crypto/sell': nothingDone }, act: async (p) => { await send(p); console.log('kept attempts (want 0):', await count(p)); } },
    { name: 'nothing-done-second-dark', route, api: { 'POST /crypto/sell': ({ body, count: n }) => { console.log('key', n, body.idempotencyKey); return n === 1 ? 'offline' : nothingDone; } }, act: async (p) => { await send(p); await p.getByTestId('sale-checking-primary').click(); await p.waitForTimeout(900); await digits(p, 2000, 'sale-retry-pin'); console.log('kept attempts (want 1):', await count(p)); } },
    { name: 'loading', route, api: { 'GET /crypto/withdraw/assets': 'loading' } },
    { name: 'error', route, api: { 'GET /crypto/withdraw/assets': refuse(500, 'Something went wrong. Please try again.') }, wait: 14000 },
    { name: 'offline', route, api: { 'GET /crypto/withdraw/assets': 'offline', 'GET /crypto/trade-assets': 'offline' }, wait: 5000 },
    { name: 'quote-error', route, api: { 'GET /crypto/trade-quote': refuse(502, 'x') }, act: async (p) => { await type(p); await p.waitForTimeout(1500); } },
    { name: 'empty', route, api: { 'GET /crypto/withdraw/assets': { data: [] } }, wait: 4000 },
    { name: 'paused', route, api: { 'GET /platform/settings': { data: { ...settings, tradingEnabled: false } } } },
    { name: 'unverified', route, api: { 'GET /user/me': { ...me, profile: { ...me.profile, identityVerified: false, kycStatus: 'unverified' } } }, dark: false },
    { name: 'country', route, api: { 'GET /crypto/trade-quote': refuse(400, 'Selling crypto is not available in your country yet.') }, act: type },
    { name: 'review-dark', route, act: review },
    { name: 'review-light', route, dark: false, act: review },
    { name: 'review-dark-375', route, width: 375, height: 667, act: review },
    { name: 'pin', route, act: pin },
    { name: 'pin-hold', route, api: { 'POST /crypto/sell': refuse(403, 'Withdrawals are locked after a PIN reset. Please try again in 12 hours.') }, act: send },
    { name: 'pin-wrong', route, api: { 'POST /crypto/sell': refuse(401, 'Incorrect transaction PIN') }, act: async (p) => { await send(p); console.log('kept attempts:', await count(p)); } },
    { name: 'price-moved', route, api: { 'POST /crypto/sell': refuse(409, 'The price moved: this sale would now pay 15,600.00 NGN, below your minimum of 15,708.68 NGN. Get a new quote and try again.') }, act: send },
    { name: 'sale-sending-dark', route, api: { 'POST /crypto/sell': ({ body, count: n }) => { console.log('sent', n, JSON.stringify({ ...body, pin: '(hidden)' })); return sale('SENDING'); } }, act: async (p) => { await send(p); console.log('kept attempts:', await count(p)); } },
    { name: 'sale-received-light', route: `${route}?reference=QDX-7F31A9C2`, dark: false, api: { 'GET /crypto/sell/*': sale('QUIDAX_RECEIVED') } },
    { name: 'sale-paid-dark', route: `${route}?reference=QDX-7F31A9C2`, api: { 'GET /crypto/sell/*': sale('PAID_OUT') } },
    { name: 'sale-attention-dark', route: `${route}?reference=QDX-7F31A9C2`, api: { 'GET /crypto/sell/*': sale('NEEDS_ATTENTION', { needsReview: true }) } },
    { name: 'sale-refunded-dark-375', route: `${route}?reference=QDX-7F31A9C2`, width: 375, api: { 'GET /crypto/sell/*': sale('REFUNDED') } },
    { name: 'checking-dark', route, api: { 'POST /crypto/sell': 'offline' }, act: async (p) => { await send(p); console.log('kept attempts:', await count(p)); } },
    { name: 'checking-reload', route, dark: false, api: { 'POST /crypto/sell': 'offline' }, act: async (p) => { await send(p); await p.reload(); await p.waitForTimeout(4000); } },
    { name: 'checking-ended', route, api: { 'POST /crypto/sell': ({ body, count: n }) => { console.log('key', n, body.idempotencyKey); return n === 1 ? 'offline' : refuse(409, 'This sale did not go through. Please start a new sale.'); } }, act: async (p) => { await send(p); await p.getByTestId('sale-checking-primary').click(); await p.waitForTimeout(900); await digits(p, 2000, 'sale-retry-pin'); console.log('kept attempts:', await count(p)); } },
    { name: 'checking-found', route, api: { 'POST /crypto/sell': 'offline', 'GET /crypto/trade-transactions': ({ count: n }) => (n === 1 ? none : { data: { items: [{ ...sale('SENDING').data, network: 'TRON' }] } }) }, act: async (p) => { await send(p); await p.waitForTimeout(2000); } },
  ],
};
