/** Pay tab and Add money. Shapes copied from pay.service.ts, transaction-history.util.ts and platform.service.ts. */
const { me, overview } = require('../fixtures.cjs');

const tx = (n, over) => ({
  id: `t${n}`, type: 'DEPOSIT', reference: `FLW-MOCK-${n}`, icon: 'deposit', title: 'Deposit', sub: 'Via Bank Transfer', status: 'COMPLETED', statusLabel: 'Completed',
  amountLocal: '49950.00', totalAmount: '50000.00', fee: '50.00', formattedAmount: '+₦49,950.00', direction: 'credit', currency: 'NGN', symbol: '₦',
  date: '2026-12-14T08:00:00.000Z', time: '2 hours ago', hasReceipt: true, ...over,
});
const items = [
  tx(1),
  tx(2, { type: 'SEND', title: 'Sent to @tundeo', sub: 'Fiat Transfer', formattedAmount: '-₦5,000.00', amountLocal: '5000.00', totalAmount: '5000.00', fee: '0.00', direction: 'debit', time: '5 hours ago' }),
  tx(3, { type: 'WITHDRAW', title: 'Withdrawal', status: 'PROCESSING', statusLabel: 'Processing', formattedAmount: '-₦20,300.00', direction: 'debit', time: 'Yesterday', hasReceipt: false }),
  tx(4, { type: 'WITHDRAW', title: 'Withdrawal', status: 'FAILED', statusLabel: 'Failed', formattedAmount: '-₦10,150.00', direction: 'debit', time: '2 days ago', hasReceipt: false }),
];
const history = (rows) => ({ success: true, data: { currency: 'NGN', symbol: '₦', items: rows, total: rows.length, page: 1, limit: 10, totalPages: 1 } });
const full = {
  ...overview, accountStatus: 'ACTIVE', actions: ['deposit', 'withdraw', 'send'],
  quickSend: [{ id: 'q1', name: 'Tunde', username: '@tundeo', avatar: null }, { id: 'q2', name: 'Amaka', username: '@amaka_n', avatar: null }, { id: 'q3', name: 'Chidi', username: '@chidi', avatar: null }],
};
const ng = { id: 'c1', country: 'Nigeria', countryCode: 'NG', currencyName: 'Nigerian Naira', currencyCode: 'NGN', symbol: '₦', phonePrefix: '+234', isActive: true, depositEnabled: true, withdrawEnabled: true, paymentMethods: ['bank_transfer'], minDeposit: 500, maxDeposit: 5000000, minWithdraw: 1000, maxWithdraw: 2000000 };
const settings = (over) => ({ data: { tradingEnabled: true, cryptoWithdrawalsEnabled: true, cryptoDepositsEnabled: true, fiatDepositsEnabled: true, fiatSendEnabled: true, fiatWithdrawalsEnabled: true, maintenanceMode: false, fiatWithdrawFeePercent: 1.5, fiatDepositMax: 5000000, ...over } });
const bank = { bankName: 'Wema Bank', accountName: 'Emma Adaeze Paul', accountNumber: '8230456719' };
const deposit = (BANK_TRANSFER, MOBILE_MONEY = null) => ({ success: true, data: { BANK_TRANSFER, MOBILE_MONEY } });
const person = (over) => ({ ...me, profile: { ...me.profile, ...over } });
const unverified = person({ kycStatus: 'unverified', identityVerified: false });
const VA = 'POST /profile/virtual-account';
const create = async (page) => { await page.getByTestId('deposit-create').click(); };

module.exports = {
  api: {
    'GET /user/overview': { data: full }, 'GET /platform/settings': settings(), 'GET /platform/fiat-currencies': { success: true, data: [ng] },
    'GET /pay/transactions': history(items), 'GET /pay/deposit': deposit(bank), 'GET /profile/notifications': { data: [] }, 'GET /profile/notifications/types': { data: [] },
  },
  shots: [
    { name: 'tab-dark', route: '/pay', height: 1060 },
    { name: 'tab-light', route: '/pay', dark: false, height: 1060 },
    { name: 'tab-dark-375-hidden', route: '/pay', width: 375, height: 1060, storage: { tcx_balance_visible: 'false' } },
    { name: 'tab-loading', route: '/pay', api: { 'GET /user/overview': 'loading', 'GET /pay/transactions': 'loading' } },
    { name: 'tab-new-unverified', route: '/pay', api: { 'GET /user/me': unverified, 'GET /user/overview': { data: { ...full, quickSend: [], wallet: { ...full.wallet, balance: '0.00', availableBalance: '0.00', balanceInUsd: '0.00' } } }, 'GET /pay/transactions': history([]) } },
    { name: 'tab-verify-sheet', route: '/pay', dark: false, api: { 'GET /user/me': unverified }, act: async (page) => { await page.getByTestId('pay-send').click(); } },
    { name: 'tab-no-account-hold', route: '/pay', api: { 'GET /pay/deposit': deposit(null), 'GET /user/overview': { data: { ...full, wallet: { ...full.wallet, availableBalance: '51000.00' } } } } },
    { name: 'tab-offline', route: '/pay', wait: 9000, api: { 'GET /user/overview': 'offline', 'GET /pay/transactions': 'offline', 'GET /pay/deposit': 'offline' } },
    { name: 'tab-paused-toast', route: '/pay', api: { 'GET /platform/settings': settings({ fiatWithdrawalsEnabled: false }) }, act: async (page) => { await page.getByTestId('pay-withdraw').click(); } },
    { name: 'deposit-phone', route: '/pay/deposit-fiat', api: { 'GET /pay/deposit': deposit(null), 'GET /user/me': person({ phoneVerified: false }) } },
    { name: 'deposit-dark', route: '/pay/deposit-fiat', height: 900 },
    { name: 'deposit-light', route: '/pay/deposit-fiat', dark: false, height: 900 },
    { name: 'deposit-dark-375', route: '/pay/deposit-fiat', width: 375, height: 667 },
    { name: 'deposit-loading', route: '/pay/deposit-fiat', api: { 'GET /pay/deposit': 'loading' } },
    { name: 'deposit-create', route: '/pay/deposit-fiat', api: { 'GET /pay/deposit': deposit(null) } },
    { name: 'deposit-creating', route: '/pay/deposit-fiat', dark: false, api: { 'GET /pay/deposit': deposit(null), [VA]: 'loading' }, act: async (page) => {
      // A fast double tap must send one request
      let posts = 0; page.on('request', (r) => { if (r.method() === 'POST' && r.url().includes('virtual-account')) posts += 1; });
      await page.getByTestId('deposit-create').dblclick({ force: true }); await page.waitForTimeout(800); console.log('create requests after a double tap:', posts);
    } },
    { name: 'deposit-created', route: '/pay/deposit-fiat', api: { 'GET /pay/deposit': ({ count }) => deposit(count > 1 ? bank : null), [VA]: { success: true, message: 'Virtual account created successfully' } }, act: create },
    { name: 'deposit-create-refused', route: '/pay/deposit-fiat', api: { 'GET /pay/deposit': deposit(null), [VA]: { $status: 400, body: { message: 'Verify your identity before creating a virtual account' } } }, act: create },
    { name: 'deposit-create-unknown', route: '/pay/deposit-fiat', api: { 'GET /pay/deposit': deposit(null), [VA]: { $status: 502, body: { message: 'Bad gateway' } } }, act: create },
    { name: 'deposit-unverified', route: '/pay/deposit-fiat', api: { 'GET /user/me': unverified } },
    { name: 'deposit-paused', route: '/pay/deposit-fiat', dark: false, api: { 'GET /platform/settings': settings({ fiatDepositsEnabled: false }) } },
    { name: 'deposit-country', route: '/pay/deposit-fiat', api: { 'GET /platform/fiat-currencies': { data: [{ ...ng, depositEnabled: false }] } } },
    { name: 'deposit-mobile', route: '/pay/deposit-fiat', api: { 'GET /user/me': person({ countryCode: 'GH', currencyCode: 'GHS' }), 'GET /platform/fiat-currencies': { data: [{ ...ng, countryCode: 'GH', currencyCode: 'GHS', currencyName: 'Ghanaian Cedi', paymentMethods: ['mobile_money'] }] }, 'GET /pay/deposit': deposit(null, { phonePrefix: '+233', phoneNumber: '233551234567', network: 'MTN', fullname: 'Emma Paul' }) } },
    { name: 'deposit-offline', route: '/pay/deposit-fiat', wait: 6000, api: { 'GET /pay/deposit': 'offline' } },
  ],
};
