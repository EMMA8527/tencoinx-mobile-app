const { me, overview, settings } = require('../fixtures.cjs');
const { fullPhone, never, restart, sameRequest } = require('../attempts.cjs');

const account = (id, bankName, accountNumber, paymentMethod = 'BANK_TRANSFER', accountName = 'PAUL EMMA') => ({
  id, bankName, accountName, accountNumber, paymentMethod, paymentMethodId: 'pm', isDefault: id === 'a1', createdAt: '2026-11-01T00:00:00Z',
});
const accounts = { success: true, data: [account('a1', 'Access Bank', '0123454821'), account('a2', 'Guaranty Trust Bank', '0098767712')] };
const one = { success: true, data: [accounts.data[0]] };
const country = (over) => ({
  id: 'ng', country: 'Nigeria', countryCode: 'NG', flag: '', currencyName: 'Naira', currencyCode: 'NGN', phonePrefix: '+234', lang: 'en', symbol: '₦',
  isActive: true, depositEnabled: true, withdrawEnabled: true, note: '', paymentMethods: ['bank_transfer'], minDeposit: 100, maxDeposit: 5000000,
  minWithdraw: 1000, maxWithdraw: 2000000, ...over,
});
const ghana = country({ id: 'gh', country: 'Ghana', countryCode: 'GH', currencyCode: 'GHS', phonePrefix: '+233', symbol: 'GH₵', paymentMethods: ['bank_transfer', 'mobile_money'], minWithdraw: 10, maxWithdraw: 20000 });
const banks = { success: true, data: [['044', 'Access Bank'], ['058', 'Guaranty Trust Bank'], ['50515', 'Moniepoint MFB'], ['999992', 'OPay Digital Services'], ['011', 'First Bank of Nigeria'], ['033', 'United Bank for Africa'], ['057', 'Zenith Bank']].map(([code, name], id) => ({ id, code, name })) };

const inGhana = {
  'GET /user/me': { ...me, profile: { ...me.profile, countryCode: 'GH', currencyCode: 'GHS' } },
  'GET /user/overview': { data: { ...overview, wallet: { ...overview.wallet, currency: 'GHS', symbol: 'GH₵', balance: '1850.40', availableBalance: '1850.40' } } },
  'GET /profile/payout-accounts': { success: true, data: [account('m1', 'MTN', '233241234567', 'MOBILE_MONEY')] },
  'POST /bank/mobile-money-networks': { success: true, data: [{ network: 'MTN', name: 'MTN' }, { network: 'VODAFONE', name: 'Vodafone' }, { network: 'AIRTELTIGO', name: 'AirtelTigo' }] },
};
const unverified = { 'GET /user/me': { ...me, profile: { ...me.profile, identityVerified: false, kycStatus: 'not_verified' } } };
const refused = (message, status = 400) => ({ $status: status, body: { statusCode: status, message } });
const nothingDone = { $status: 503, body: { statusCode: 503, message: 'Withdrawals are temporarily unavailable. Please try again later.', code: 'NOTHING_DONE' } };

const withdraw = '/pay/withdraw-fiat?code=NGN&symbol=%E2%82%A6';
const methods = '/pay/payment-methods';

const amount = (value) => async (page) => { await page.getByTestId('amount').fill(value); await page.waitForTimeout(300); };
const review = async (page) => { await amount('5000')(page); await page.getByTestId('continue').click(); await page.getByTestId('withdraw').waitFor(); await page.waitForTimeout(500); };
const pin = async (page) => { await review(page); await page.getByTestId('withdraw').click(); await page.waitForTimeout(900); };
const enterPin = async (page) => { for (const digit of '2580') { await page.getByRole('button', { name: digit, exact: true }).first().click(); } await page.waitForTimeout(1500); };
const send = async (page) => { await pin(page); await enterPin(page); };
const typeBank = async (page) => {
  await page.getByTestId('add-bank').click();
  await page.getByTestId('bank').click();
  await page.waitForTimeout(700);
  await page.getByText('Guaranty Trust Bank').last().click();
  await page.waitForTimeout(700);
  await page.getByTestId('account-number').fill('0098767712');
  await page.waitForTimeout(900);
};

const again = async (page) => { await page.getByRole('button', { name: 'Try again' }).click(); await page.waitForTimeout(900); await enterPin(page); };
const another = async (page) => { await page.getByTestId('withdraw-checking-another').click(); await page.waitForTimeout(900); };
const stored = { key: '0193b6a2-6f1e-7c3a-9d4e-2b8f5a1c7e90', sentAt: Date.parse('2026-12-12T13:03:00Z'), amount: '12000.00', fee: '120.00', total: '12120.00', feePercent: 1, accountId: 'a1', accountLabel: 'Access Bank •• 4821', currencySymbol: '₦' };
const waiting = { tcx_open_withdrawals_u1: [stored] };

module.exports = {
  api: {
    'GET /platform/settings': { data: { ...settings, fiatWithdrawalsEnabled: true, fiatWithdrawMin: 1, fiatWithdrawMax: 99000000, fiatWithdrawFeePercent: 1.5 } },
    'GET /platform/fiat-currencies': { success: true, data: [country(), ghana] },
    'GET /profile/payout-accounts': one,
    'POST /bank/list': banks,
    'POST /bank/resolve': { success: true, data: { accountNumber: '0098767712', accountName: 'PAUL EMMA' } },
    'POST /profile/bank-account': { success: true, data: accounts.data[1] },
    'POST /pay/withdraw': { success: true, message: 'Withdrawal initiated successfully', data: {} },
    'DELETE /profile/payout-accounts/*': { success: true },
  },
  shots: [
    { name: 'form-dark', route: withdraw, act: amount('5000') },
    { name: 'form-light', route: withdraw, dark: false, act: amount('5000') },
    { name: 'form-dark-375', route: withdraw, width: 375, height: 667, api: { 'GET /profile/payout-accounts': accounts } },
    { name: 'form-not-enough', route: withdraw, act: amount('70500') },
    { name: 'form-no-accounts', route: withdraw, api: { 'GET /profile/payout-accounts': { success: true, data: [] } } },
    { name: 'form-loading', route: withdraw, api: { 'GET /profile/payout-accounts': 'loading' } },
    { name: 'form-offline', route: withdraw, wait: 5000, api: { 'GET /profile/payout-accounts': 'offline' } },
    { name: 'form-unverified', route: withdraw, api: unverified },
    { name: 'form-paused', route: withdraw, api: { 'GET /platform/settings': { data: { ...settings, fiatWithdrawalsEnabled: false } } } },
    { name: 'form-mobile-money', route: withdraw, api: inGhana, act: amount('250') },
    { name: 'review-dark', route: withdraw, act: review },
    { name: 'review-light', route: withdraw, dark: false, act: review },
    { name: 'pin-wrong', route: withdraw, api: { 'POST /pay/withdraw': refused('Incorrect transaction PIN', 400) }, act: send },
    { name: 'result-hold', route: withdraw, api: { 'POST /pay/withdraw': refused('Withdrawals are locked after a PIN reset. Please try again in 12 hours.', 403) }, act: send },
    { name: 'result-sent', route: withdraw, act: send },
    { name: 'result-checking', route: withdraw, api: { 'POST /pay/withdraw': refused('Something went wrong. Please try again.', 500) }, act: send },
    { name: 'result-try-again', route: withdraw, api: { 'POST /pay/withdraw': 'offline' }, act: async (page) => { await send(page); await page.getByRole('button', { name: 'Try again' }).click(); await page.waitForTimeout(900); } },
    { name: 'result-nothing-done-light', route: withdraw, dark: false, api: { 'POST /pay/withdraw': nothingDone }, act: send },
    // The second answer promises that it did nothing itself: the first withdrawal is still being checked, under its key
    { name: 'result-checking-nothing-done', route: withdraw, api: { 'POST /pay/withdraw': sameRequest(nothingDone) }, act: async (page) => { await send(page); await again(page); } },
    { name: 'result-refused-light', route: withdraw, dark: false, api: { 'POST /pay/withdraw': refused('This exceeds your daily limit of 50000.00 NGN. You can move up to 1200.00 NGN more this day. Verify your identity to raise it.') }, act: send },
    { name: 'restarted-light', route: withdraw, dark: false, api: { 'POST /pay/withdraw': 'offline' }, act: async (page) => { await send(page); await restart(page); } },
    { name: 'restarted-retry-dark', route: withdraw, api: { 'POST /pay/withdraw': sameRequest({ success: true, data: {} }) }, act: async (page) => { await send(page); await restart(page); await again(page); } },
    { name: 'restarted-typed-again-light', route: withdraw, dark: false, api: { 'POST /pay/withdraw': sameRequest({ success: true, data: {} }) }, act: async (page) => { await send(page); await restart(page); await another(page); await send(page); } },
    { name: 'restarted-fee-changed-dark', route: withdraw, storage: waiting, act: async (page) => { await page.getByRole('button', { name: 'Try again' }).click(); await page.waitForTimeout(900); } },
    { name: 'restarted-ended-dark', route: withdraw, storage: waiting, api: { 'POST /pay/withdraw': refused('This withdrawal did not go through. Please start a new withdrawal.', 409) }, act: again },
    { name: 'another-light', route: withdraw, dark: false, storage: waiting, act: another },
    { name: 'another-dark', route: withdraw, storage: waiting, act: another },
    { name: 'another-paused-dark', route: withdraw, storage: waiting, api: { 'GET /platform/settings': { data: { ...settings, fiatWithdrawalsEnabled: false } } }, act: another },
    { name: 'not-saved-dark', route: withdraw, api: { 'POST /pay/withdraw': never }, act: async (page) => { await pin(page); await fullPhone(page); await enterPin(page); } },
    { name: 'methods-dark', route: methods, api: { 'GET /profile/payout-accounts': accounts } },
    { name: 'methods-light', route: methods, dark: false, api: inGhana },
    { name: 'methods-empty-375', route: methods, width: 375, api: { 'GET /profile/payout-accounts': { success: true, data: [] } } },
    { name: 'methods-remove', route: methods, api: { 'GET /profile/payout-accounts': accounts }, act: async (page) => { await page.getByTestId('account-a2').click(); await page.waitForTimeout(700); await page.getByTestId('remove').click(); await page.waitForTimeout(900); } },
    { name: 'methods-details', route: methods, api: { 'GET /profile/payout-accounts': accounts }, act: async (page) => { await page.getByTestId('account-a2').click(); await page.waitForTimeout(700); } },
    { name: 'methods-removed', route: methods, api: { 'GET /profile/payout-accounts': ({ count }) => (count > 1 ? one : accounts) }, act: async (page) => { await page.getByTestId('account-a2').click(); await page.waitForTimeout(700); await page.getByTestId('remove').click(); await page.getByTestId('confirm-remove-confirm').click(); await page.waitForTimeout(900); } },
    { name: 'add-bank-dark', route: methods, act: typeBank },
    { name: 'add-bank-mismatch', route: methods, api: { 'POST /bank/resolve': { success: true, data: { accountName: 'OKAFOR TUNDE' } }, 'POST /profile/bank-account': refused('The name on this bank account does not match your verified name. Use an account in your own name.') }, act: async (page) => { await typeBank(page); await page.getByTestId('save-bank').click(); await page.waitForTimeout(800); } },
    { name: 'add-bank-not-found', route: methods, dark: false, api: { 'POST /bank/resolve': refused('Sorry, recipient account could not be validated. Please try again') }, act: typeBank },
    { name: 'add-mobile-dark', route: `${methods}?add=mobile_money`, api: inGhana },
  ],
};
