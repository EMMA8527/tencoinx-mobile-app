/** Push notifications as a phone shows them. Needs services/push.web.ts (dev/ui/README.md). Nothing is sent anywhere. */
const { me, settings } = require('../fixtures.cjs');
const withdrawals = require('./withdraw.cjs').api;

const prefs = '/notification-preferences';
const profile = (pushNotificationEnable) => ({ ...me, profile: { ...me.profile, pushNotificationEnable, transactionNotificationEnable: true } });
const say = (label, answer = { data: {} }) => ({ body }) => { console.log(label, JSON.stringify(body)); return answer; };
const REGISTER = 'PUT /profile/push-notification-token';
const SWITCH = 'PUT /profile/notification';
const deliver = (title, body, data) => (page) => page.evaluate((args) => window.devPush(...args), [title, body, data]);
const digits = async (page, pin) => { for (const digit of pin) await page.getByRole('button', { name: digit, exact: true }).first().click(); };

/** Withdraws, goes back to a tab and waits for the question. */
const withdrawThenHome = async (page) => {
  await page.getByTestId('amount').fill('5000');
  await page.getByTestId('continue').click();
  await page.getByTestId('withdraw').click();
  await page.waitForTimeout(900);
  await digits(page, '2580');
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Done' }).last().click();
  await page.waitForTimeout(3000);
};
const withdraw = '/pay/withdraw-fiat?code=NGN&symbol=%E2%82%A6';

module.exports = {
  api: {
    ...withdrawals,
    'GET /platform/settings': { data: { ...settings, fiatWithdrawalsEnabled: true, fiatWithdrawMin: 1, fiatWithdrawMax: 99000000, fiatWithdrawFeePercent: 1.5 } },
    'GET /user/me': profile(false),
    [REGISTER]: say('registered'),
    [SWITCH]: say('switch saved'),
  },
  shots: [
    { name: 'prefs-on-dark', route: prefs, height: 900, storage: { dev_push: 'on' }, api: { 'GET /user/me': profile(true) } },
    { name: 'prefs-off-light', route: prefs, dark: false, height: 900, storage: { dev_push: 'off' }, api: { 'GET /user/me': profile(true) } },
    { name: 'prefs-off-dark-375', route: prefs, width: 375, height: 900, storage: { dev_push: 'off' }, api: { 'GET /user/me': profile(true) } },
    { name: 'prefs-askable-dark', route: prefs, height: 900, storage: { dev_push: 'askable' } },
    { name: 'prefs-web-dark', route: prefs, height: 900 },
    { name: 'prefs-explain-light', route: prefs, dark: false, storage: { dev_push: 'askable' }, act: (page) => page.getByTestId('push-permission').click() },
    {
      name: 'prefs-turned-on', route: prefs, height: 900, storage: { dev_push: 'askable' },
      api: { 'GET /user/me': ({ count }) => profile(count > 1) },
      act: async (page) => { await page.getByTestId('push-permission').click(); await page.waitForTimeout(600); await page.getByTestId('push-prompt-confirm').click(); await page.waitForTimeout(1500); },
    },
    {
      name: 'prefs-refused', route: prefs, height: 900, storage: { dev_push: 'askable', dev_push_answer: 'off' },
      act: async (page) => { await page.getByTestId('push-permission').click(); await page.waitForTimeout(600); await page.getByTestId('push-prompt-confirm').click(); await page.waitForTimeout(1500); },
    },
    { name: 'asked-after-withdrawal-dark', route: withdraw, storage: { dev_push: 'askable' }, act: withdrawThenHome },
    { name: 'asked-after-withdrawal-light-375', route: withdraw, width: 375, height: 667, dark: false, storage: { dev_push: 'askable' }, act: withdrawThenHome },
    { name: 'not-asked-twice', route: withdraw, storage: { dev_push: 'askable', tcx_push_prompt_seen: '1' }, act: withdrawThenHome },
    { name: 'not-asked-at-launch', route: '/', wait: 5000, storage: { dev_push: 'askable' } },
    { name: 'server-503-silent', route: '/', wait: 5000, storage: { dev_push: 'on' }, api: { [REGISTER]: say('refused 503', { $status: 503, body: { message: 'Push notifications cannot be turned on right now. Please try again later.' } }) } },
    { name: 'received-dark', route: '/', storage: { dev_push: 'on' }, act: deliver('Deposit received', 'Your bank deposit of 25,000.00 NGN has been credited.', { event: 'deposit.credited', reference: 'TCX-1' }) },
    { name: 'received-light', route: '/', dark: false, storage: { dev_push: 'on' }, act: deliver('Withdrawal failed', 'Your withdrawal of 5,000.00 NGN could not be completed. Funds have been refunded.', { event: 'withdraw.failed', reference: 'TCX-2' }) },
    { name: 'received-then-tapped', route: '/', storage: { dev_push: 'on' }, act: async (page) => { await deliver('Crypto purchase completed', '0.0015 BTC has been sent to your wallet.', { event: 'crypto.buy.completed' })(page); await page.waitForTimeout(400); await page.getByTestId('toast').click(); await page.waitForTimeout(1200); } },
    { name: 'cold-start-tap', route: '/', wait: 5000, storage: { dev_push: 'on', dev_push_cold: { event: 'crypto.deposit.credited', reference: 'TCX-3' } } },
    { name: 'cold-start-hostile', route: '/', wait: 5000, storage: { dev_push: 'on', dev_push_cold: { event: 'x', url: 'https://example.test', pathname: '/profile/reset-pin' } } },
    {
      name: 'cold-start-tap-login-first', route: '/', signedIn: false,
      storage: { dev_push: 'on', dev_push_cold: { event: 'withdraw.failed' }, tcx_last_email: me.email, tcx_user_id: me.id },
      api: { 'POST /auth/signin/pin': { success: true, user: me, accessToken: 'mock-token', refreshToken: 'mock-refresh', expiresAt: new Date(Date.now() + 864e5).toISOString() } },
      act: async (page) => { console.log('waiting at', new URL(page.url()).pathname); await digits(page, '2580'); await page.waitForTimeout(3500); },
    },
    {
      name: 'logout', route: '/settings', height: 1500, storage: { dev_push: 'on' },
      act: async (page) => {
        page.on('console', (entry) => { if (entry.text().startsWith('devPush')) console.log(entry.text()); });
        await page.getByTestId('settings-logout').click(); await page.waitForTimeout(600);
        await page.getByTestId('settings-logout-sheet-confirm').click(); await page.waitForTimeout(2000);
        console.log('token state left:', await page.evaluate(() => localStorage.getItem('tcx_push_token_state')));
      },
    },
  ],
};
