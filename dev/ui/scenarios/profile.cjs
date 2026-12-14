const { me, overview } = require('../fixtures.cjs');

// Shapes: UserEntity.fromMe and UserProfileEntity (tencoinx-backend/src/modules/user/entity/user.entity.ts)
const devices = [
  { id: 'd1', deviceId: '"ua-1"', deviceName: 'iPhone', platform: 'iOS', lastSeenAt: '2026-12-14T08:12:00Z', isCurrent: true },
  { id: 'd2', deviceId: '"ua-2"', deviceName: 'SM-G991B', platform: 'Android', lastSeenAt: '2026-11-30T17:40:00Z', isCurrent: false },
  { id: 'd3', deviceId: '"ua-3"', deviceName: null, platform: 'Windows', lastSeenAt: '2026-11-02T10:05:00Z', isCurrent: false },
];
const account = (over = {}, profile = {}) => ({
  ...me, uid: 'TCX-8F3K2Q', userType: 'PERSONAL', fullName: 'Emma Paul', verifiedName: 'EMMA GRACE PAUL', nameEditable: false,
  usernameChangeAvailable: true, devices, ...over,
  profile: { ...me.profile, kycLevel: 2, kycStatus: 'VERIFIED', address: '12 Marina Road', city: 'Lagos', state: 'Lagos', addressDeclaredAt: '2026-12-01T00:00:00Z', ...profile },
});
const unverified = account(
  { verifiedName: null, nameEditable: true, devices: [devices[0]] },
  { identityVerified: false, kycLevel: 0, kycStatus: 'PENDING', phoneVerified: false, address: null, state: '--', addressDeclaredAt: null },
);
const empty = { ...overview, wallet: { ...overview.wallet, balance: '0.00' }, crypto: { ...overview.crypto, assets: [] } };
const refused = (status, message) => ({ $status: status, body: { statusCode: status, message } });

const row = (id) => async (page) => { await page.getByTestId(`row-${id}`).click(); await page.waitForTimeout(600); };
const pin = async (page, digits) => { for (const d of digits) await page.getByTestId(`pin-pad-${d}`).click(); await page.waitForTimeout(250); };
const fillPasswords = async (page) => {
  await row('password')(page);
  await page.getByLabel('Current password', { exact: true }).fill('oldpass12');
  await page.getByLabel('New password', { exact: true }).fill('newpass12');
  await page.getByLabel('New password again', { exact: true }).fill('newpass12');
  // Two taps in one go: only one request may leave
  await page.getByTestId('password-sheet-submit').dblclick();
  await page.waitForTimeout(600);
};
const fillDelete = async (page) => {
  await row('delete')(page);
  await page.getByLabel('Your password', { exact: true }).fill('wrongpass1');
  await page.getByRole('checkbox').click();
  await page.getByTestId('delete-sheet-confirm').click();
  await page.waitForTimeout(600);
};

let passwordCalls = 0;

module.exports = {
  api: { 'GET /user/me': account() },
  shots: [
    { name: 'profile-dark', route: '/profile', height: 1060 },
    { name: 'profile-light', route: '/profile', dark: false, height: 1060 },
    { name: 'profile-unverified-dark-375', route: '/profile', width: 375, height: 1060, api: { 'GET /user/me': unverified } },
    { name: 'profile-loading', route: '/profile', api: { 'GET /user/me': 'loading' } },
    { name: 'profile-refresh-error', route: '/profile', api: { 'GET /user/me': ({ count }) => (count === 1 ? account() : refused(503, 'Down')) } },
    { name: 'profile-offline', route: '/profile', api: { 'GET /user/me': ({ count }) => (count === 1 ? account() : 'offline') } },
    { name: 'profile-review', route: '/profile', api: { 'GET /user/me': account({ verifiedName: null }, { identityVerified: false, idVerificationIsProcessing: true, kycStatus: 'PENDING' }) } },
    { name: 'delete-balance-unknown', route: '/profile', api: { 'GET /user/overview': refused(503, 'Down') }, act: async (page) => { await row('delete')(page); await page.waitForTimeout(9000); } },
    { name: 'username-taken', route: '/profile', api: { 'PATCH /user/me/username': refused(409, 'username already taken') }, act: async (page) => { await row('username')(page); await page.getByLabel('New username', { exact: true }).fill('Emma_P'); await page.getByTestId('username-sheet-submit').click(); } },
    { name: 'name-light', route: '/profile', dark: false, api: { 'GET /user/me': unverified }, act: row('name') },
    { name: 'address-saved', route: '/profile', api: { 'GET /user/me': ({ count }) => (count < 3 ? unverified : account()), 'PUT /profile/address': ({ body }) => { console.log('address sent:', JSON.stringify(body)); return { message: 'ok' }; } }, act: async (page) => { await row('address')(page); await page.getByLabel('Street address', { exact: true }).fill('12 Marina Road'); await page.getByLabel('City or town', { exact: true }).fill('Lagos'); await page.getByLabel('State or region', { exact: true }).fill('Lagos'); await page.getByTestId('address-sheet-submit').click(); await page.waitForTimeout(800); } },
    { name: 'address-errors', route: '/profile', api: { 'GET /user/me': unverified }, act: async (page) => { await row('address')(page); await page.getByTestId('address-sheet-submit').click(); } },
    { name: 'password-wrong', route: '/profile', api: { 'POST /user/change-password': () => { passwordCalls += 1; console.log('change-password calls:', passwordCalls); return refused(401, 'Invalid credentials.'); } }, act: fillPasswords },
    { name: 'password-429-light', route: '/profile', dark: false, api: { 'POST /user/change-password': refused(429, 'Too many requests. Please wait a moment and try again.') }, act: fillPasswords },
    // Typed passwords must be gone when the sheet is opened again
    { name: 'password-reopened', route: '/profile', api: { 'POST /user/change-password': refused(401, 'Invalid credentials.') }, act: async (page) => { await fillPasswords(page); await page.mouse.click(196, 20); await page.waitForTimeout(1000); console.log('sheet closed:', (await page.getByTestId('password-sheet-submit').count()) === 0); await row('password')(page); console.log('after reopening:', JSON.stringify(await page.getByLabel('Current password', { exact: true }).inputValue())); } },
    { name: 'password-done', route: '/profile', api: { 'POST /user/change-password': { message: 'ok' } }, act: fillPasswords },
    { name: 'pin-wrong', route: '/profile', api: { 'POST /user/pin/change': refused(401, 'Invalid credentials.') }, act: async (page) => { await row('pin')(page); await pin(page, '1111'); await pin(page, '2580'); await pin(page, '2580'); } },
    { name: 'devices-dark', route: '/profile', act: row('devices') },
    { name: 'devices-logout-light', route: '/profile', dark: false, act: async (page) => { await row('devices')(page); await page.getByRole('button', { name: 'Log out SM-G991B' }).click(); await page.waitForTimeout(800); } },
    { name: 'logout-everywhere', route: '/profile', api: { 'POST /user/logout-all': { message: 'ok' }, 'POST /user/logout': refused(401, 'Unauthorized') }, act: async (page) => { await row('devices')(page); await page.getByTestId('devices-all').click(); await page.waitForTimeout(800); await page.getByTestId('device-confirm-confirm').click(); await page.waitForTimeout(1500); } },
    { name: 'delete-held', route: '/profile', act: row('delete') },
    { name: 'delete-wrong-password-light', route: '/profile', dark: false, api: { 'GET /user/overview': { data: empty }, 'POST /user/delete-account': refused(401, 'Invalid credentials.') }, act: fillDelete },
    { name: 'delete-no-answer', route: '/profile', api: { 'GET /user/overview': { data: empty }, 'POST /user/delete-account': 'offline' }, act: fillDelete },
    { name: 'delete-done', route: '/profile', api: { 'GET /user/overview': { data: empty }, 'POST /user/delete-account': { success: true, message: 'ok' } }, act: async (page) => { await fillDelete(page); await page.waitForTimeout(1500); } },
  ],
};
