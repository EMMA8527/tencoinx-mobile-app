const { me } = require('../fixtures.cjs');

const tiers = { data: [
  { id: 't1', level: 1, title: 'Level 1', dailyLimitLocal: 200000, monthlyLimitLocal: 1000000, requirements: [], documentTypes: [] },
  { id: 't2', level: 2, title: 'Level 2', dailyLimitLocal: 5000000, monthlyLimitLocal: 50000000, requirements: [], documentTypes: [] },
] };
const currency = (id, country, countryCode, phonePrefix, flag, currencyCode, symbol) => ({ id, country, countryCode, phonePrefix, flag, currencyCode, symbol, currencyName: '', isActive: true });
const currencies = { data: [
  currency('c1', 'Ghana', 'GH', '+233', '🇬🇭', 'GHS', 'GH₵'),
  currency('c2', 'Kenya', 'KE', '+254', '🇰🇪', 'KES', 'KSh'),
  currency('c3', 'Nigeria', 'NG', '+234', '🇳🇬', 'NGN', '₦'),
] };
const doc = (type, label, description, flags = {}) => ({ type, label, description, requiresIdNumber: false, requiresDocumentUpload: false, requiresBackImage: false, estimatedMinutes: '5', ...flags });
const kycCountries = { data: [
  { code: 'GH', name: 'Ghana', currency: 'GHS', flag: '🇬🇭', documentTypes: [doc('GHANA_CARD', 'Ghana Card', 'National identity card', { requiresIdNumber: true, requiresDocumentUpload: true, requiresBackImage: true })] },
  { code: 'NG', name: 'Nigeria', currency: 'NGN', flag: '🇳🇬', documentTypes: [
    doc('BVN', 'BVN', '11-digit bank verification number', { requiresIdNumber: true }),
    doc('NIN', 'NIN', '11-digit national identity number', { requiresIdNumber: true }),
    doc('INTERNATIONAL_PASSPORT', 'International passport', 'The photo page', { requiresIdNumber: true, requiresDocumentUpload: true }),
  ] },
] };

/** GET /user/me with changes to the user and the profile. */
const meWith = (profile = {}, user = {}) => ({
  ...me, fullName: 'Emma Paul', nameEditable: true, settings: { dojah_widget_id: 'mock-widget' }, ...user,
  profile: { ...me.profile, kycStatus: 'PENDING', identityVerified: false, idVerificationIsProcessing: false, reviewMessage: null, idVerificationMsg: null, address: null, addressDeclaredAt: null, ...profile },
});
const address = { address: '12 Allen Avenue', city: 'Ikeja', state: 'Lagos', addressDeclaredAt: '2026-12-14T00:00:00Z' };
const VERIFY = '/kyc-verification/verification';
const as = (profile, user) => ({ 'GET /user/me': meWith(profile, user) });
const button = (page, name) => page.getByRole('button', { name, exact: true });

const openIdentity = async (page) => { await page.getByTestId('verify-identity').click(); await page.waitForTimeout(600); };
const sendPhoneCode = async (page) => { await page.getByTestId('send-otp-btn').click(); await page.waitForTimeout(900); };
const typePin = async (page, pin) => { for (const digit of pin) await button(page, digit).click(); await page.waitForTimeout(500); };
const toPin = async (page) => {
  await page.getByTestId('send-otp-btn').click();
  await page.waitForTimeout(900);
  await page.getByTestId('pin-otp').fill('123456');
  await page.getByTestId('pin-code-continue').click();
  await page.waitForTimeout(500);
};
// The WebView does not exist on web: this shows the frame around it. The camera answer is faked.
const openWidget = async (page) => {
  await openIdentity(page);
  await page.evaluate(() => { navigator.mediaDevices.getUserMedia = async () => new MediaStream(); });
  await page.getByText('NIN', { exact: true }).first().click();
  await page.getByTestId('start-identity-check').click();
  await page.waitForTimeout(1500);
};
const ok = { message: 'ok' };

module.exports = {
  api: {
    'GET /platform/kyc-tier-rules/*': tiers, 'GET /platform/fiat-currencies': currencies, 'GET /kyc/countries': kycCountries,
    'GET /user/me': meWith(),
    'POST /profile/phone-number/otp': ok, 'POST /profile/phone-number/verify': ok,
    'POST /user/forgot-pin': ok, 'POST /user/reset-pin': ok, 'PUT /profile/address': ok, 'PATCH /user/me/name': ok,
  },
  shots: [
    { name: 'overview-identity-dark', route: VERIFY },
    { name: 'overview-identity-light', route: VERIFY, dark: false },
    { name: 'overview-phone-dark-375', route: VERIFY, width: 375, api: as({ phoneVerified: false }) },
    { name: 'overview-checking-name', route: VERIFY, api: as({ idVerificationIsProcessing: true, reviewMessage: 'We are reviewing your identity verification. We will let you know once it is complete.' }) },
    { name: 'overview-refused-light', route: VERIFY, dark: false, api: as({ kycStatus: 'FAILED', reviewMessage: 'The photo of your ID is not clear enough to read.' }) },
    { name: 'overview-done', route: VERIFY, api: as({ identityVerified: true, kycStatus: 'VERIFIED', kycLevel: 2, ...address }, { nameEditable: false }) },
    { name: 'overview-loading', route: VERIFY, api: { 'GET /user/me': ({ count }) => (count === 1 ? 'offline' : 'loading') } },
    { name: 'overview-error', route: VERIFY, api: { 'GET /user/me': 'offline' } },
    { name: 'identity-dark', route: VERIFY, height: 1000, act: async (page) => { await openIdentity(page); await page.getByText('International passport').first().click(); } },
    { name: 'identity-camera-off-light', route: VERIFY, dark: false, act: async (page) => { await openIdentity(page); await page.getByText('NIN', { exact: true }).first().click(); await page.getByTestId('start-identity-check').click(); await page.waitForTimeout(800); } },
    { name: 'identity-list-failed', route: VERIFY, wait: 2500, api: { 'GET /kyc/countries': { $status: 400, body: { message: 'Sign in again to continue.' } } }, act: async (page) => { await openIdentity(page); await page.waitForTimeout(8000); } },
    { name: 'name-sheet', route: VERIFY, api: { 'PATCH /user/me/name': { $status: 422, body: { message: ['Enter your first and last name'] } } }, act: async (page) => { await openIdentity(page); await page.getByTestId('identity-name').click(); await page.waitForTimeout(600); await page.getByTestId('full-name').fill('Emma'); await page.getByTestId('save-name').click(); await page.waitForTimeout(600); } },
    { name: 'address-errors', route: VERIFY, act: async (page) => { await button(page, 'Add your home address').click(); await page.waitForTimeout(400); await page.getByTestId('address-street').fill('12'); await page.getByTestId('save-address').click(); } },
    { name: 'widget-frame', route: VERIFY, act: openWidget },
    { name: 'widget-not-set-up-light', route: VERIFY, dark: false, api: as({}, { settings: { dojah_widget_id: null } }), act: openWidget },
    { name: 'phone-light', route: '/profile/verify-phone', dark: false },
    { name: 'phone-taken', route: '/profile/verify-phone', api: { 'POST /profile/phone-number/otp': { $status: 409, body: { message: 'This phone number is already linked to another account' } } }, act: sendPhoneCode },
    { name: 'phone-code-wrong', route: '/profile/verify-phone', api: { 'POST /profile/phone-number/verify': { $status: 400, body: { message: 'The verification code is invalid or has expired.' } } }, act: async (page) => { await sendPhoneCode(page); await page.getByTestId('phone-otp').fill('123456'); await page.waitForTimeout(800); } },
    { name: 'phone-done', route: '/profile/verify-phone', act: async (page) => { await sendPhoneCode(page); await page.getByTestId('phone-otp').fill('123456'); await page.waitForTimeout(1200); } },
    { name: 'pin-request', route: '/profile/reset-pin' },
    { name: 'pin-throttled-light', route: '/profile/reset-pin', dark: false, api: { 'POST /user/forgot-pin': { $status: 429, body: { message: 'Too many requests. Please wait a moment and try again.' } } }, act: async (page) => { await page.getByTestId('send-otp-btn').click(); await page.waitForTimeout(800); } },
    { name: 'pin-mismatch', route: '/profile/reset-pin', act: async (page) => { await toPin(page); await typePin(page, '2580'); await typePin(page, '2581'); } },
    { name: 'pin-request-light', route: '/profile/reset-pin', dark: false },
    { name: 'pin-repeat-375', route: '/profile/reset-pin', width: 375, height: 667, act: async (page) => { await toPin(page); await typePin(page, '2580'); } },
    { name: 'pin-done-light', route: '/profile/reset-pin', dark: false, act: async (page) => { await toPin(page); await typePin(page, '2580'); await typePin(page, '2580'); await page.waitForTimeout(900); } },
    { name: 'pin-done', route: '/profile/reset-pin', act: async (page) => { await toPin(page); await typePin(page, '2580'); await typePin(page, '2580'); await page.waitForTimeout(900); } },
    { name: 'pin-unknown', route: '/profile/reset-pin', api: { 'POST /user/reset-pin': 'offline' }, act: async (page) => { await toPin(page); await typePin(page, '2580'); await typePin(page, '2580'); await page.waitForTimeout(900); } },
  ],
};
