/** Mock coins, balances and addresses for app/crypto/send.tsx and receive.tsx. Not real data. */
const { me, settings } = require('../fixtures.cjs');
const { fullPhone, never, restart, sameRequest, unreadablePhone } = require('../attempts.cjs');

const chain = (slug, name, protocol, chainId) => ({
  slug, name, symbol: slug.toUpperCase(), decimals: 18, onchain: { protocol, chainId }, isTestnet: false, standards: [],
  media: { url: `https://mock.logos.test/${name[0]}.svg`, type: 'image' }, blockExplorer: '',
});
const tron = chain('tron', 'Tron', 'TRON', 0);
const bsc = chain('bsc', 'BNB Smart Chain', 'EVM', 56);
const eth = chain('ethereum', 'Ethereum', 'EVM', 1);
const ton = chain('ton', 'TON', 'TON', 0);
const token = (symbol, name, blockchains) => ({ symbol, name, decimals: 6, isNative: false, standards: [], features: [], media: { url: `https://mock.logos.test/${symbol}.svg`, type: 'image' }, blockchains });
const tokens = { data: [token('USDT', 'Tether', [tron, bsc, eth, ton]), token('BTC', 'Bitcoin', [chain('bitcoin', 'Bitcoin', 'BITCOIN', 0)]), token('ETH', 'Ethereum', [eth, bsc])] };

const held = (slug, chainName, balance) => ({ name: slug, chainName, balance });
const assets = { data: [
  { symbol: 'USDT', name: 'Tether', decimals: 6, blockchains: [held('tron', 'Tron', '15.25'), held('bsc', 'BNB Smart Chain', '5')] },
  { symbol: 'ETH', name: 'Ethereum', decimals: 18, blockchains: [held('ethereum', 'Ethereum', '3.000000000000000001')] },
] };

// Part of the Tron balance and all of the BNB Smart Chain one are on their way out
const leaving = { data: [
  { symbol: 'USDT', name: 'Tether', decimals: 6, blockchains: [{ ...held('tron', 'Tron', '15.25'), available: '10' }, { ...held('bsc', 'BNB Smart Chain', '5'), available: '0' }] },
] };
const nothingDone = { $status: 503, body: { statusCode: 503, message: 'Crypto withdrawals are unavailable right now. Please try again later.', code: 'NOTHING_DONE' } };

const TRON = 'TJRabPrwbZy45sbavfcjinPJC18kjpRTv8';
const EVM = '0x71C7656EC7ab88b098defB751B7401B5f6d8976F';
const wallet = (address, memo = null) => ({ data: { id: 'w1', chain: 'tron', address, memo, protocol: 'TRON' } });
const estimate = ({ url }) => {
  const query = new URL(url).searchParams;
  const amount = query.get('amount');
  const receives = (Number(amount) - 1.2).toFixed(2);
  return { data: { token: query.get('token'), chain: query.get('chain'), amountExact: amount, feeExact: '1.2', feeToken: 'USDT', feeInUsdExact: '1.2', receiveAmountExact: receives } };
};

const api = {
  'GET /crypto/tokens-with-chains': tokens,
  'GET /crypto/withdraw/assets': assets,
  'GET /crypto/withdraw/estimate-fee': estimate,
  'GET /crypto/wallets': wallet(TRON),
  'POST /crypto/withdraw': { data: {} },
  'GET /platform/settings': { data: { ...settings, cryptoSendMin: 1, cryptoSendMax: 50000 } },
};

const unverified = { ...me, profile: { ...me.profile, identityVerified: false, kycStatus: 'not_started' } };

const pick = async (page, testId) => { await page.getByTestId(testId).click(); await page.waitForTimeout(500); };
const pickNetwork = async (page, slug) => { await pick(page, 'send-network'); await pick(page, `send-network-sheet-${slug}`); };
const fill = async (page, { slug = 'tron', address = TRON, amount = '10' } = {}) => {
  await pickNetwork(page, slug);
  await page.getByTestId('send-address').fill(address);
  await page.getByTestId('send-amount').fill(amount);
  await page.getByTestId('send-amount').blur();
  await page.waitForTimeout(1500);
};
const toReview = async (page) => { await fill(page); await pick(page, 'send-review-button'); };
const toPin = async (page) => { await toReview(page); await pick(page, 'send-confirm'); };
const enterPin = async (page) => { for (const digit of '1234') await page.getByRole('button', { name: digit, exact: true }).click(); await page.waitForTimeout(1500); };
const submit = async (page) => { await toPin(page); await enterPin(page); };
const again = async (page) => { await page.getByRole('button', { name: 'Try again' }).click(); await page.waitForTimeout(900); await enterPin(page); };
const ended = { $status: 409, body: { message: 'This withdrawal did not go through. Please start a new withdrawal.' } };
const stored = { key: '0193b6a2-6f1e-7c3a-9d4e-2b8f5a1c7e90', sentAt: Date.parse('2026-12-12T13:03:00Z'), token: 'USDT', chain: 'bsc', networkName: 'BNB Smart Chain', address: EVM, amount: '4.5' };
const receiveOn = (slug) => async (page) => { await pick(page, `receive-network-${slug}`); await page.waitForTimeout(800); };

module.exports = {
  api,
  shots: [
    { name: 'receive-choose-dark', route: '/crypto/receive' },
    { name: 'receive-address-dark', route: '/crypto/receive', act: receiveOn('tron') },
    { name: 'receive-address-light', route: '/crypto/receive', dark: false, act: receiveOn('tron') },
    { name: 'receive-address-dark-375', route: '/crypto/receive', width: 375, act: receiveOn('bsc'), api: { 'GET /crypto/wallets': wallet(EVM) } },
    { name: 'receive-memo-dark', route: '/crypto/receive', height: 1100, act: receiveOn('ton'), api: { 'GET /crypto/wallets': wallet('UQBvW8Z5huBkMJYdnfAEM5JqTNkuWX3diqYENkWsIL0XggGG', '10482213') } },
    { name: 'receive-creating-dark', route: '/crypto/receive', act: receiveOn('tron'), api: { 'GET /crypto/wallets': { $status: 503, body: { message: 'Your wallet is still being set up. Please try again in a moment.' } } } },
    { name: 'receive-failed-dark', route: '/crypto/receive', act: receiveOn('tron'), api: { 'GET /crypto/wallets': { $status: 400, body: { message: 'Unsupported chain: tron' } } } },
    { name: 'receive-unverified-dark', route: '/crypto/receive', api: { 'GET /user/me': unverified } },
    // The profile on the phone still says verified; the server does not
    { name: 'receive-identity-refused-light', route: '/crypto/receive', dark: false, act: receiveOn('tron'), api: { 'GET /crypto/wallets': { $status: 400, body: { message: 'Verify your identity before receiving crypto' } } } },
    { name: 'receive-no-address-unverified-dark', route: '/crypto/receive', act: receiveOn('tron'), api: { 'GET /crypto/wallets': wallet(null), 'GET /user/me': ({ count }) => (count > 1 ? unverified : me) } },
    { name: 'receive-no-address-verified-dark', route: '/crypto/receive', act: receiveOn('tron'), api: { 'GET /crypto/wallets': wallet(null) } },
    { name: 'receive-paused-light', route: '/crypto/receive', dark: false, api: { 'GET /platform/settings': { data: { ...settings, cryptoDepositsEnabled: false } } } },
    { name: 'receive-loading-dark', route: '/crypto/receive', api: { 'GET /crypto/tokens-with-chains': 'loading' } },

    { name: 'send-form-dark', route: '/crypto/send' },
    { name: 'send-leaving-part-dark', route: '/crypto/send', height: 1000, api: { 'GET /crypto/withdraw/assets': leaving }, act: async (page) => { await fill(page); await page.getByLabel('Use all your USDT on Tron').click(); await page.waitForTimeout(1500); } },
    { name: 'send-leaving-part-light-375', route: '/crypto/send', dark: false, width: 375, height: 1000, api: { 'GET /crypto/withdraw/assets': leaving }, act: (page) => fill(page, { amount: '12' }) },
    { name: 'send-leaving-hidden-dark', route: '/crypto/send', height: 1000, storage: { tcx_balance_visible: 'false' }, api: { 'GET /crypto/withdraw/assets': leaving }, act: (page) => pickNetwork(page, 'tron') },
    { name: 'send-leaving-all-dark', route: '/crypto/send', height: 1000, api: { 'GET /crypto/withdraw/assets': leaving }, act: (page) => pickNetwork(page, 'bsc') },
    { name: 'send-leaving-sheet-light', route: '/crypto/send', dark: false, api: { 'GET /crypto/withdraw/assets': leaving }, act: (page) => pick(page, 'send-network') },
    { name: 'send-max-zero-dark', route: '/crypto/send', height: 1000, api: { 'GET /platform/settings': { data: { ...settings, cryptoSendMin: 0, cryptoSendMax: 0 } } }, act: (page) => fill(page) },
    { name: 'send-nothing-done-light', route: '/crypto/send', dark: false, api: { 'POST /crypto/withdraw': nothingDone }, act: submit },
    { name: 'send-nothing-done-second-dark', route: '/crypto/send', api: { 'POST /crypto/withdraw': sameRequest(nothingDone) }, act: async (page) => { await submit(page); await again(page); } },
    { name: 'send-restarted-light', route: '/crypto/send', dark: false, api: { 'POST /crypto/withdraw': 'offline' }, act: async (page) => { await submit(page); await restart(page); } },
    { name: 'send-restarted-dark-375', route: '/crypto/send', width: 375, height: 667, api: { 'POST /crypto/withdraw': 'offline' }, act: async (page) => { await submit(page); await restart(page); } },
    { name: 'send-restarted-paused-dark', route: '/crypto/send', storage: { tcx_open_sends_u1: [stored] }, api: { 'GET /platform/settings': { data: { ...settings, cryptoWithdrawalsEnabled: false } } } },
    { name: 'send-restarted-paused-another-dark', route: '/crypto/send', storage: { tcx_open_sends_u1: [stored] }, api: { 'GET /platform/settings': { data: { ...settings, cryptoWithdrawalsEnabled: false } } }, act: (page) => pick(page, 'send-checking-another') },
    { name: 'send-restarted-retry-light', route: '/crypto/send', dark: false, api: { 'POST /crypto/withdraw': sameRequest({ data: {} }) }, act: async (page) => { await submit(page); await restart(page); await again(page); } },
    // Typed in again from the form, after leaving the check: still the first one's key
    { name: 'send-restarted-typed-again-dark', route: '/crypto/send', api: { 'POST /crypto/withdraw': sameRequest({ data: {} }) }, act: async (page) => { await submit(page); await restart(page); await pick(page, 'send-checking-another'); await submit(page); } },
    { name: 'send-another-dark', route: '/crypto/send', storage: { tcx_open_sends_u1: [stored] }, act: async (page) => { await pick(page, 'send-checking-another'); await page.waitForTimeout(800); } },
    { name: 'send-another-light', route: '/crypto/send', dark: false, storage: { tcx_open_sends_u1: [stored] }, act: async (page) => { await pick(page, 'send-checking-another'); await page.waitForTimeout(800); } },
    { name: 'send-two-open-light', route: '/crypto/send', dark: false, storage: { tcx_open_sends_u1: [stored] }, api: { 'POST /crypto/withdraw': 'offline' }, act: async (page) => { await pick(page, 'send-checking-another'); await submit(page); await pick(page, 'send-checking-another'); } },
    { name: 'send-ended-sheet-dark', route: '/crypto/send', storage: { tcx_open_sends_u1: [stored] }, api: { 'POST /crypto/withdraw': ended }, act: again },
    { name: 'send-ended-closed-dark', route: '/crypto/send', storage: { tcx_open_sends_u1: [stored] }, api: { 'POST /crypto/withdraw': ended }, act: async (page) => { await again(page); await page.keyboard.press('Escape'); await page.waitForTimeout(1000); } },
    { name: 'send-not-saved-light', route: '/crypto/send', dark: false, api: { 'POST /crypto/withdraw': never }, act: async (page) => { await toPin(page); await fullPhone(page); await enterPin(page); } },
    { name: 'send-unreadable-light', route: '/crypto/send', dark: false, act: unreadablePhone },
    { name: 'send-unreadable-dark', route: '/crypto/send', act: unreadablePhone },
    { name: 'send-other-customer-dark', route: '/crypto/send', storage: { tcx_open_sends_u2: [stored] } },
    { name: 'send-filled-dark', route: '/crypto/send', act: (page) => fill(page) },
    { name: 'send-filled-light', route: '/crypto/send', dark: false, act: (page) => fill(page) },
    { name: 'send-filled-dark-375', route: '/crypto/send', width: 375, act: (page) => fill(page, { slug: 'bsc', address: EVM, amount: '4.5' }) },
    { name: 'send-wrong-network-dark', route: '/crypto/send', act: (page) => fill(page, { address: EVM, amount: '400' }) },
    { name: 'send-network-changed-dark', route: '/crypto/send', act: async (page) => { await fill(page); await pickNetwork(page, 'bsc'); } },
    { name: 'send-fee-refused-dark', route: '/crypto/send', act: (page) => fill(page), api: { 'GET /crypto/withdraw/estimate-fee': { $status: 400, body: { message: 'Unable to estimate the network fee' } } } },
    { name: 'send-review-dark', route: '/crypto/send', act: toReview },
    { name: 'send-review-light', route: '/crypto/send', dark: false, act: toReview },
    { name: 'send-pin-wrong-dark', route: '/crypto/send', act: submit, api: { 'POST /crypto/withdraw': { $status: 401, body: { message: 'Incorrect transaction PIN' } } } },
    { name: 'send-hold-dark', route: '/crypto/send', act: submit, api: { 'POST /crypto/withdraw': { $status: 403, body: { message: 'Withdrawals are locked after a PIN reset. Please try again in 12 hours.' } } } },
    { name: 'send-accepted-dark', route: '/crypto/send', act: submit },
    { name: 'send-unknown-dark', route: '/crypto/send', act: submit, api: { 'POST /crypto/withdraw': 'offline' } },
    { name: 'send-scanner-refused-dark', route: '/crypto/send', act: async (page) => { await pick(page, 'send-scan'); await page.waitForTimeout(1500); } },
    { name: 'send-below-minimum-dark', route: '/crypto/send', act: (page) => fill(page, { amount: '0.5' }) },
    { name: 'send-paused-dark', route: '/crypto/send', api: { 'GET /platform/settings': { data: { ...settings, cryptoWithdrawalsEnabled: false } } } },
    { name: 'send-offline-dark', route: '/crypto/send', wait: 6000, api: { 'GET /crypto/withdraw/assets': 'offline' } },
    { name: 'send-network-sheet-dark', route: '/crypto/send', act: (page) => pick(page, 'send-network') },
    { name: 'send-empty-dark', route: '/crypto/send', api: { 'GET /crypto/withdraw/assets': { data: [] } } },
    { name: 'send-error-dark', route: '/crypto/send', wait: 6000, api: { 'GET /crypto/withdraw/assets': { $status: 400, body: { message: 'Crypto balances are unavailable right now.' } } } },
    { name: 'send-unverified-light', route: '/crypto/send', dark: false, api: { 'GET /user/me': { ...me, profile: { ...me.profile, identityVerified: false, kycStatus: 'not_started' } } } },
  ],
};
