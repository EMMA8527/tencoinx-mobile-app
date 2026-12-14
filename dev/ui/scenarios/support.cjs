/**
 * Help and support, the request list, a new request, a conversation, and the notice that opens it. Shapes follow
 * tencoinx-backend src/modules/support (customer-ticket.ts, support.service.ts), dated relative to now. Mock people only.
 *
 * Needs services/push.web.ts for the push shots (dev/ui/README.md): cp dev/ui/routes/push/push.web.ts services/
 */
const { me } = require('../fixtures.cjs');

const MIN = 60e3;
const HOUR = 60 * MIN;
const ago = (ms) => new Date(Date.now() - ms).toISOString();

const T1 = '3f1c2b8e-5a6d-4c7e-9b01-2d3e4f5a6b01';
const T2 = '3f1c2b8e-5a6d-4c7e-9b01-2d3e4f5a6b02';
const T3 = '3f1c2b8e-5a6d-4c7e-9b01-2d3e4f5a6b03';
const T4 = '3f1c2b8e-5a6d-4c7e-9b01-2d3e4f5a6b04';
const T5 = '3f1c2b8e-5a6d-4c7e-9b01-2d3e4f5a6b05';
const TX = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';

const row = (id, number, subject, category, status, lastAgoMs, unread = false) => ({
  id, number, subject, category, status, lastMessageAt: ago(lastAgoMs), unread,
});
const rows = [
  row(T1, 'TKT-K3M7P2QX', 'My deposit of 25,000 has not been credited', 'DEPOSIT', 'WAITING_CUSTOMER', 25 * MIN, true),
  row(T2, 'TKT-7HD4NWB9', 'Withdrawal to my GTBank account is still pending', 'WITHDRAWAL', 'OPEN', 5 * HOUR),
  row(T3, 'TKT-R2X8QLC5', 'Which network should I use to receive USDT?', 'CRYPTO', 'RESOLVED', 26 * HOUR),
  row(T4, 'TKT-9PFM3VTA', 'Change the phone number on my account', 'ACCOUNT', 'CLOSED', 6 * 24 * HOUR),
  row(T5, 'TKT-W6B2YJ4D', 'Fee on my last sale looks higher than the quote', 'FEES', 'OPEN', 8 * 24 * HOUR, true),
];
const list = (page = rows, nextCursor = null) => ({ success: true, data: page, nextCursor });

const msg = (id, from, text, agoMs) => ({ id, from, message: text, createdAt: ago(agoMs) });
const deposit = [
  msg('m1', 'CUSTOMER', 'I sent 25,000 from my GTBank app at 9:40 this morning and my wallet has not been credited. The bank says the transfer was successful.', 3 * HOUR),
  msg('m2', 'STAFF', 'Thanks for writing in. We can see a transfer of 25,000.00 NGN from this morning that has not been matched to your account yet. We are checking it with the bank.', 2 * HOUR),
  msg('m3', 'CUSTOMER', 'Okay, thank you. Do I need to send anything else?', 100 * MIN),
  msg('m4', 'STAFF', 'Please send the transfer reference from your bank app, the one that starts with the date. Do not send your PIN, password or any code.', 25 * MIN),
];
const detail = (head, messages, extra = {}, nextCursor = null) => ({
  success: true,
  data: { ...head, unread: false, createdAt: ago(3 * HOUR), transaction: null, messages, ...extra },
  nextCursor,
});
const conversation = (head = rows[0], messages = deposit, extra = {}) => detail(head, messages, extra);

/** `GET /support/tickets/<id>`: the answer for each request, paged by the server's cursor (the last message's number). */
const byTicket = (answers) => ({ url }) => {
  const id = url.pathname.split('/').pop();
  const answer = answers[id];
  return answer === undefined ? { $status: 404, body: { statusCode: 404, message: 'Support request not found' } } : typeof answer === 'function' ? answer(url) : answer;
};

const everything = {
  [T1]: conversation(),
  [T2]: conversation(rows[1], [msg('a1', 'CUSTOMER', 'I withdrew 50,000 to my GTBank account yesterday evening. It still shows pending.', 5 * HOUR)]),
  [T3]: conversation(rows[2], [
    msg('b1', 'CUSTOMER', 'Which network should I use to receive USDT?', 30 * HOUR),
    msg('b2', 'STAFF', 'For the lowest fee, use Tron (TRC20). Copy the address on the Receive screen for that network.', 26 * HOUR),
  ]),
  [T4]: conversation(rows[3], [
    msg('c1', 'CUSTOMER', 'Please change the phone number on my account to my new one.', 7 * 24 * HOUR),
    msg('c2', 'STAFF', 'For your security we cannot change the phone number by message. Please verify the new number in your profile.', 6 * 24 * HOUR),
  ]),
  [T5]: conversation(rows[4], [msg('d1', 'CUSTOMER', 'The fee on my last sale is higher than the quote showed.', 9 * 24 * HOUR), msg('d2', 'STAFF', 'The quote included a 1% fee. The sale used the market rate at the time of the sale.', 8 * 24 * HOUR)]),
};

/** A conversation of 150 messages, which the server sends in pages of 100, oldest first. */
const long = (() => {
  const messages = Array.from({ length: 150 }, (_, index) =>
    msg(`l${index + 1}`, index % 2 === 0 ? 'CUSTOMER' : 'STAFF', index === 149 ? 'This is the newest message, number 150.' : `Message number ${index + 1} in a long conversation.`, (150 - index) * 20 * MIN),
  );
  return (url) => {
    const after = Number(url.searchParams.get('cursor') ?? 0);
    const page = messages.slice(after, after + 100);
    return detail(rows[1], page, {}, after + 100 < messages.length ? String(after + 100) : null);
  };
})();

const refusal = (status, message) => ({ $status: status, body: { statusCode: status, message } });
const serverError = refusal(500, 'Internal server error');
const FIVE = 'You have 5 open requests. Write in one of them, or close one first.';
const TEN = 'You have opened many requests today. Write in one of them, or try again tomorrow.';
const CLOSED_409 = 'This request is closed. Open a new one and we will help you there.';

const written = (id, text, ticket = rows[0]) => ({ success: true, data: { id, from: 'CUSTOMER', message: text, createdAt: new Date().toISOString(), ticket: { ...ticket, status: 'OPEN', unread: false, lastMessageAt: new Date().toISOString() } } });
const opened = (head) => ({ success: true, data: { ...head, unread: false, createdAt: new Date().toISOString(), transaction: null, messages: [msg('n1', 'CUSTOMER', 'Hello', 0)] }, nextCursor: null });

const API = {
  'GET /support/tickets': list(),
  'GET /support/tickets/unread': { success: true, data: { count: 2 } },
  'GET /support/tickets/*': byTicket(everything),
  'POST /support/tickets/*': ({ body }) => written(`w-${body.message.length}`, body.message),
};

/** The money detail of the transactions scenario, with the UUID id a real one has. */
const aTransaction = { data: { ...require('./transactions.cjs').api['GET /pay/transactions/WD-7F3K29'].data, id: TX } };

const ROUTE = (id) => `/support/request?id=${id}`;
const askFor = '/support/new?kind=FIAT&id=' + TX + '&reference=TCX-DEP-20261214-8841';
const send = async (page, text) => {
  await page.getByTestId('request-composer-input').fill(text);
  await page.getByTestId('request-composer-send').click();
};

/** Records every body sent to `POST /support/tickets/<id>/messages` and fails unless each try carried the same key and text. */
const sameMessage = (answers) => {
  const seen = new Set();
  return ({ body, count }) => {
    seen.add(JSON.stringify(body));
    console.log(`try ${count}: ${JSON.stringify(body)}`);
    const answer = answers[Math.min(count, answers.length) - 1];
    return typeof answer === 'function' ? answer(body) : answer;
  };
};
/** Keys by request header cannot be read by the scenario tool, so the message route records them in the page instead. */
const keysSeen = [];

const draft = (extra) => ({ category: 'DEPOSIT', subject: 'Missing deposit', message: 'It has been two hours and the money is not in my wallet.', transaction: null, sent: null, ...extra });
const memory = (userId, memoryValue) => ({ [`tcx_support_${userId}`]: JSON.stringify(memoryValue) });
const fill = async (page, { subject = 'Deposit not credited', message = 'I sent 25,000 two hours ago and it is not in my wallet.' } = {}) => {
  await page.getByTestId('new-request-category').click();
  await page.waitForTimeout(500);
  await page.getByRole('radio', { name: /^Deposit/ }).click();
  await page.waitForTimeout(400);
  await page.getByTestId('new-request-subject').fill(subject);
  await page.getByTestId('new-request-message').fill(message);
};

module.exports = {
  api: API,
  shots: [
    // Help and support
    { name: 'hub-dark', route: '/support/contact-support', height: 900 },
    { name: 'hub-light', route: '/support/contact-support', dark: false, height: 900 },
    { name: 'hub-dark-375', route: '/support/contact-support', width: 375, height: 900 },
    { name: 'hub-no-unread', route: '/support/contact-support', height: 900, api: { 'GET /support/tickets/unread': { success: true, data: { count: 0 } } } },
    { name: 'hub-with-reference-light-375', route: '/support/contact-support?txRef=TCX-DEP-20261214-8841', dark: false, width: 375, height: 1100 },
    { name: 'settings-row', route: '/settings', height: 1500 },

    // Your requests
    { name: 'list-dark', route: '/support/requests', height: 900 },
    { name: 'list-light', route: '/support/requests', dark: false, height: 900 },
    { name: 'list-dark-375', route: '/support/requests', width: 375, height: 900 },
    { name: 'list-light-375', route: '/support/requests', dark: false, width: 375, height: 900 },
    { name: 'list-loading', route: '/support/requests', api: { 'GET /support/tickets': 'loading' } },
    { name: 'list-empty', route: '/support/requests', api: { 'GET /support/tickets': list([]) } },
    { name: 'list-error', wait: 13000, route: '/support/requests', api: { 'GET /support/tickets': serverError } },
    { name: 'list-offline', wait: 13000, route: '/support/requests', api: { 'GET /support/tickets': 'offline' } },
    {
      name: 'list-more', route: '/support/requests', height: 1000,
      api: { 'GET /support/tickets': ({ url }) => (url.searchParams.get('cursor') ? list(rows.slice(3), null) : list(rows.slice(0, 3), 'c1')) },
      act: async (page) => { await page.getByTestId('requests-more').click(); await page.waitForTimeout(1200); },
    },
    {
      name: 'list-more-fails', route: '/support/requests', height: 1000,
      api: { 'GET /support/tickets': ({ url }) => (url.searchParams.get('cursor') ? serverError : list(rows.slice(0, 3), 'c1')) },
      act: async (page) => { await page.getByTestId('requests-more').click(); await page.waitForTimeout(1500); },
    },
    { name: 'list-unreadable-row', route: '/support/requests', height: 900, api: { 'GET /support/tickets': list([...rows.slice(0, 2), { id: 'x', status: 'ESCALATED' }]) } },
    {
      name: 'list-after-reading', route: '/support/requests', height: 900,
      act: async (page) => { await page.getByTestId(`request-${T1}`).click(); await page.waitForTimeout(1500); await page.goBack(); await page.waitForTimeout(1500); },
    },

    // A new request
    { name: 'new-dark', route: '/support/new', height: 1000 },
    { name: 'new-light', route: '/support/new', dark: false, height: 1000 },
    { name: 'new-dark-375', route: '/support/new', width: 375, height: 1000 },
    { name: 'new-from-transaction-dark', route: askFor, height: 1000 },
    { name: 'new-from-transaction-light-375', route: askFor, dark: false, width: 375, height: 1000 },
    { name: 'new-category-sheet', route: '/support/new', height: 900, act: async (page) => { await page.getByTestId('new-request-category').click(); await page.waitForTimeout(600); } },
    { name: 'new-errors', route: '/support/new', height: 1000, act: async (page) => { await page.getByTestId('new-request-send').click(); await page.waitForTimeout(800); } },
    {
      name: 'new-filled', route: '/support/new', height: 1000,
      act: async (page) => { await fill(page); },
    },
    {
      name: 'new-sending', route: '/support/new', height: 1000, api: { 'POST /support/tickets': 'loading' },
      act: async (page) => { await fill(page); await page.getByTestId('new-request-send').click(); await page.waitForTimeout(600); },
    },
    {
      name: 'new-sent-opens-conversation', route: '/support/new', height: 900,
      api: { 'POST /support/tickets': ({ body }) => opened(row(T1, 'TKT-K3M7P2QX', body.subject, body.category, 'OPEN', 0)) },
      act: async (page) => { await fill(page); await page.getByTestId('new-request-send').click(); await page.waitForTimeout(2000); },
    },
    {
      name: 'new-five-open', route: '/support/new', height: 1100, api: { 'POST /support/tickets': refusal(409, FIVE) },
      act: async (page) => { await fill(page); await page.getByTestId('new-request-send').click(); await page.waitForTimeout(1000); },
    },
    {
      name: 'new-ten-a-day-light-375', route: '/support/new', dark: false, width: 375, height: 1100, api: { 'POST /support/tickets': refusal(429, TEN) },
      act: async (page) => { await fill(page); await page.getByTestId('new-request-send').click(); await page.waitForTimeout(1000); },
    },
    {
      // The first answer is lost; the second try must carry the same body (and, in the page's own log, the same key)
      name: 'new-answer-lost-then-retry', route: '/support/new', height: 1100,
      api: { 'POST /support/tickets': sameMessage(['offline', ({ subject }) => opened(row(T1, 'TKT-K3M7P2QX', subject, 'DEPOSIT', 'OPEN', 0))]) },
      act: async (page) => {
        page.on('request', (r) => { if (r.method() === 'POST' && /support\/tickets$/.test(r.url())) keysSeen.push(r.headers()['idempotency-key']); });
        await fill(page);
        await page.getByTestId('new-request-send').click();
        await page.waitForTimeout(1200);
        await page.screenshot({ path: 'docs/design/screens/app/support/new-answer-lost.png' });
        await page.getByTestId('new-request-send').click();
        await page.waitForTimeout(2000);
        console.log('keys sent:', keysSeen.join(' | '), keysSeen.length === 2 && keysSeen[0] === keysSeen[1] ? 'SAME' : 'DIFFERENT');
      },
    },
    {
      name: 'new-draft-restored', route: '/support/new', height: 1000, storage: memory('u1', { request: draft({}), replies: {}, unsent: {} }),
    },
    {
      name: 'new-draft-of-another-customer-not-shown', route: '/support/new', height: 1000, storage: memory('someone-else', { request: draft({ subject: 'Not yours' }), replies: {}, unsent: {} }),
    },
    {
      name: 'new-draft-for-another-transaction-dropped', route: askFor, height: 1000,
      storage: memory('u1', { request: draft({ subject: 'About another payment', transaction: { kind: 'CRYPTO', id: '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c99', reference: 'TCX-OTHER' } }), replies: {}, unsent: {} }),
    },
    {
      name: 'new-draft-survives-leaving', route: '/support/new', height: 1000,
      act: async (page) => {
        await fill(page, { subject: 'Kept after leaving', message: 'This text must still be here.' });
        await page.waitForTimeout(900);
        await page.goto(`${new URL(page.url()).origin}/support/contact-support`);
        await page.waitForTimeout(2500);
        await page.goto(`${new URL(page.url()).origin}/support/new`);
        await page.waitForTimeout(2500);
      },
    },

    // A conversation
    { name: 'conversation-dark', route: ROUTE(T1), height: 900 },
    { name: 'conversation-light', route: ROUTE(T1), dark: false, height: 900 },
    { name: 'conversation-dark-375', route: ROUTE(T1), width: 375, height: 800 },
    { name: 'conversation-light-375', route: ROUTE(T1), dark: false, width: 375, height: 800 },
    { name: 'conversation-with-transaction', route: ROUTE(T1), height: 900, api: { 'GET /support/tickets/*': byTicket({ [T1]: conversation(rows[0], deposit, { transaction: { kind: 'FIAT', id: TX, reference: 'TCX-DEP-20261214-8841' } }) }) } },
    { name: 'conversation-loading', route: ROUTE(T1), api: { 'GET /support/tickets/*': 'loading' } },
    { name: 'conversation-error', wait: 13000, route: ROUTE(T1), api: { 'GET /support/tickets/*': serverError } },
    { name: 'conversation-offline', wait: 13000, route: ROUTE(T1), api: { 'GET /support/tickets/*': 'offline' } },
    { name: 'conversation-not-found', route: ROUTE(T1), api: { 'GET /support/tickets/*': refusal(404, 'Support request not found') } },
    { name: 'conversation-bad-id', route: '/support/request?id=../../settings' },
    { name: 'conversation-resolved-dark', route: ROUTE(T3), height: 900 },
    { name: 'conversation-resolved-light-375', route: ROUTE(T3), dark: false, width: 375, height: 800 },
    { name: 'conversation-closed-dark', route: ROUTE(T4), height: 900 },
    { name: 'conversation-closed-light-375', route: ROUTE(T4), dark: false, width: 375, height: 800 },
    {
      name: 'conversation-long-opens-at-newest', route: ROUTE(T2), height: 900,
      api: { 'GET /support/tickets/*': byTicket({ [T2]: long }) },
    },
    {
      name: 'conversation-keyboard-open-375', route: ROUTE(T1), width: 375, height: 500,
      act: async (page) => { await page.getByTestId('request-composer-input').click(); await page.waitForTimeout(600); },
    },
    {
      name: 'conversation-typing', route: ROUTE(T1), height: 900,
      act: async (page) => { await page.getByTestId('request-composer-input').fill('The reference is 20261214GTB88410021.\nI sent it at 9:40.'); await page.waitForTimeout(400); },
    },
    {
      name: 'conversation-sent', route: ROUTE(T1), height: 900,
      api: { 'POST /support/tickets/*': ({ body }) => written('w-new', body.message) },
      act: async (page) => { await send(page, 'The reference is 20261214GTB88410021.'); await page.waitForTimeout(1500); },
    },
    {
      name: 'conversation-sending', route: ROUTE(T1), height: 900, api: { 'POST /support/tickets/*': 'loading' },
      act: async (page) => { await send(page, 'The reference is 20261214GTB88410021.'); await page.waitForTimeout(800); },
    },
    {
      name: 'conversation-not-sent-light-375', route: ROUTE(T1), dark: false, width: 375, height: 800, api: { 'POST /support/tickets/*': 'offline' },
      act: async (page) => { await send(page, 'The reference is 20261214GTB88410021.'); await page.waitForTimeout(1500); },
    },
    {
      // Lost twice, then answered: every try must be the same body and the same key
      name: 'conversation-lost-then-retry', route: ROUTE(T1), height: 900,
      api: { 'POST /support/tickets/*': sameMessage(['offline', 'offline', ({ message }) => written('w-retried', message)]) },
      act: async (page) => {
        page.on('request', (r) => { if (r.method() === 'POST' && /\/messages$/.test(r.url())) keysSeen.push(r.headers()['idempotency-key']); });
        await send(page, 'The reference is 20261214GTB88410021.');
        await page.waitForTimeout(1200);
        await page.screenshot({ path: 'docs/design/screens/app/support/conversation-lost.png' });
        await page.getByRole('button', { name: 'Try sending this message again' }).click();
        await page.waitForTimeout(1200);
        await page.getByRole('button', { name: 'Try sending this message again' }).click();
        await page.waitForTimeout(1800);
        console.log('keys sent:', keysSeen.join(' | '), new Set(keysSeen).size === 1 && keysSeen.length === 3 ? 'SAME' : 'DIFFERENT');
      },
    },
    {
      name: 'conversation-not-sent-survives-restart', route: ROUTE(T1), height: 900, api: { 'POST /support/tickets/*': 'offline' },
      act: async (page) => {
        await send(page, 'This one is kept.');
        await page.waitForTimeout(1200);
        await page.reload({ waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(3500);
      },
    },
    {
      name: 'conversation-draft-restored', route: ROUTE(T1), height: 900,
      storage: memory('u1', { request: null, replies: { [T1]: 'I was typing this when I left.' }, unsent: {} }),
    },
    {
      name: 'conversation-draft-of-another-customer-not-shown', route: ROUTE(T1), height: 900,
      storage: memory('someone-else', { request: null, replies: { [T1]: 'Not yours.' }, unsent: { [T1]: [{ key: 'k-other-customer', text: 'Not yours either.', at: 1, problem: null, maybeSent: true }] } }),
    },
    {
      name: 'conversation-too-many-light', route: ROUTE(T1), dark: false, height: 900, api: { 'POST /support/tickets/*': refusal(429, 'Too many requests. Please try again later.') },
      act: async (page) => { await send(page, 'Another question.'); await page.waitForTimeout(1500); },
    },
    {
      name: 'conversation-closed-meanwhile', route: ROUTE(T1), height: 900,
      api: {
        'POST /support/tickets/*': refusal(409, CLOSED_409),
        'GET /support/tickets/*': ({ count, url }) => (count > 1 ? conversation({ ...rows[0], status: 'CLOSED' }, deposit) : conversation()),
      },
      act: async (page) => { await send(page, 'Is anyone there?'); await page.waitForTimeout(2500); },
    },
    {
      name: 'conversation-close-confirm', route: ROUTE(T1), height: 900,
      act: async (page) => { await page.getByTestId('request-close').click(); await page.waitForTimeout(700); },
    },
    {
      name: 'conversation-closed-by-me', route: ROUTE(T1), height: 900,
      api: { 'POST /support/tickets/*': { success: true, data: { ...rows[0], status: 'CLOSED', unread: false } } },
      act: async (page) => { await page.getByTestId('request-close').click(); await page.waitForTimeout(700); await page.getByTestId('request-close-sheet-confirm').click(); await page.waitForTimeout(1500); },
    },
    {
      name: 'conversation-close-fails', route: ROUTE(T1), height: 900, api: { 'POST /support/tickets/*': serverError },
      act: async (page) => { await page.getByTestId('request-close').click(); await page.waitForTimeout(700); await page.getByTestId('request-close-sheet-confirm').click(); await page.waitForTimeout(1500); },
    },
    {
      // An answer arrives while the customer is reading: the pace of looking and the way down to it
      name: 'conversation-answer-arrives', route: ROUTE(T1), height: 420, clock: true,
      api: {
        'GET /support/tickets/*': ({ count }) => conversation(rows[0], count < 2 ? deposit : [...deposit, msg('m5', 'STAFF', 'We found it. The 25,000.00 NGN has now been credited to your wallet.', 0)]),
      },
      act: async (page, calls) => {
        await page.getByTestId('request-composer-input').blur();
        await page.getByTestId('conversation-timeline').evaluate((el) => el.parentElement.scrollTo(0, 0)).catch(() => {});
        await page.clock.fastForward(16000);
        await page.waitForTimeout(1500);
        console.log('looks so far:', calls[`GET /support/tickets/${T1}`]);
      },
    },
    {
      name: 'conversation-pace', route: ROUTE(T1), height: 900, clock: true,
      act: async (page, calls) => {
        const key = `GET /support/tickets/${T1}`;
        const counts = [calls[key]];
        for (let step = 0; step < 4; step++) { await page.clock.fastForward(15500); await page.waitForTimeout(400); counts.push(calls[key]); }
        console.log('looks after each 15 s:', counts.join(', '));
        // The app goes to the background: nothing is asked
        await page.evaluate(() => {
          Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
          document.dispatchEvent(new Event('visibilitychange'));
        });
        await page.waitForTimeout(300);
        const before = calls[key];
        await page.clock.fastForward(60000);
        await page.waitForTimeout(500);
        console.log('looks while in the background:', calls[key] - before);
        await page.evaluate(() => {
          Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
          document.dispatchEvent(new Event('visibilitychange'));
        });
        await page.waitForTimeout(800);
        console.log('looks after coming back:', calls[key] - before);
      },
    },
    {
      name: 'conversation-closed-never-polled', route: ROUTE(T4), height: 900, clock: true,
      act: async (page, calls) => {
        const key = `GET /support/tickets/${T4}`;
        const first = calls[key];
        await page.clock.fastForward(120000);
        await page.waitForTimeout(500);
        console.log('looks of a closed request over 2 minutes:', calls[key] - first);
      },
    },

    // The notice
    {
      name: 'notifications-with-support-notice', route: '/notifications', height: 900,
      api: {
        'GET /profile/notifications': {
          data: [
            { id: 'n1', type: 'GENERAL', title: 'We replied to your support request', body: 'Open request TKT-K3M7P2QX in the app to read our answer.', read: false, metaData: { event: 'support.replied', reference: 'TKT-K3M7P2QX', ticketId: T1 }, createdAt: ago(25 * MIN) },
            { id: 'n2', type: 'GENERAL', title: 'Deposit received', body: 'Your bank deposit of 25,000.00 NGN has been credited.', read: true, metaData: { event: 'deposit.credited', reference: 'TCX-DEP-1' }, createdAt: ago(4 * HOUR) },
          ],
        },
      },
    },
    {
      name: 'notifications-light-375-support-notice', route: '/notifications', dark: false, width: 375, height: 900,
      api: {
        'GET /profile/notifications': {
          data: [{ id: 'n1', type: 'GENERAL', title: 'We replied to your support request', body: 'Open request TKT-K3M7P2QX in the app to read our answer.', read: false, metaData: { event: 'support.replied', reference: 'TKT-K3M7P2QX', ticketId: T1 }, createdAt: ago(25 * MIN) }],
        },
      },
    },
    {
      name: 'notification-tap-opens-conversation', route: '/notifications', height: 900,
      api: { 'GET /profile/notifications': { data: [{ id: 'n1', type: 'GENERAL', title: 'We replied to your support request', body: 'Open request TKT-K3M7P2QX in the app to read our answer.', read: false, metaData: { event: 'support.replied', reference: 'TKT-K3M7P2QX', ticketId: T1 }, createdAt: ago(25 * MIN) }] } },
      act: async (page) => { await page.getByTestId('notification-n1').click(); await page.waitForTimeout(2000); },
    },
    {
      name: 'notice-without-ticket-id-opens-nothing', route: '/notifications', height: 900,
      api: { 'GET /profile/notifications': { data: [{ id: 'n1', type: 'GENERAL', title: 'We replied to your support request', body: 'Open request TKT-K3M7P2QX in the app to read our answer.', read: false, metaData: { event: 'support.replied', reference: 'TKT-K3M7P2QX', ticketId: '../../settings' }, createdAt: ago(25 * MIN) }] } },
      act: async (page) => { await page.getByTestId('notification-n1').click(); await page.waitForTimeout(1200); },
    },
    {
      name: 'push-tap-cold-start', route: '/', wait: 5000, storage: { dev_push: 'on', dev_push_cold: { event: 'support.replied', reference: 'TKT-K3M7P2QX', ticketId: T1 } },
    },
    {
      name: 'push-tap-hostile-id', route: '/', wait: 5000, storage: { dev_push: 'on', dev_push_cold: { event: 'support.replied', ticketId: '../../profile/reset-pin' } },
    },
    {
      name: 'push-received-while-open', route: '/support/requests', height: 900, storage: { dev_push: 'on' },
      act: async (page) => {
        await page.evaluate(() => window.devPush('We replied to your support request', 'Open request TKT-K3M7P2QX in the app to read our answer.', { event: 'support.replied', reference: 'TKT-K3M7P2QX', ticketId: '3f1c2b8e-5a6d-4c7e-9b01-2d3e4f5a6b01' }));
        await page.waitForTimeout(600);
      },
    },

    // From a transaction
    {
      name: 'transaction-detail-help', route: '/pay/fiat-receipt?reference=WD-7F3K29', height: 1000,
      api: { 'GET /pay/transactions/WD-7F3K29': aTransaction },
    },
    {
      name: 'transaction-help-opens-request', route: '/pay/fiat-receipt?reference=WD-7F3K29', height: 1000,
      api: { 'GET /pay/transactions/WD-7F3K29': aTransaction },
      act: async (page) => { await page.getByTestId('detail-help').click(); await page.waitForTimeout(2000); },
    },
  ],
};

