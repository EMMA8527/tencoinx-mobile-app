/**
 * The support-only sign-in of a restricted customer (D-039): the log-in steps that lead to it, the app while it is all
 * there is, and its end. Lines that start with `ok` or `FAILED` are the checks; a wrong answer fails the run. Shapes follow
 * tencoinx-backend src/modules/authentication. Mock people only.
 *
 * Needs services/push.web.ts for the push shots (dev/ui/README.md): cp dev/ui/routes/push/push.web.ts services/
 */
const supportApi = require('./support.cjs').api;
const transactions = require('./transactions.cjs').api;

const USER = '7b0f4c52-5a0e-4a56-9a53-0c3f5d2f8a11';
const T1 = '3f1c2b8e-5a6d-4c7e-9b01-2d3e4f5a6b01';
const HOUR = 60 * 60e3;
const KEY = 'tcx_support_session';
const TOKEN = 'support-token';

const refused = (status, message, code) => ({ $status: status, body: { statusCode: status, message, ...(code ? { code } : {}) } });
const UNAUTHORIZED = refused(401, 'Unauthorized');
const RESTRICTED = refused(401, 'Unable to sign in. Please try again later.', 'ACCOUNT_RESTRICTED');
const SUSPENDED = refused(401, 'Unable to sign in. Please try again later.');
const OPEN = refused(409, 'This account is open. Sign in as usual.', 'ACCOUNT_OPEN');
const SENT = { success: true, message: 'Code sent.', userId: USER };
const supportSession = (ms = 24 * HOUR) => ({ success: true, accessToken: TOKEN, expiresAt: new Date(Date.now() + ms).toISOString(), scope: 'SUPPORT', firstName: 'Emma' });

const LOGIN = 'POST /auth/signin';
const VERIFY = 'POST /auth/signin/verify';
/** A frozen account: refused in both steps unless support alone is asked for. */
const frozen = {
  [LOGIN]: ({ body }) => (body.supportOnly === true ? SENT : RESTRICTED),
  [VERIFY]: ({ body }) => (body.supportOnly === true ? supportSession() : RESTRICTED),
  'POST /user/logout': { success: true, message: 'Signed out' },
};

/** Signed in to support, as the phone keeps it. */
const inSupport = (ms = 20 * HOUR) => () => ({ [KEY]: JSON.stringify({ token: TOKEN, userId: USER, firstName: 'Emma', endsAt: Date.now() + ms }) });
const draft = { [`tcx_support_${USER}`]: JSON.stringify({ request: null, replies: { [T1]: 'The reference is 20261214' }, unsent: {} }) };
const withDraft = (storage) => () => ({ ...storage(), ...draft });

const check = (what, right) => {
  console.log(`   ${right ? 'ok' : 'FAILED'}: ${what}`);
  if (!right) process.exitCode = 1;
};
const settle = (page, ms = 1200) => page.waitForTimeout(ms);
const path = (page) => new URL(page.url()).pathname;
const stored = (page, key) => page.evaluate((name) => localStorage.getItem(name), key);
const tap = async (page, id, ms) => { await page.getByTestId(id).last().click(); await settle(page, ms); };
const deliver = (page, title, body, data) => page.evaluate((args) => window.devPush(...args), [title, body, data]);

/** The requests a support-only sign-in may make, and the two steps that start one. */
const MAY = [/^GET \/support\/tickets(\/[^/]+)?$/, /^POST \/support\/tickets(\/[^/]+\/(messages|close))?$/, /^POST \/user\/logout$/];
const STEPS = /^POST \/auth\/signin(\/verify)?$/;
const onlySupport = (calls, { steps = false } = {}) => {
  const made = Object.entries(calls).map(([key, count]) => `${key} x${count}`);
  console.log(`   calls made: ${made.join(', ') || 'none'}`);
  check('no closed route was called', Object.keys(calls).every((key) => MAY.some((open) => open.test(key)) || (steps && STEPS.test(key))));
};
/** Every Authorization header the page sends from now on. */
const watchTokens = (page) => {
  const seen = new Set();
  page.on('request', (r) => { const header = r.headers().authorization; if (header && r.url().includes('/api/')) seen.add(header.replace('Bearer ', '')); });
  return seen;
};

const fill = async (page) => {
  await page.getByTestId('login-email').fill('emma@example.com');
  await page.getByTestId('login-password-field').fill('vault2026');
};
const toRestricted = async (page) => { await fill(page); await tap(page, 'login-submit'); };
const toCode = async (page) => { await toRestricted(page); await tap(page, 'login-restricted-continue'); };
const typeCode = async (page, ms = 2500) => { await page.getByTestId('login-code-input').fill('482913'); await settle(page, ms); };

/** The same shot in both themes, 375 wide. */
const both = (shot) => [true, false].map((dark) => ({ width: 375, height: 812, signedIn: false, ...shot, dark, name: `${shot.name}-${dark ? 'dark' : 'light'}` }));
const login = { route: '/auth/login', api: frozen };
const home = { route: '/support/contact-support', storage: inSupport(), api: frozen };

const taken = { data: { ...transactions['GET /pay/transactions/WD-7F3K29'].data, recoveredAmount: '1234.50', status: 'FAILED', statusLabel: 'Failed' } };
const takenWhole = { data: { ...transactions['GET /pay/transactions/WD-7F3K29'].data, recoveredAmount: '25050.00', status: 'COMPLETED', statusLabel: 'Completed' } };
const money = transactions['GET /pay/transactions'];
const takenList = { ...money, data: { ...money.data, items: money.data.items.map((item) => (item.type === 'WITHDRAW' ? { ...item, recoveredAmount: '1234.50', status: 'FAILED', statusLabel: 'Failed' } : { ...item, recoveredAmount: '0.00' })) } };

module.exports = {
  api: supportApi,
  shots: [
    // The way in
    ...both({ ...login, name: 'restricted', act: toRestricted }),
    ...both({ ...login, name: 'restricted-refused', api: { ...frozen, [LOGIN]: ({ body }) => (body.supportOnly ? SUSPENDED : RESTRICTED) }, act: toCode }),
    ...both({ ...login, name: 'code', act: toCode }),
    ...both({ ...login, name: 'code-wrong', api: { ...frozen, [VERIFY]: refused(400, 'The verification code is invalid or has expired.') }, act: async (page) => { await toCode(page); await typeCode(page, 1200); } }),
    ...both({ ...login, name: 'account-open', api: { ...frozen, [VERIFY]: OPEN }, act: async (page) => { await toCode(page); await typeCode(page, 1200); check('back at the usual log-in', await page.getByTestId('login-account-open').isVisible()); } }),
    ...both({ ...login, name: 'password', route: '/auth/login?for=support' }),
    ...both({ ...login, name: 'password-errors', route: '/auth/login?for=support', act: (page) => tap(page, 'login-support-submit') }),
    { ...login, name: 'suspended', width: 375, signedIn: false, api: { [LOGIN]: SUSPENDED }, act: async (page) => { await toRestricted(page); check('a suspended account is not offered support', !(await page.getByTestId('login-restricted').isVisible())); } },
    {
      ...login, name: 'restricted-at-the-code', width: 375, signedIn: false, api: { ...frozen, [LOGIN]: SENT },
      act: async (page) => { await toRestricted(page); await typeCode(page, 1500); check('a freeze between the two steps offers support', await page.getByTestId('login-restricted').isVisible()); },
    },
    {
      // No support-only answer: an answer without the scope is never taken for one, and never opens the app
      ...login, name: 'answer-without-scope', width: 375, signedIn: false, api: { ...frozen, [VERIFY]: { success: true, accessToken: 'full-token', user: { id: USER } } },
      act: async (page) => { await toCode(page); await typeCode(page); check('still on the code step, nothing kept', path(page) === '/auth/login' && !(await stored(page, KEY)) && !(await stored(page, 'tcx_token'))); },
    },
    {
      ...login, name: 'signed-in-from-login', width: 375, signedIn: false,
      act: async (page, calls) => {
        const bodies = [];
        page.on('request', (r) => { if (/auth\/signin/.test(r.url()) && r.method() === 'POST') bodies.push(Object.keys(r.postDataJSON()).join('+')); });
        await toCode(page);
        // What the log-in screen loads is public and comes before: the count starts at the sign-in
        for (const key of Object.keys(calls)) if (!STEPS.test(key)) delete calls[key];
        await typeCode(page);
        console.log('   steps sent:', bodies.join(' | '));
        check('support was asked for in both steps', bodies.filter((body) => body.endsWith('supportOnly')).length === 2);
        check('help and support is open', path(page) === '/support/contact-support');
        check('kept apart from the full session', (await stored(page, 'tcx_token')) === null && JSON.parse(await stored(page, KEY)).token === TOKEN);
        check('no password and no code is kept', !(await page.evaluate(() => JSON.stringify(localStorage))).match(/vault2026|482913/));
        check('the account for the PIN is not touched', (await stored(page, 'tcx_user_id')) === null && (await stored(page, 'tcx_last_email')) === null);
        onlySupport(calls, { steps: true });
      },
    },

    // All there is
    ...both({ ...home, name: 'home', height: 1150, act: async (page, calls) => onlySupport(calls) }),
    ...both({ ...home, name: 'sign-out-sheet', act: (page) => tap(page, 'support-sign-out') }),
    ...both({ ...home, name: 'requests', route: '/support/requests' }),
    ...both({
      ...home, name: 'conversation', route: `/support/request?id=${T1}`,
      api: { ...frozen, 'GET /support/tickets/*': (request) => { const answer = supportApi['GET /support/tickets/*'](request); return { ...answer, data: { ...answer.data, transaction: { kind: 'FIAT', id: USER, reference: 'TCX-DEP-20261214-8841' } } }; } },
      act: async (page, calls) => {
        await page.getByTestId('request-transaction').click({ force: true }).catch(() => undefined);
        await settle(page);
        check('the transaction is shown and does not open', path(page) === '/support/request' && (await page.getByTestId('request-transaction').isVisible()));
        onlySupport(calls);
      },
    }),
    ...both({ ...home, name: 'new-request', route: '/support/new', height: 1000 }),
    {
      ...home, name: 'closed-screens-lead-back', width: 375, signedIn: false, route: '/',
      act: async (page, calls) => {
        check('the tabs lead to help and support', path(page) === '/support/contact-support');
        for (const closed of ['/pay', '/settings', '/pay/withdraw-fiat', '/transaction/transactions', '/profile', '/support/service-status', '/auth/login', '/notifications', '/crypto/buy', '/security-safety']) {
          await page.goto(`${new URL(page.url()).origin}${closed}`);
          await page.getByTestId('support-home').waitFor({ timeout: 20000 });
          await settle(page, 600);
          if (path(page) !== '/support/contact-support') check(`${closed} leads back`, false);
        }
        onlySupport(calls);
      },
    },
    {
      ...home, name: 'a-full-tour', width: 375, signedIn: false,
      act: async (page, calls) => {
        const tokens = watchTokens(page);
        await tap(page, 'support-requests');
        await tap(page, `request-${T1}`, 1800);
        await page.getByTestId('request-composer-input').fill('Here is the reference.');
        await tap(page, 'request-composer-send', 1800);
        await page.goBack(); await settle(page);
        await page.goBack(); await settle(page);
        await page.reload(); await settle(page, 3000);
        check('a restart keeps it', path(page) === '/support/contact-support' && (await page.getByTestId('support-only-notice').isVisible()));
        console.log('   tokens sent:', [...tokens].join(', '));
        check('every request carried the support token', tokens.size === 1 && tokens.has(TOKEN));
        onlySupport(calls);
      },
    },
    {
      // 6 minutes without a touch: there is no PIN to open a lock with, so none appears
      ...home, name: 'no-lock-after-5-minutes', width: 375, signedIn: false, clock: true,
      act: async (page, calls) => { await page.clock.fastForward(6 * 60e3); await settle(page); check('still open, and no lock', (await page.getByTestId('support-home').isVisible()) && !(await page.getByTestId('app-lock').isVisible())); onlySupport(calls); },
    },
    {
      ...home, name: 'covered-in-the-app-switcher', width: 375, signedIn: false,
      act: async (page) => {
        await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
        await settle(page, 400);
        check('covered', await page.getByTestId('app-cover').isVisible());
      },
    },

    // From the lock of a full session the server ended
    {
      name: 'from-the-lock', route: '/settings', width: 375, signedIn: true,
      storage: () => ({ tcx_last_activity_at: String(Date.now() - 10 * 60e3), [`tcx_support_u1`]: JSON.stringify({ request: null, replies: { [T1]: 'Kept' }, unsent: {} }) }),
      api: { ...frozen, 'GET /user/me': UNAUTHORIZED, 'GET /user/overview': UNAUTHORIZED },
      act: async (page, calls) => {
        check('locked', await page.getByTestId('app-lock').isVisible());
        await tap(page, 'login-use-password');
        await page.getByTestId('login-password-field').fill('vault2026');
        await tap(page, 'login-submit');
        await page.screenshot({ path: 'docs/design/screens/app/support-signin/from-the-lock-restricted.png' });
        check('the full session is still here until the sign-in', (await stored(page, 'tcx_token')) === 'mock-token');
        for (const key of Object.keys(calls)) delete calls[key];
        await tap(page, 'login-restricted-continue');
        await typeCode(page);
        check('the lock is gone and help and support is open', !(await page.getByTestId('app-lock').isVisible()) && path(page) === '/support/contact-support');
        check('the full token is gone, support has its own', (await stored(page, 'tcx_token')) === null && JSON.parse(await stored(page, KEY)).token === TOKEN);
        check('the PIN still knows the account, and drafts stay', (await stored(page, 'tcx_user_id')) === 'u1' && (await stored(page, 'tcx_support_u1')) !== null);
        onlySupport(calls, { steps: true });
      },
    },

    // The end
    ...both({ ...home, name: 'ended-time-up', storage: inSupport(-1000), act: async (page, calls) => { check('told that it ended', path(page) === '/auth/support-ended'); check('the token is gone', (await stored(page, KEY)) === null); onlySupport(Object.fromEntries(Object.entries(calls).filter(([key]) => !/^GET \/(market|platform)/.test(key)))); } }),
    ...both({
      ...home, name: 'ended-by-the-server', route: '/support/requests',
      act: async (page) => {
        // Staff lift the freeze: the next request is a 401
        await page.route('**/api/support/**', (r) => r.fulfill({ status: 401, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"statusCode":401,"message":"Unauthorized"}' }));
        await tap(page, `request-${T1}`, 2500);
        check('told that it ended, and the token is gone', path(page) === '/auth/support-ended' && (await stored(page, KEY)) === null);
      },
    }),
    {
      ...home, name: 'ended-while-writing', width: 375, signedIn: false, route: `/support/request?id=${T1}`,
      act: async (page) => {
        await page.route('**/api/support/**', (r) => (r.request().method() === 'OPTIONS' ? r.fallback() : r.fulfill({ status: 401, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"statusCode":401,"message":"Unauthorized"}' })));
        await page.getByTestId('request-composer-input').fill('Sent as it ended');
        await page.getByTestId('request-composer-send').click();
        await page.getByTestId('request-composer-input').fill('Typed as it ended').catch(() => undefined);
        await settle(page, 2500);
        const kept = await stored(page, `tcx_support_${USER}`);
        console.log('   kept:', kept);
        check('told that it ended', path(page) === '/auth/support-ended');
        check('the message is kept with its key', /Sent as it ended/.test(kept ?? '') && /"key":"/.test(kept ?? ''));
        check('the token is gone', (await stored(page, KEY)) === null);
        await tap(page, 'support-ended-login');
        check('the usual log-in opens', path(page) === '/auth/login' && (await page.getByTestId('login-submit').isVisible()));
      },
    },
    {
      ...home, name: 'ended-while-open', width: 375, signedIn: false, clock: true, storage: withDraft(inSupport(10 * 60e3)), route: `/support/request?id=${T1}`,
      act: async (page, calls) => {
        check('the draft is in the box', (await page.getByTestId('request-composer-input').inputValue()) === 'The reference is 20261214');
        await page.getByTestId('request-composer-input').fill('The reference is 20261214-8841');
        await page.clock.fastForward(11 * 60e3);
        await settle(page, 2000);
        check('told that it ended', path(page) === '/auth/support-ended');
        check('the last letters typed are kept', /20261214-8841/.test(await stored(page, `tcx_support_${USER}`)));
        await tap(page, 'support-ended-support');
        check('support can be signed in to again', await page.getByTestId('login-support').isVisible());
        void calls;
      },
    },
    {
      ...home, name: 'signed-out-without-an-answer', width: 375, signedIn: false, storage: withDraft(inSupport()), api: { ...frozen, 'POST /user/logout': 'loading' },
      act: async (page, calls) => {
        await tap(page, 'support-sign-out', 700);
        await tap(page, 'support-sign-out-sheet-confirm', 2500);
        check('the token is gone though the server never answered', (await stored(page, KEY)) === null && calls['POST /user/logout'] === 1);
        check('drafts stay', (await stored(page, `tcx_support_${USER}`)) !== null);
        check('at the log-in', path(page) === '/auth/login');
      },
    },
    { ...home, name: 'requests-signed-out', width: 375, signedIn: false, storage: {}, route: '/support/requests', act: async (page) => check('the requests need a sign-in', path(page).startsWith('/auth/')) },
    { name: 'help-signed-out', route: '/support/contact-support', width: 375, signedIn: false, height: 1000 },

    // Taps on notices
    {
      ...home, name: 'push-tap', width: 375, signedIn: false, storage: () => ({ ...inSupport()(), dev_push: 'on' }),
      act: async (page, calls) => {
        console.log('   push tools:', await page.evaluate(() => Object.keys(window).filter((key) => key.startsWith('dev')).join(', ')));
        await deliver(page, 'Deposit received', 'Your deposit was credited.', { event: 'deposit.credited' });
        await settle(page);
        check('news of money is not said', !(await page.getByText('Your deposit was credited.').isVisible()));
        await page.evaluate(() => window.devTap({ event: 'deposit.credited' }));
        await settle(page);
        check('a money notice opens nothing', path(page) === '/support/contact-support');
        await page.evaluate((id) => window.devTap({ event: 'support.replied', ticketId: id }), T1);
        await settle(page, 2000);
        check('an answer opens its request', path(page) === '/support/request');
        onlySupport(calls);
      },
    },

    // Money taken back (B318)
    ...both({ name: 'taken-back-part', signedIn: true, route: '/pay/fiat-receipt?reference=WD-7F3K29', height: 1100, api: { ...transactions, 'GET /pay/transactions/WD-7F3K29': taken } }),
    ...both({ name: 'taken-back-whole', signedIn: true, route: '/pay/fiat-receipt?reference=WD-7F3K29', height: 1100, api: { ...transactions, 'GET /pay/transactions/WD-7F3K29': takenWhole } }),
    ...both({ name: 'taken-back-list', signedIn: true, route: '/transaction/transactions', api: { ...transactions, 'GET /pay/transactions': takenList } }),
    ...both({
      name: 'taken-back-notice', signedIn: true, route: '/notifications',
      api: {
        'GET /profile/notifications': { data: [{ id: 'n1', type: 'WITHDRAW', title: 'We took back a payment', body: 'The bank paid your withdrawal WD-7F3K29 after we had returned the money to your wallet, so we took back 1,234.50 NGN.', read: false, createdAt: new Date(Date.now() - HOUR).toISOString(), metaData: { event: 'withdraw.recovered', reference: 'WD-7F3K29', amount: '1,234.50', currency: 'NGN' } }] },
      },
    }),
  ],
};
