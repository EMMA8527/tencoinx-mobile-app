const { me } = require('../fixtures.cjs');

// What the real /user/me sends today: the full name, the verified name and a saved address the user typed (addressDeclaredAt).
const account = {
  ...me,
  fullName: 'Emma Paul',
  verifiedName: 'Emma Paul',
  phone: '2348123456789',
  profile: { ...me.profile, country: 'Nigeria', state: 'Lagos', city: 'Ikeja', address: 'Plot 12, Allen Avenue, Ikeja, Lagos', addressDeclaredAt: '2026-12-01T10:00:00Z' },
};
const fresh = { ...account, profile: { ...account.profile, state: '--', city: '', address: '', addressDeclaredAt: null } };

const preview = (screen, scenario = 'default', extra = '') => `/cards/zz-preview?screen=${screen}&scenario=${scenario}${extra}`;
const TALL = 1900;

module.exports = {
  api: { 'GET /user/me': account },
  shots: [
    // What people see today: the flag is on, so the Card tab is the coming soon screen
    { name: 'soon-dark', route: '/cards' },
    { name: 'soon-light', route: '/cards', dark: false },
    { name: 'soon-dark-375', route: '/cards', width: 375 },

    // Cards tab
    { name: 'cards-dark', route: preview('cards'), height: TALL },
    { name: 'cards-light', route: preview('cards'), dark: false, height: TALL },
    { name: 'cards-dark-375', route: preview('cards'), width: 375, height: TALL },
    { name: 'cards-frozen', route: preview('cards', 'frozen', '&card=dev-card-2'), height: TALL },
    { name: 'cards-requests-light', route: preview('cards', 'default', '&segment=requests'), dark: false },
    { name: 'cards-empty', route: preview('cards', 'empty') },
    { name: 'cards-loading', route: preview('cards', 'loading') },
    { name: 'cards-error', route: preview('cards', 'none') },
    { name: 'cards-offline', route: preview('cards', 'offline') },
    { name: 'cards-partial', route: preview('cards', 'partial'), height: TALL },

    // Request a card
    { name: 'request-dark', route: preview('request'), height: TALL },
    { name: 'request-light', route: preview('request'), dark: false, height: TALL },
    { name: 'request-dark-375', route: preview('request'), width: 375, height: TALL },
    {
      name: 'request-physical',
      route: preview('request'),
      height: TALL,
      act: async (page) => {
        await page.getByRole('radio', { name: 'Physical card' }).click();
        await page.getByTestId('request-amount').fill('100');
        await page.getByRole('radio', { name: '$100' }).click();
        await page.getByRole('checkbox').click();
        await page.waitForTimeout(1500);
      },
    },
    { name: 'request-unverified', route: preview('request', 'unverified'), dark: false, height: TALL },
    { name: 'request-loading', route: preview('request', 'loading') },
    { name: 'request-error', route: preview('request', 'none') },

    // Delivery address
    { name: 'delivery-dark', route: preview('delivery', 'default', '&country=US&currency=USD&network=visa&amount=100&terms=dev-1'), height: 1500 },
    { name: 'delivery-light', route: preview('delivery', 'default', '&country=US&currency=USD&network=visa&amount=100&terms=dev-1'), dark: false, height: 1500 },
    {
      name: 'delivery-errors',
      route: preview('delivery', 'default', '&country=US&currency=USD&network=visa&amount=100&terms=dev-1'),
      api: { 'GET /user/me': fresh },
      height: 1500,
      act: async (page) => {
        await page.getByTestId('delivery-phone').fill('812 345 67');
        await page.getByTestId('delivery-street').fill('Plot 12');
        await page.getByTestId('delivery-confirm').click();
      },
    },
    { name: 'delivery-loading', route: preview('delivery', 'loading', '&country=US&currency=USD&network=visa&amount=100&terms=dev-1') },
  ],
};
