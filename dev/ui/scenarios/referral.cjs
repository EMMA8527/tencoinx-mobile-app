/**
 * Referral screens. The "soon" screens run as the app ships them (REFERRALS_LIVE is false). The live screens run on
 * dev/ui/referral/fixtures.ts through the temporary route /referral/zz-dev?screen=<home|friends|wallet>&s=<scenario>.
 */
const live = (screen, s) => `/referral/zz-dev?screen=${screen}&s=${s}`;

const openWithdraw = async (page) => {
  await page.getByRole('button', { name: 'Withdraw', exact: true }).first().click();
  await page.waitForTimeout(500);
};
const typeAmount = async (page, amount) => {
  await page.getByLabel('Amount to withdraw, in naira').fill(amount);
  await page.waitForTimeout(1300);
};
const pressContinue = async (page) => {
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.waitForTimeout(900);
};
const enterPin = async (page, pin) => {
  for (const digit of pin) await page.getByRole('button', { name: digit, exact: true }).click();
};

module.exports = {
  api: {},
  shots: [
    // As shipped: no code, link, friends, balance or wallet
    { name: 'soon-dark', route: '/invite', height: 1500 },
    { name: 'soon-light', route: '/invite', dark: false, height: 1500 },
    { name: 'soon-dark-375', route: '/invite', width: 375, height: 1500 },
    { name: 'rules-dark', route: '/referral/rules', height: 1500 },
    { name: 'rules-light', route: '/referral/rules', dark: false, height: 1500 },
    { name: 'friends-closed', route: '/referral/friends', wait: 3500 },
    { name: 'wallet-closed', route: '/referral/wallet', wait: 3500 },

    // Refer & earn, live
    { name: 'home-dark', route: live('home', 'ready'), height: 1100 },
    { name: 'home-light', route: live('home', 'ready'), dark: false, height: 1100 },
    { name: 'home-dark-375', route: live('home', 'ready'), width: 375, height: 1100 },
    { name: 'home-empty', route: live('home', 'empty'), height: 1000 },
    { name: 'home-loading', route: live('home', 'loading'), height: 1000, wait: 1500 },
    { name: 'home-error', route: live('home', 'error'), height: 1000, wait: 6000 },
    { name: 'home-offline', route: live('home', 'offline'), height: 1000, wait: 6000 },
    { name: 'home-paused', route: live('home', 'paused'), height: 1100 },
    { name: 'home-qr', route: live('home', 'ready'), act: async (page) => { await page.getByRole('button', { name: 'Show QR code' }).click(); } },

    // My referrals
    { name: 'friends-dark', route: live('friends', 'friends-paged'), height: 1000 },
    { name: 'friends-light-active', route: live('friends', 'ready'), dark: false, height: 900, act: async (page) => { await page.getByRole('radio', { name: 'Active friends' }).click(); } },
    { name: 'friends-empty', route: live('friends', 'empty'), height: 800 },
    { name: 'friends-completed-none', route: live('friends', 'empty'), height: 800, act: async (page) => { await page.getByRole('radio', { name: 'Completed friends' }).click(); } },
    { name: 'friends-loading', route: live('friends', 'loading'), height: 900, wait: 1500 },
    { name: 'friends-error', route: live('friends', 'error'), height: 800, wait: 6000 },
    { name: 'friends-offline', route: live('friends', 'offline'), height: 800, wait: 6000 },
    { name: 'friends-more', route: live('friends', 'friends-paged'), height: 1300, act: async (page) => { await page.getByRole('button', { name: 'Show more friends' }).click(); await page.waitForTimeout(800); } },
    { name: 'friends-page-error', route: live('friends', 'friends-error-page'), height: 1000, act: async (page) => { await page.getByRole('button', { name: 'Show more friends' }).click(); await page.waitForTimeout(1500); } },

    // Referral wallet
    { name: 'wallet-dark', route: live('wallet', 'ready'), height: 1000 },
    { name: 'wallet-light-withdrawals', route: live('wallet', 'ready'), dark: false, height: 1200, act: async (page) => { await page.getByRole('tab', { name: 'Withdrawals' }).click(); } },
    { name: 'wallet-below-minimum', route: live('wallet', 'below-minimum'), height: 1000 },
    { name: 'wallet-unverified-light', route: live('wallet', 'unverified'), dark: false, height: 1000 },
    { name: 'wallet-empty', route: live('wallet', 'empty'), height: 1000 },
    { name: 'wallet-loading', route: live('wallet', 'loading'), height: 1000, wait: 1500 },
    { name: 'wallet-error', route: live('wallet', 'error'), height: 900, wait: 6000 },
    { name: 'wallet-offline', route: live('wallet', 'offline'), height: 900, wait: 6000 },
    { name: 'wallet-dark-375', route: live('wallet', 'ready'), width: 375, height: 1000 },

    // Withdrawing
    { name: 'withdraw-amount', route: live('wallet', 'ready'), height: 900, act: async (page) => { await openWithdraw(page); await typeAmount(page, '6000'); } },
    { name: 'withdraw-amount-low', route: live('wallet', 'ready'), height: 900, act: async (page) => { await openWithdraw(page); await typeAmount(page, '1200'); } },
    { name: 'withdraw-quote-error', route: live('wallet', 'quote-error'), height: 900, act: async (page) => { await openWithdraw(page); await typeAmount(page, '6000'); } },
    { name: 'withdraw-pin', route: live('wallet', 'ready'), height: 900, act: async (page) => { await openWithdraw(page); await typeAmount(page, '6000'); await pressContinue(page); } },
    { name: 'withdraw-wrong-pin', route: live('wallet', 'withdraw-wrong-pin'), height: 900, act: async (page) => { await openWithdraw(page); await typeAmount(page, '6000'); await pressContinue(page); await enterPin(page, '0000'); await page.waitForTimeout(1500); } },
    { name: 'withdraw-sent', route: live('wallet', 'withdraw-sent'), height: 900, act: async (page) => { await openWithdraw(page); await typeAmount(page, '6000'); await pressContinue(page); await enterPin(page, '1234'); await page.waitForTimeout(2500); } },
    { name: 'withdraw-pending-light', route: live('wallet', 'withdraw-pending'), dark: false, height: 900, act: async (page) => { await openWithdraw(page); await typeAmount(page, '6000'); await pressContinue(page); await enterPin(page, '1234'); await page.waitForTimeout(2500); } },
    { name: 'withdraw-unknown', route: live('wallet', 'withdraw-unknown'), height: 900, act: async (page) => { await openWithdraw(page); await typeAmount(page, '6000'); await pressContinue(page); await enterPin(page, '1234'); await page.waitForTimeout(2800); } },
  ],
};
