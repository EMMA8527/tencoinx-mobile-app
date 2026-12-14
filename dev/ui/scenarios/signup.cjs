// The country shape is fiat_currency_configs as GET /platform/fiat-currencies returns it. Mock values, not real limits.
const country = (id, name, code, flag, prefix, currencyCode, currencyName, symbol) => ({
  id, country: name, countryCode: code, flag, phonePrefix: prefix, currencyCode, currencyName, symbol, lang: 'en', isActive: true,
  depositEnabled: true, withdrawEnabled: true, note: '', paymentMethods: [], minDeposit: 0, maxDeposit: 0, minWithdraw: 0, maxWithdraw: 0,
});
const countries = [
  country('c-gh', 'Ghana', 'GH', '🇬🇭', '+233', 'GHS', 'Cedi', 'GH₵'),
  country('c-ke', 'Kenya', 'KE', '🇰🇪', '+254', 'KES', 'Shilling', 'KSh'),
  country('c-ng', 'Nigeria', 'NG', '🇳🇬', '+234', 'NGN', 'Naira', '₦'),
];
const LIST = 'GET /platform/fiat-currencies';
const SIGNUP = 'POST /auth/signup';

const fill = async (page, change = {}) => {
  const v = { name: 'Emma Paul', phone: '803 123 4567', email: 'emma@example.com', password: 'tencoin2026', confirm: 'tencoin2026', tick: true, ...change };
  await page.getByTestId('signup-name').fill(v.name);
  await page.getByTestId('signup-phone').fill(v.phone);
  await page.getByTestId('signup-email').fill(v.email);
  await page.getByTestId('signup-password').fill(v.password);
  await page.getByTestId('signup-confirm').fill(v.confirm);
  if (v.tick) {
    // The box, not the link inside the label
    await page.getByTestId('signup-terms').click({ position: { x: 10, y: 22 } });
    await page.getByTestId('signup-privacy').click({ position: { x: 10, y: 22 } });
  }
};
const pin = async (page, digits) => { for (const d of digits) await page.getByTestId(`signup-pin-${d}`).click(); };
const next = (page) => page.getByTestId('signup-continue').click();
const toPin = async (page) => { await fill(page); await next(page); await page.waitForTimeout(400); };
const send = async (page) => { await toPin(page); await pin(page, '1357'); await page.waitForTimeout(300); await pin(page, '1357'); };

module.exports = {
  api: {
    [LIST]: { data: countries },
    'GET /platform/settings': { data: { termsVersion: 'mock-terms', privacyVersion: 'mock-privacy' } },
    [SIGNUP]: ({ body }) => {
      console.log('sign-up body keys:', Object.keys(body).join(' '), '| phone', body.phone, '| versions', body.termsVersion, body.privacyVersion);
      return { $status: 201, body: { message: 'Your account has been created successfully. Sign in to continue.', user: { id: 'u1' } } };
    },
  },
  shots: [
    { name: 'onboarding-dark', route: '/auth/onboarding' },
    { name: 'onboarding-light', route: '/auth/onboarding', dark: false },
    { name: 'onboarding-dark-375', route: '/auth/onboarding', width: 375, height: 667 },
    { name: 'signup-dark-full', route: '/auth/signup', height: 1060 },
    { name: 'signup-light-ready', route: '/auth/signup?ref=EMMA2026', dark: false, height: 1060, act: (page) => fill(page) },
    { name: 'signup-dark-375', route: '/auth/signup', width: 375, height: 667 },
    { name: 'signup-dark-errors', route: '/auth/signup', height: 1140, act: async (page) => { await fill(page, { email: 'emma.paul@gmail', confirm: 'tencoin2025', tick: false }); await next(page); } },
    { name: 'signup-countries', route: '/auth/signup', act: async (page) => { await page.getByTestId('signup-phone-country').click(); } },
    { name: 'signup-loading', route: '/auth/signup', api: { [LIST]: 'loading' } },
    { name: 'signup-closed', route: '/auth/signup', api: { [LIST]: { data: [] } } },
    { name: 'signup-load-error', route: '/auth/signup', wait: 11000, api: { [LIST]: 'offline' } },
    { name: 'signup-pin', route: '/auth/signup', act: async (page) => { await toPin(page); await pin(page, '13'); } },
    { name: 'signup-pin-mismatch', route: '/auth/signup', dark: false, act: async (page) => { await toPin(page); await pin(page, '1357'); await page.waitForTimeout(300); await pin(page, '1358'); } },
    { name: 'signup-creating', route: '/auth/signup', api: { [SIGNUP]: 'loading' }, act: send },
    { name: 'signup-email-taken', route: '/auth/signup', api: { [SIGNUP]: { $status: 409, body: { statusCode: 409, message: 'email already registered' } } }, act: send },
    { name: 'signup-throttled', route: '/auth/signup', dark: false, api: { [SIGNUP]: { $status: 429, body: { statusCode: 429, message: 'Too many requests. Please wait a moment and try again.' } } }, act: send },
    { name: 'signup-no-answer', route: '/auth/signup', api: { [SIGNUP]: 'offline' }, act: send },
    { name: 'signup-terms-updated', route: '/auth/signup', height: 1060, api: { [SIGNUP]: { $status: 422, body: { statusCode: 422, message: 'The Terms and Conditions or Privacy Policy have been updated. Refresh to load the current versions, then accept them to continue.' } } }, act: send },
    { name: 'signup-done', route: '/auth/signup', act: send },
  ].map((shot) => ({ signedIn: false, ...shot })),
};
