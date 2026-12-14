const { me, settings } = require('../fixtures.cjs');

const ROUTE = '/crypto/buy';
const assets = { data: [
  { symbol: 'USDT', name: 'Tether', decimals: 6, logoUrl: null, blockchains: [{ blockchain: 'tron', displayName: 'Tron (TRC20)' }, { blockchain: 'bsc', displayName: 'BNB Smart Chain (BEP20)' }] },
  { symbol: 'USDC', name: 'USD Coin', decimals: 6, logoUrl: null, blockchains: [{ blockchain: 'base', displayName: 'Base' }] },
] };
// getTradeQuote, crypto.service.ts
const quote = ({ url }) => {
  const fiat = url.searchParams.get('amount');
  return { data: { action: 'buy', token: url.searchParams.get('token'), network: url.searchParams.get('network'), fiatCurrency: 'NGN', exchangeRate: null, rateId: 'QDX-1', tokenUsdPrice: null, tokenPriceInLocal: null, fiatAmount: Number(fiat), cryptoAmount: 31.25, total: Number(fiat), netReceived: 31.25, merchantReference: 'tcx-buy-1', fiatAmountExact: fiat, cryptoAmountExact: '31.25' } };
};
// toTradeResponse, crypto.service.ts. `expiresAt` is the proposed field: only the countdown shot sends it
const order = (changes = {}, bank = {}) => ({
  reference: 'RAMP_7f3a91c2', type: 'BUY_CRYPTO', status: 'PENDING', fiatAmount: '50000.00', fiatCurrency: 'NGN', fee: '50', cryptoAmount: '31.25', cryptoCurrency: 'USDT', cryptoNetwork: 'TRON', rate: null,
  createdAt: '2026-12-14T09:55:00.000Z', bankInfo: { accountName: 'Mock Collections', accountNumber: '9900112233', name: 'Mock Bank', amountExpected: '50053.75', reference: 'PAY-8F8102C7', ...bank }, settlementAddress: null, settlementInfo: {}, saleState: null, ...changes,
});
const placed = (changes, bank) => ({ message: 'Buy crypto initiated successfully', data: order(changes, bank) });
const listed = (status) => ({ data: { items: status ? [{ id: 't1', reference: 'RAMP_7f3a91c2', type: 'buy', status, fiatAmount: '50000.00', fiatCurrency: 'NGN', cryptoAmount: '31.25', cryptoCurrency: 'USDT' }] : [], total: status ? 1 : 0 } });

const fill = async (page, amount = '50000') => { await page.getByTestId('buy-amount').fill(amount); await page.waitForTimeout(3200); };
const toReview = async (page) => { await fill(page); await page.getByTestId('buy-continue').click(); await page.waitForTimeout(500); };
const toPin = async (page) => { await toReview(page); await page.getByTestId('buy-place').click(); await page.waitForTimeout(900); };
const enterPin = async (page) => { for (const digit of '1234') await page.getByRole('button', { name: digit, exact: true }).click(); await page.waitForTimeout(2000); };
const toOrder = async (page) => { await toPin(page); await enterPin(page); };
const LIST = 'GET /crypto/trade-transactions';
const ORDER = 'GET /crypto/buy/RAMP_7f3a91c2';
// getBuy, crypto.service.ts
const moves = (status) => ({ data: { ...order({ status: status.toUpperCase() }), needsReview: false, payment: null } });

module.exports = {
  api: {
    'GET /platform/settings': { data: { ...settings, cryptoBuyMin: 1000, cryptoBuyMax: 5000000 } },
    'GET /crypto/trade-assets': assets,
    'GET /crypto/trade-quote': quote,
    'POST /crypto/buy': placed(),
    [LIST]: listed(null),
    [ORDER]: moves('pending'),
  },
  shots: [
    { name: 'form-empty-dark', route: ROUTE },
    { name: 'form-quote-dark', route: ROUTE, act: fill },
    { name: 'form-quote-light', route: ROUTE, dark: false, act: fill },
    { name: 'form-loading', route: ROUTE, api: { 'GET /crypto/trade-assets': 'loading' } },
    { name: 'form-below-limit', route: ROUTE, act: (page) => fill(page, '500') },
    { name: 'form-max-zero-dark', route: ROUTE, api: { 'GET /platform/settings': { data: { ...settings, cryptoBuyMin: 0, cryptoBuyMax: 0 } } }, act: (page) => fill(page) },
    { name: 'form-refused', route: ROUTE, api: { 'GET /crypto/trade-quote': { $status: 400, body: { message: 'Buying crypto is not available in your country yet.' } } }, act: fill },
    { name: 'form-offline', route: ROUTE, api: { 'GET /crypto/trade-quote': 'offline' }, act: fill },
    { name: 'form-paused', route: ROUTE, api: { 'GET /platform/settings': { data: { ...settings, tradingEnabled: false, cryptoBuyMin: 1000, cryptoBuyMax: 5000000 } } } },
    { name: 'form-unverified', route: ROUTE, api: { 'GET /user/me': { ...me, data: undefined, profile: { ...me.profile, identityVerified: false, kycStatus: 'pending' } } } },
    { name: 'review-dark', route: ROUTE, act: toReview },
    { name: 'pin-dark', route: ROUTE, act: toPin },
    { name: 'pin-wrong', route: ROUTE, api: { 'POST /crypto/buy': { $status: 400, body: { message: 'Incorrect transaction PIN' } } }, act: toOrder },
    { name: 'pay-dark-375', route: ROUTE, width: 375, act: toOrder },
    { name: 'pay-dark-tall', route: ROUTE, height: 1150, act: toOrder },
    { name: 'pay-light-countdown', route: ROUTE, dark: false, api: { 'POST /crypto/buy': () => placed({ cryptoAmount: '31.1' }, { expiresAt: new Date(Date.now() + 29 * 60000).toISOString() }) }, act: toOrder },
    { name: 'pay-after-reload', route: ROUTE, act: async (page) => { await toOrder(page); await page.reload(); await page.waitForTimeout(5000); } },
    { name: 'sent-dark', route: ROUTE, act: async (page) => { await toOrder(page); await page.getByTestId('buy-mark-sent').click(); } },
    { name: 'unknown', route: ROUTE, api: { 'POST /crypto/buy': 'offline' }, act: toOrder },
    // Prints each request's fields: the retry must carry the first one's key, and no address may ever be sent
    { name: 'unknown-then-found', route: ROUTE, api: { 'POST /crypto/buy': ({ body, count }) => { console.log('buy request', count, Object.keys(body).join(), body.idempotencyKey, body.amount); return count === 1 ? { $status: 500, body: { message: 'Something went wrong. Please try again.' } } : placed(); } }, act: async (page) => { await toOrder(page); await page.getByRole('button', { name: 'Check my order' }).click(); await page.waitForTimeout(900); await enterPin(page); } },
    // The second answer promises that it did nothing itself: the first order is still followed, under its key
    { name: 'unknown-nothing-done', route: ROUTE, api: { 'POST /crypto/buy': ({ body, count }) => { console.log('key', count, body.idempotencyKey); return count === 1 ? 'offline' : { $status: 503, body: { message: 'Buying is unavailable right now. Please try again later.', code: 'NOTHING_DONE' } }; } }, act: async (page) => { await toOrder(page); await page.getByRole('button', { name: 'Check my order' }).click(); await page.waitForTimeout(900); await enterPin(page); await page.reload(); await page.waitForTimeout(4000); } },
    { name: 'form-open-order', route: ROUTE, act: async (page) => { await toOrder(page); await page.getByRole('button', { name: 'Start another order' }).click(); await page.waitForTimeout(800); } },
    { name: 'confirming', route: ROUTE, api: { [ORDER]: moves('processing') }, act: toOrder },
    { name: 'completed', route: ROUTE, api: { [ORDER]: moves('completed') }, act: toOrder },
    { name: 'expired', route: ROUTE, api: { [ORDER]: moves('cancelled') }, act: toOrder },
    { name: 'form-elsewhere', route: ROUTE, api: { [LIST]: listed('pending') } },
    { name: 'open-by-reference', route: `${ROUTE}?reference=RAMP_7f3a91c2` },
    { name: 'open-not-found', route: `${ROUTE}?reference=RAMP_7f3a91c2`, api: { [ORDER]: { $status: 404, body: { message: 'Purchase not found' } } } },
  ],
};
