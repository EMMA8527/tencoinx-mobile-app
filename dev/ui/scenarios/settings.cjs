const { me, settings } = require('../fixtures.cjs');

const HOUR = 3600e3;
const ago = (hours) => new Date(Date.now() - hours * HOUR).toISOString();
const note = (id, hours, type, title, body, metaData, read = false) => ({ id, type, title, body, read, metaData, createdAt: ago(hours) });

/** Real shapes from tencoinx-backend notification-content.ts and dojah.service.ts, dated relative to now. */
const notifications = () => ({
  data: [
    note('n1', 0.5, 'DEPOSIT_BANK_TRANSFER', 'Deposit received', 'Your bank deposit of 25,000.00 NGN has been credited.', { event: 'deposit.credited', reference: 'TCX-DEP-1', amount: '25000.00', currency: 'NGN', method: 'bank' }),
    note('n2', 3, 'GENERAL', 'Crypto purchase completed', '0.00150000 BTC has been sent to your wallet.', { event: 'crypto.buy.completed', reference: 'TCX-BUY-9' }),
    note('n3', 9, 'SYSTEM', 'Identity Verification Approved', 'Your identity has been verified successfully. Level 2 features are now unlocked.', { kycLevel: 2, verifiedAt: ago(9) }, true),
    note('n4', 30, 'WITHDRAW', 'Withdrawal failed', 'Your withdrawal of 5,000.00 NGN could not be completed. Funds have been refunded.', { event: 'withdraw.failed', reference: 'TCX-WD-4' }),
    note('n5', 33, 'GENERAL', 'Transfer sent', 'You sent 10,000.00 NGN to @ada.', { event: 'send.completed', reference: 'TCX-S-2', amount: '10000.00' }, true),
    note('n6', 24 * 6, 'SYSTEM', 'Welcome to TENCOINX', 'Your account is ready.', {}, true),
  ],
});

const types = { data: [{ value: 'WITHDRAW', label: 'Withdrawal' }, { value: 'GENERAL', label: 'General' }, { value: 'SYSTEM', label: 'System' }] };
const flags = { fiatWithdrawalsEnabled: true, cryptoWithdrawalsEnabled: true, fiatDepositsEnabled: true, fiatSendEnabled: true, cryptoDepositsEnabled: true, tradingEnabled: true, cardsEnabled: true, maintenanceMode: false, maintenanceMessage: '' };
const platform = (extra) => ({ data: { ...settings, ...flags, ...extra } });
const serverError = { $status: 500, body: { message: 'Internal server error' } };

module.exports = {
  api: {
    'GET /profile/notifications': notifications,
    'GET /profile/notifications/types': types,
    'GET /platform/settings': platform({}),
    'PUT /profile/notification': { data: {} },
  },
  shots: [
    // Settings
    { name: 'settings-dark', route: '/settings', height: 1500 },
    { name: 'settings-light', route: '/settings', dark: false, height: 1500 },
    { name: 'settings-dark-375', route: '/settings', width: 375, height: 1500 },
    {
      name: 'settings-verification-pending',
      route: '/settings',
      api: { 'GET /user/me': { ...me, profile: { ...me.profile, kycStatus: 'pending', identityVerified: false } } },
    },
    { name: 'settings-logout-sheet', route: '/settings', act: async (page) => { await page.getByRole('button', { name: 'Log out' }).click(); } },
    // Notifications
    { name: 'notifications-dark', route: '/notifications', height: 1100 },
    { name: 'notifications-light', route: '/notifications', dark: false, height: 1100 },
    { name: 'notifications-dark-375', route: '/notifications', width: 375, height: 1100 },
    { name: 'notifications-loading', route: '/notifications', api: { 'GET /profile/notifications': 'loading' } },
    { name: 'notifications-empty', route: '/notifications', api: { 'GET /profile/notifications': { data: [] } } },
    { name: 'notifications-error', wait: 13000, route: '/notifications', api: { 'GET /profile/notifications': serverError } },
    { name: 'notifications-offline', wait: 13000, route: '/notifications', api: { 'GET /profile/notifications': 'offline' } },
    { name: 'notifications-unread', route: '/notifications', height: 900, act: async (page) => { await page.getByRole('tab', { name: /Unread/ }).click(); } },
    // Notification settings
    { name: 'prefs-dark', route: '/notification-preferences', height: 900 },
    { name: 'prefs-light', route: '/notification-preferences', dark: false, height: 900 },
    { name: 'prefs-loading', route: '/notification-preferences', api: { 'GET /user/me': 'loading' } },
    {
      name: 'prefs-save-fails',
      route: '/notification-preferences',
      height: 900,
      api: { 'PUT /profile/notification': serverError },
      act: async (page) => { await page.getByRole('switch', { name: 'Push notifications' }).click(); await page.waitForTimeout(800); },
    },
    // Security and safety
    { name: 'security-dark', route: '/security-safety', height: 2200 },
    { name: 'security-light', route: '/security-safety', dark: false, height: 2200 },
    { name: 'security-report-section', route: '/security-safety?section=report', height: 852, wait: 3500 },
    // Contact support
    { name: 'contact-dark', route: '/support/contact-support' },
    { name: 'contact-ref-dark', route: '/support/contact-support?txRef=TCX-8F3A2C' },
    { name: 'contact-ref-light', route: '/support/contact-support?txRef=TCX-8F3A2C', dark: false },
    // Service status
    { name: 'status-clear-dark', route: '/support/service-status', height: 900 },
    { name: 'status-clear-light', route: '/support/service-status', dark: false, height: 900 },
    { name: 'status-paused-dark', route: '/support/service-status', height: 900, api: { 'GET /platform/settings': platform({ tradingEnabled: false, cardsEnabled: false }) } },
    { name: 'status-maintenance-dark', route: '/support/service-status', height: 900, api: { 'GET /platform/settings': platform({ maintenanceMode: true, maintenanceMessage: 'We are updating our systems. We expect to be back by 14:00.' }) } },
    { name: 'status-loading', route: '/support/service-status', api: { 'GET /platform/settings': 'loading' } },
    { name: 'status-error', wait: 13000, route: '/support/service-status', api: { 'GET /platform/settings': serverError } },
    // Not found
    { name: 'not-found-dark', route: '/this-page-is-not-here' },
  ],
};
