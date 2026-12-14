const returning = { tcx_last_email: 'emma@example.com', tcx_user_id: '7b0f4c52-5a0e-4a56-9a53-0c3f5d2f8a11' };
const refused = (status, message) => ({ $status: status, body: { statusCode: status, message } });
const sent = { success: true, statusCode: 200, message: 'If an account with this email exists, you will receive an OTP  code.', userId: returning.tcx_user_id };
const BAD_CODE = 'The verification code is invalid or has expired.';

const typePin = async (page) => { for (const d of '2580') await page.getByTestId(`login-pin-pad-${d}`).click(); };
const fillLogin = async (page) => {
  await page.getByTestId('login-email').fill('emma@example.com');
  await page.getByTestId('login-password-field').fill('vault2026');
};
const toCode = async (page) => {
  await fillLogin(page);
  await page.getByTestId('login-submit').click();
  await page.getByTestId('login-code-input').waitFor();
};
const typeCode = async (page) => { await page.getByTestId('login-code-input').fill('482913'); };
const fillReset = async (page) => {
  await page.getByTestId('reset-code').fill('482913');
  await page.getByTestId('reset-new-password').fill('vault2026');
  await page.getByTestId('reset-confirm-password').fill('vault2026');
};

module.exports = {
  api: { 'POST /auth/signin': sent, 'POST /auth/forgot-password': { success: true, message: sent.message } },
  shots: [
    { name: 'pin-dark', route: '/auth/login', storage: returning },
    { name: 'pin-light', route: '/auth/login', storage: returning, dark: false },
    { name: 'pin-dark-375', route: '/auth/login', storage: returning, width: 375, height: 667 },
    { name: 'pin-throttled', route: '/auth/login', storage: returning, act: typePin, api: { 'POST /auth/signin/pin': refused(429, 'Too many incorrect PIN attempts. Try again in 12 minutes.') } },
    { name: 'pin-locked', route: '/auth/login', storage: returning, act: typePin, api: { 'POST /auth/signin/pin': refused(403, 'PIN sign-in is locked after too many incorrect attempts. Sign in with your password and email code to unlock it.') } },
    { name: 'pin-switch', route: '/auth/login', storage: returning, act: async (page) => { await page.getByTestId('login-switch-account').click(); } },
    { name: 'password-dark', route: '/auth/login?reason=session-expired' },
    { name: 'password-light-refused', route: '/auth/login', dark: false, api: { 'POST /auth/signin': refused(401, 'Invalid credentials.') }, act: async (page) => { await fillLogin(page); await page.getByTestId('login-submit').click(); } },
    { name: 'password-slow', route: '/auth/login', api: { 'POST /auth/signin': 'loading' }, act: async (page) => { await fillLogin(page); await page.getByTestId('login-submit').click(); await page.waitForTimeout(8500); } },
    { name: 'password-after-pin', route: '/auth/login', storage: returning, act: async (page) => { await page.getByTestId('login-use-password').click(); } },
    { name: 'switch-account-done', route: '/auth/login', storage: returning, act: async (page) => {
      await page.getByTestId('login-switch-account').click();
      await page.getByTestId('login-switch-confirm').click();
      await page.getByTestId('login-email').waitFor();
      console.log('   remembered email after the switch:', await page.evaluate(() => localStorage.getItem('tcx_last_email')));
    } },
    // Another account's password is accepted on a phone that remembers Emma: her details are gone before the code step
    { name: 'other-account-code', route: '/auth/login', storage: returning, act: async (page) => {
      await page.getByTestId('login-use-password').click();
      await page.getByTestId('login-email').fill('tolu@example.com');
      await page.getByTestId('login-password-field').fill('vault2026');
      await page.getByTestId('login-submit').click();
      await page.getByTestId('login-code-input').waitFor();
      console.log('   remembered email and id after another log-in:', await page.evaluate(() => [localStorage.getItem('tcx_last_email'), localStorage.getItem('tcx_user_id')]));
    } },
    { name: 'code-dark', route: '/auth/login', act: toCode },
    { name: 'code-light-expired', route: '/auth/login', dark: false, api: { 'POST /auth/signin/verify': refused(400, BAD_CODE) }, act: async (page) => { await toCode(page); await typeCode(page); } },
    { name: 'forgot-offline', route: '/auth/forgot-password', api: { 'POST /auth/forgot-password': 'offline' }, act: async (page) => { await page.getByTestId('forgot-email').fill('emma@example.com'); await page.getByTestId('forgot-submit').click(); } },
    { name: 'reset-dark-375', route: '/auth/reset-password?email=emma@example.com', width: 375 },
    { name: 'reset-light-expired', route: '/auth/reset-password?email=emma@example.com', dark: false, api: { 'POST /auth/reset-password': refused(400, BAD_CODE) }, act: async (page) => { await fillReset(page); await page.getByTestId('reset-submit').click(); } },
    { name: 'reset-done', route: '/auth/reset-password?email=emma@example.com', api: { 'POST /auth/reset-password': { success: true, message: 'Your password has been updated.' } }, act: async (page) => { await fillReset(page); await page.getByTestId('reset-submit').click(); } },
    { name: 'new-phone-dark', route: '/device-switch' },
  ].map((shot) => ({ signedIn: false, ...shot })),
};
