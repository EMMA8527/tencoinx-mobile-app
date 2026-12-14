/**
 * The lock after 5 minutes without a touch (D-031), on a fake clock. `say` lines are the checks: a wrong answer prints
 * FAILED and fails the run. Needs services/push.web.ts and utils/biometric.web.ts (dev/ui/README.md).
 */
const { me, user, overview } = require('../fixtures.cjs');
const withdrawals = require('./withdraw.cjs').api;

const MINUTE = 60_000;
/** Opens the session there is. `PIN` starts a new one, only when that session has ended. */
const UNLOCK = 'POST /auth/unlock';
const PIN = 'POST /auth/signin/pin';
const UNLOCKED = { success: true, data: { expiresAt: '2099-01-01T00:00:00.000Z' } };
const OVERVIEW = 'GET /user/overview';
const WITHDRAW = 'POST /pay/withdraw';
const form = '/pay/withdraw-fiat?code=NGN&symbol=%E2%82%A6';
const refused = (status, message) => ({ $status: status, body: { statusCode: status, message } });
const UNAUTHORIZED = refused(401, 'Unauthorized');
const tolu = { ...me, id: 'u2', email: 'tolu@example.com', firstName: 'Tolu', lastName: 'Ade', username: 'toluade' };
const ago = (ms, more) => () => ({ ...more, tcx_last_activity_at: String(Date.now() - ms) });

const check = (what, right) => {
  console.log(`   ${right ? 'ok' : 'FAILED'}: ${what}`);
  if (!right) process.exitCode = 1;
};
const settle = (page, ms = 900) => page.waitForTimeout(ms);
const isLocked = (page) => page.getByTestId('app-lock').isVisible();
const forward = async (page, ms) => { await page.clock.fastForward(ms); await settle(page); };
const idle = async (page) => { await forward(page, 5 * MINUTE + 1000); check('locked after 5 minutes', await isLocked(page)); };
const typePin = async (page, pin = '2580') => { for (const digit of pin) await page.getByTestId(`login-pin-pad-${digit}`).click(); await settle(page, 1500); };
const unlock = async (page) => { await typePin(page); check('open after the PIN', !(await isLocked(page))); };
const path = (page) => new URL(page.url()).pathname;
const stored = (page, key) => page.evaluate((name) => localStorage.getItem(name), key);
const amount = (page) => page.getByTestId('amount').inputValue();
const visibility = (page, state) => page.evaluate((value) => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => value });
  document.dispatchEvent(new Event('visibilitychange'));
}, state);
const toPinSheet = async (page) => {
  await page.getByTestId('amount').fill('5000');
  await page.getByTestId('continue').click();
  await page.getByTestId('withdraw').click();
  await settle(page);
};
const sheetPin = async (page) => { for (const digit of '2580') await page.getByRole('button', { name: digit, exact: true }).last().click(); };
const face = (answer) => ({ dev_face: answer });

/** True until `end()`: lets a scenario say when the server ends the session. A new PIN log-in starts a new one. */
const session = () => {
  let alive = true;
  const guarded = (answer) => () => (alive ? answer : UNAUTHORIZED);
  return {
    end: () => { alive = false; },
    api: {
      'GET /user/me': guarded(me),
      [OVERVIEW]: guarded({ data: overview }),
      'GET /profile/*': guarded({ data: [] }),
      'GET /crypto/*': guarded({ data: [] }),
      [UNLOCK]: guarded(UNLOCKED),
      [PIN]: () => { alive = true; return { success: true, user: me, accessToken: 'token-2' }; },
    },
  };
};
const endedInUse = session();
const endedWhileLocked = session();
const endedFace = session();
const endedPush = session();

const shots = [
  { name: 'idle-dark', route: '/', act: idle },
  { name: 'idle-light', route: '/', dark: false, act: idle },
  { name: 'idle-dark-375', route: '/', width: 375, height: 667, act: idle },
  { name: 'idle-light-375', route: '/', width: 375, height: 667, dark: false, act: idle },
  { name: 'touching', route: '/', act: async (page) => {
    for (let turn = 0; turn < 3; turn += 1) { await forward(page, 4 * MINUTE); await page.mouse.click(5, 5); }
    check('open while touching', !(await isLocked(page)));
  } },
  { name: 'typing', route: form, act: async (page) => {
    // In a browser FormScreen dismisses the keyboard on a click in the field, so the field is focused directly
    await page.getByTestId('amount').focus();
    for (const digit of '500') { await forward(page, 4 * MINUTE); await page.keyboard.type(digit); }
    check('open while typing, with the text kept', !(await isLocked(page)) && (await amount(page)) === '500');
  } },
  { name: 'beyond-6-hours', route: '/', act: async (page) => {
    for (let turn = 0; turn < 95; turn += 1) { await page.clock.fastForward(4 * MINUTE); await page.mouse.click(5, 5); await page.waitForTimeout(60); }
    await settle(page);
    check('open and logged in after 6 hours and 20 minutes of use', !(await isLocked(page)) && path(page) === '/');
  } },
  { name: 'polling', route: '/', act: async (page, calls) => {
    const before = calls[OVERVIEW];
    for (let turn = 0; turn < 4; turn += 1) await forward(page, MINUTE + 1000);
    check(`the balance was asked for meanwhile (${calls[OVERVIEW] - before} times)`, calls[OVERVIEW] - before >= 3);
    await forward(page, MINUTE);
    check('locked although the app kept polling', await isLocked(page));
    const all = () => Object.entries(calls).reduce((sum, [, count]) => sum + count, 0);
    const atLock = all();
    for (let turn = 0; turn < 12; turn += 1) await forward(page, MINUTE);
    check(`nothing was asked in 12 locked minutes (${all() - atLock})`, all() === atLock);
    const locked = calls[OVERVIEW];
    await unlock(page);
    check('the balance is asked for again after the unlock', calls[OVERVIEW] > locked);
  } },
  { name: 'over-sheet', route: form, act: async (page) => { await toPinSheet(page); await idle(page); await page.keyboard.press('Escape'); await settle(page); check('back does nothing', await isLocked(page)); } },
  { name: 'over-sheet-unlocked', route: form, act: async (page) => { await toPinSheet(page); await idle(page); await unlock(page); } },
  { name: 'form-kept', route: form, act: async (page, calls) => {
    await page.getByTestId('amount').fill('5000');
    const token = await stored(page, 'tcx_token');
    await idle(page);
    await unlock(page);
    check('the amount is still there', (await amount(page)).replace(',', '') === '5000');
    check('on the same session, with no new log-in', calls[UNLOCK] === 1 && !calls[PIN] && token !== null && (await stored(page, 'tcx_token')) === token);
  } },
  { name: 'away-covered', route: '/', act: async (page) => {
    await visibility(page, 'hidden');
    await settle(page);
    check('covered while away', await page.getByTestId('app-cover').first().isVisible());
  } },
  { name: 'away-4-minutes', route: '/', act: async (page) => {
    await visibility(page, 'hidden'); await forward(page, 4 * MINUTE); await visibility(page, 'visible'); await settle(page);
    check('open after 4 minutes away', !(await isLocked(page)) && !(await page.getByTestId('app-cover').first().isVisible()));
  } },
  { name: 'away-sending', route: form, api: { [WITHDRAW]: 'loading' }, act: async (page, calls) => {
    await toPinSheet(page); await sheetPin(page); await settle(page);
    await visibility(page, 'hidden'); await forward(page, 6 * MINUTE); await visibility(page, 'visible'); await settle(page);
    check('locked after 6 minutes away', await isLocked(page));
    await unlock(page);
    check(`the withdrawal was sent once (${calls[WITHDRAW]})`, calls[WITHDRAW] === 1);
  } },
  { name: 'wrong-pin', route: '/', api: { [UNLOCK]: refused(401, 'Incorrect transaction PIN') }, act: async (page, calls) => { await idle(page); await typePin(page); check('still locked, and no log-in was tried', (await isLocked(page)) && !calls[PIN]); } },
  { name: 'lockout', route: '/', api: { [UNLOCK]: refused(429, 'Too many incorrect PIN attempts. Try again in 12 minutes.') }, act: async (page) => { await idle(page); await typePin(page); } },
  { name: 'pin-off', route: '/', api: { [UNLOCK]: refused(403, 'PIN sign-in is locked after too many incorrect attempts. Sign in with your password and email code to unlock it.') }, act: async (page) => { await idle(page); await typePin(page); } },
  { name: 'offline', route: '/', api: { [UNLOCK]: 'offline' }, act: async (page) => { await idle(page); await typePin(page); } },
  { name: 'password-light', route: form, dark: false, act: async (page) => { await idle(page); await page.getByTestId('login-use-password').click(); await settle(page); } },
  { name: 'password-code', route: form, api: {
    'POST /auth/signin': { success: true, userId: me.id },
    'POST /auth/signin/verify': { success: true, user: me, accessToken: 'token-3' },
  }, act: async (page) => {
    await page.getByTestId('amount').fill('5000');
    await idle(page);
    await page.getByTestId('login-use-password').click();
    await page.getByTestId('login-password-field').fill('vault2026');
    await page.getByTestId('login-submit').click();
    await settle(page);
    await page.screenshot({ path: 'docs/design/screens/app/lock/password-code-step.png' });
    await page.getByTestId('login-code-input').fill('482913');
    await settle(page, 1500);
    check('open on the same form', !(await isLocked(page)) && (await amount(page)).replace(',', '') === '5000');
  } },
  { name: 'forgot-password', route: form, act: async (page) => {
    await idle(page);
    await page.getByTestId('login-use-password').click();
    await page.getByTestId('login-forgot').click();
    await settle(page, 2000);
    check('at the reset, logged out', path(page) === '/auth/forgot-password' && (await stored(page, 'tcx_token')) === null && !(await isLocked(page)));
  } },
  { name: 'session-ended', route: form, api: endedInUse.api, act: async (page) => {
    await page.getByTestId('amount').fill('5000');
    endedInUse.end();
    await forward(page, MINUTE + 1000);
    check('locked, not logged out', (await isLocked(page)) && path(page) === '/pay/withdraw-fiat');
  } },
  { name: 'session-restored', route: form, api: endedWhileLocked.api, act: async (page) => {
    await page.getByTestId('amount').fill('5000');
    await idle(page);
    endedWhileLocked.end();
    await forward(page, 130 * MINUTE);
    await unlock(page);
    check('the same form with a new session', (await amount(page)).replace(',', '') === '5000' && (await stored(page, 'tcx_token')) === 'token-2');
  } },
  { name: 'switch-light', route: '/', dark: false, act: async (page) => { await idle(page); await page.getByTestId('login-switch-account').click(); await settle(page); } },
  { name: 'other-customer', route: form, api: {
    'POST /auth/signin': { success: true, userId: tolu.id },
    'POST /auth/signin/verify': { success: true, user: tolu, accessToken: 'token-tolu' },
    'GET /user/me': ({ count }) => (count > 1 ? tolu : me),
  }, act: async (page) => {
    await page.getByTestId('amount').fill('5000');
    await idle(page);
    await page.getByTestId('login-switch-account').click();
    await page.getByTestId('login-switch-confirm').click();
    await page.getByTestId('login-email').waitFor();
    await settle(page);
    const left = await page.evaluate(() => Object.keys(localStorage).filter((key) => /emma|demo@/i.test(localStorage.getItem(key))));
    check(`nothing of the first customer is stored (${left.join()})`, left.length === 0);
    await page.getByTestId('login-email').fill('tolu@example.com');
    await page.getByTestId('login-password-field').fill('vault2026');
    await page.getByTestId('login-submit').click();
    await page.getByTestId('login-code-input').fill('482913');
    await settle(page, 2500);
    check('the new customer is at Home, with no old screen behind', path(page) === '/' && (await page.getByTestId('amount').count()) === 0);
  } },
  { name: 'cold-4-minutes', route: '/', storage: ago(4 * MINUTE), act: async (page) => check('open', !(await isLocked(page))) },
  { name: 'cold-6-minutes', route: form, storage: ago(6 * MINUTE), act: async (page, calls) => {
    check('locked', await isLocked(page));
    check(`nothing private was asked for (${Object.keys(calls).join()})`, !Object.keys(calls).some((key) => /\/user|\/crypto|\/profile|\/pay/.test(key)));
    await page.screenshot({ path: 'docs/design/screens/app/lock/cold-locked.png' });
    await unlock(page);
    check('on the screen that was asked for', path(page) === '/pay/withdraw-fiat');
  } },
  { name: 'cold-no-time', route: '/', storage: { tcx_last_activity_at: '' }, act: async (page) => check('locked', await isLocked(page)) },
  { name: 'cold-future', route: '/', storage: ago(-60 * MINUTE), act: async (page) => check('locked', await isLocked(page)) },
  { name: 'clean-up', route: '/', storage: { tcx_refresh_token: 'old', tcx_token_exp_at: '1', tcx_pin: '2580' }, act: async (page) => {
    const left = await Promise.all(['tcx_refresh_token', 'tcx_token_exp_at', 'tcx_pin'].map((key) => stored(page, key)));
    check('what older versions stored is gone, and an old expiry time logs nobody out', left.every((value) => value === null) && path(page) === '/');
  } },
  { name: 'signed-out', route: '/auth/login', signedIn: false, storage: { tcx_last_email: user.email, tcx_user_id: user.id }, act: async (page) => {
    await forward(page, 20 * MINUTE);
    check('no lock on the log-in screen', !(await isLocked(page)));
  } },
  { name: 'logout-then-idle', route: '/settings', height: 1500, act: async (page) => {
    await page.getByTestId('settings-logout').click(); await settle(page);
    await page.getByTestId('settings-logout-sheet-confirm').click(); await settle(page, 2000);
    await forward(page, 20 * MINUTE);
    check('no lock after logging out', path(page) === '/auth/login' && !(await isLocked(page)));
  } },
  { name: 'push-tapped', route: '/', storage: { dev_push: 'on' }, act: async (page) => {
    await idle(page);
    await page.evaluate(() => window.devPush('Deposit received', 'Your bank deposit of 25,000.00 NGN has been credited.', { event: 'deposit.credited', reference: 'TCX-1' }));
    await settle(page);
    check('nothing is said on the lock', (await page.getByText('25,000.00').count()) === 0);
    await page.evaluate(() => window.devTap({ event: 'deposit.credited', reference: 'TCX-1' }));
    await settle(page);
    check('the tap waits', path(page) === '/' && (await isLocked(page)));
    await unlock(page);
    check(`then opens its screen (${path(page)})`, path(page) !== '/');
  } },
  { name: 'push-registered-again', route: '/', storage: { dev_push: 'on' }, api: endedPush.api, act: async (page, calls) => {
    const register = 'PUT /profile/push-notification-token';
    const before = calls[register];
    await idle(page);
    endedPush.end();
    await unlock(page);
    check(`the new session has the push token (${before}, then ${calls[register]})`, before === 1 && calls[register] === 2);
  } },
  { name: 'face-opens', route: form, storage: face('yes'), act: async (page, calls) => {
    await page.getByTestId('amount').fill('5000');
    await forward(page, 5 * MINUTE + 1000);
    await settle(page, 1800);
    check('Face ID opened the same form by itself, with no log-in', !(await isLocked(page)) && (await amount(page)).replace(',', '') === '5000' && !calls[PIN] && !calls[UNLOCK]);
  } },
  { name: 'face-missed', route: '/', storage: face('no'), act: async (page) => {
    page.on('console', (entry) => { if (entry.text().startsWith('devFace')) console.log('  ', entry.text()); });
    await forward(page, 5 * MINUTE + 1000); await settle(page, 1500); check('still locked', await isLocked(page));
  } },
  { name: 'face-offline-pin-light', route: '/', dark: false, storage: face('no'), api: { [UNLOCK]: 'offline' }, act: async (page) => { await forward(page, 5 * MINUTE + 1000); await settle(page, 1500); await typePin(page); } },
  { name: 'face-session-ended', route: '/', storage: face('yes'), api: endedFace.api, act: async (page) => {
    endedFace.end();
    await forward(page, 5 * MINUTE + 1000); await settle(page, 2000);
    check('Face ID cannot open an ended session', (await isLocked(page)) && (await page.getByTestId('login-pin-pad-biometric').count()) === 0);
  } },
  { name: 'face-cold', route: '/', wait: 4000, storage: ago(6 * MINUTE, face('yes')), act: async (page) => check('opened by itself', !(await isLocked(page)) && path(page) === '/') },
  { name: 'face-cold-offline', route: '/', wait: 5000, storage: ago(6 * MINUTE, face('yes')), api: { 'GET /user/me': 'offline' } },
  { name: 'face-pin-off', route: '/', storage: face('no'), api: { [UNLOCK]: refused(403, 'PIN sign-in is locked after too many incorrect attempts. Sign in with your password and email code to unlock it.') }, act: async (page) => { await forward(page, 5 * MINUTE + 1000); await settle(page, 1500); await typePin(page); } },
];

module.exports = {
  api: { ...withdrawals, [UNLOCK]: UNLOCKED, [PIN]: { success: true, user: me, accessToken: 'token-2' }, 'POST /user/logout': { success: true }, 'PUT /profile/push-notification-token': { data: {} } },
  shots: shots.map((shot) => ({ clock: true, ...shot })),
};
