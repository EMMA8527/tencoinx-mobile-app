// Run: node --experimental-strip-types --test services/supportSession.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isSupportRoute } from './supportRoutes.ts';
import {
  createSupportDesk,
  endOnThisPhone,
  parseStoredSupport,
  readSupportSignIn,
  serialiseSupport,
  SUPPORT_SESSION_MS,
  type SupportCredential,
  type SupportSession,
} from './supportSession.ts';

const HOUR = 60 * 60_000;
const START = 1_700_000_000_000;
const answer = (over: Record<string, unknown> = {}) => ({
  success: true,
  accessToken: 'support-1',
  expiresAt: new Date(START + SUPPORT_SESSION_MS).toISOString(),
  scope: 'SUPPORT',
  firstName: 'Emma',
  ...over,
});
const signIn = (over: Record<string, unknown> = {}, userId = 'u1'): SupportSession => {
  const session = readSupportSignIn(answer(over), userId, START);
  assert.ok(session);
  return session;
};
const settle = () => new Promise((resolve) => setImmediate(resolve));

/** A phone with one storage slot, a clock that moves when told to, and a log of what happened in which order. */
function phone(stored: string | null = null) {
  let now = START;
  let timers: { at: number; run: () => void }[] = [];
  const log: string[] = [];
  const told: SupportCredential[] = [];
  const device = { stored, log, told, server: (): Promise<unknown> => Promise.resolve() };
  const desk = createSupportDesk({
    slot: {
      read: async () => device.stored,
      write: async (value) => { log.push('write'); device.stored = value; },
      remove: async () => { log.push('remove'); device.stored = null; },
    },
    now: () => now,
    schedule: (run, ms) => {
      const timer = { at: now + ms, run };
      timers.push(timer);
      return () => { timers = timers.filter((other) => other !== timer); };
    },
    tellServer: (credential) => { told.push(credential); return device.server(); },
  });
  return {
    desk,
    device,
    timers: () => timers.length,
    /** The phone slept: the clock moves, no timer fires. */
    sleep: (ms: number) => { now += ms; },
    pass: (ms: number) => {
      now += ms;
      const due = timers.filter((timer) => timer.at <= now);
      timers = timers.filter((timer) => timer.at > now);
      for (const timer of due) timer.run();
    },
  };
}
const nothing = async () => undefined;

test('only an answer that says SUPPORT starts one', () => {
  assert.deepEqual(readSupportSignIn(answer(), 'u1', START), {
    credential: { scope: 'SUPPORT', token: 'support-1' },
    userId: 'u1',
    firstName: 'Emma',
    endsAt: START + SUPPORT_SESSION_MS,
  });
  const full = { success: true, accessToken: 'full-1', user: { id: 'u1' } };
  for (const bad of [full, answer({ scope: 'FULL' }), answer({ scope: undefined }), answer({ accessToken: '' }), answer({ expiresAt: 'soon' }), answer({ expiresAt: null }), null, 'x', []]) {
    assert.equal(readSupportSignIn(bad, 'u1', START), null, JSON.stringify(bad));
  }
  assert.equal(readSupportSignIn(answer(), '', START), null);
});

test('a phone with a wrong clock still gets its 24 hours', () => {
  assert.equal(endOnThisPhone(START + HOUR, START), START + HOUR);
  // Two days ahead of the server, and two days behind
  assert.equal(endOnThisPhone(START - 24 * HOUR, START), START + SUPPORT_SESSION_MS);
  assert.equal(endOnThisPhone(START + 72 * HOUR, START), START + SUPPORT_SESSION_MS);
});

test('what is stored reads back whole, or not at all', () => {
  const session = signIn();
  assert.deepEqual(parseStoredSupport(serialiseSupport(session)), session);
  for (const bad of [null, '', 'full-token', '{}', '[]', '"x"', '{"token":"t","userId":"u1"}', '{"token":"t","userId":"u1","endsAt":"9"}', '{"token":"","userId":"u1","endsAt":9}', '{"token":"t","endsAt":9}']) {
    assert.equal(parseStoredSupport(bad), null, String(bad));
  }
});

test('the full session is forgotten before this one is kept', async () => {
  const { desk, device } = phone();
  const session = signIn();
  const starting = desk.start(session, async () => { await settle(); device.log.push('full cleared'); });
  // In use at once, so nothing can ask for a full session meanwhile
  assert.deepEqual(desk.getState(), { kind: 'active', session });
  await starting;
  assert.deepEqual(device.log, ['full cleared', 'write']);
  assert.deepEqual(parseStoredSupport(device.stored), session);
});

test('a restart keeps it until its end', async () => {
  const stored = serialiseSupport(signIn());
  const early = phone(stored);
  early.sleep(23 * HOUR);
  await early.desk.restore();
  assert.equal(early.desk.getState().kind, 'active');

  const late = phone(stored);
  late.sleep(SUPPORT_SESSION_MS);
  const seen: string[] = [];
  late.desk.subscribe(() => seen.push(late.desk.getState().kind));
  await late.desk.restore();
  await settle();
  assert.deepEqual(late.desk.getState(), { kind: 'none', ended: 'expired' });
  assert.deepEqual(seen, ['none'], 'never open, not even for a moment');
  assert.equal(late.device.stored, null);
});

test('a restart without one says nothing, and an unreadable one is removed', async () => {
  const empty = phone();
  await empty.desk.restore();
  assert.deepEqual(empty.desk.getState(), { kind: 'none', ended: null });
  const broken = phone('{"token":');
  await broken.desk.restore();
  assert.deepEqual(broken.desk.getState(), { kind: 'none', ended: null });
  assert.equal(broken.device.stored, null);
});

test('it ends at its end, by the timer or on return', async () => {
  const awake = phone();
  await awake.desk.start(signIn(), nothing);
  awake.pass(SUPPORT_SESSION_MS - 1);
  assert.equal(awake.desk.getState().kind, 'active');
  awake.pass(1);
  await settle();
  assert.deepEqual(awake.desk.getState(), { kind: 'none', ended: 'expired' });
  assert.equal(awake.device.stored, null);

  const asleep = phone();
  await asleep.desk.start(signIn(), nothing);
  asleep.sleep(SUPPORT_SESSION_MS);
  asleep.desk.check();
  assert.deepEqual(asleep.desk.getState(), { kind: 'none', ended: 'expired' });
  assert.equal(asleep.timers(), 0);
});

test('looking again never moves its end, and one timer runs', async () => {
  const { desk, sleep, timers } = phone();
  await desk.start(signIn(), nothing);
  for (let hour = 0; hour < 23; hour++) { sleep(HOUR); desk.check(); }
  assert.equal(timers(), 1);
  sleep(HOUR);
  desk.check();
  assert.equal(desk.getState().kind, 'none');
});

test('a refusal ends it only when it is for the one in use', async () => {
  const { desk, device } = phone();
  await desk.start(signIn(), nothing);
  desk.refused('full-1');
  desk.refused('support-0');
  assert.equal(desk.getState().kind, 'active');
  desk.refused('support-1');
  await settle();
  assert.deepEqual(desk.getState(), { kind: 'none', ended: 'refused' });
  assert.equal(device.stored, null);
  desk.endSeen();
  assert.deepEqual(desk.getState(), { kind: 'none', ended: null });
});

test('signing out clears the phone when the server never answers, or refuses', async () => {
  for (const server of [() => new Promise(() => undefined), () => Promise.reject(new Error('offline'))]) {
    const { desk, device } = phone();
    await desk.start(signIn(), nothing);
    device.server = server;
    await desk.signOut();
    assert.equal(device.stored, null);
    assert.deepEqual(desk.getState(), { kind: 'none', ended: null });
    assert.deepEqual(device.told, [{ scope: 'SUPPORT', token: 'support-1' }]);
  }
});

test('signing out while it is still being kept leaves nothing behind', async () => {
  const { desk, device } = phone();
  const starting = desk.start(signIn(), settle);
  const leaving = desk.signOut();
  await Promise.all([starting, leaving]);
  assert.equal(device.stored, null);
  assert.ok(!device.log.includes('write'), 'the token never reaches storage');
  assert.equal(desk.getState().kind, 'none');
});

test('a full log-in forgets it without a word', async () => {
  const { desk, device } = phone();
  await desk.start(signIn(), nothing);
  await desk.forget();
  assert.equal(device.stored, null);
  assert.deepEqual(desk.getState(), { kind: 'none', ended: null });
  assert.deepEqual(device.told, []);
});

test('only the six support requests and the sign-out are open', () => {
  const list = '/api/support/tickets';
  const open: [string, string][] = [
    ['GET', list], ['GET', `${list}?limit=20&cursor=c`], ['GET', `${list}/unread`], ['GET', `${list}/abc`], ['get', `${list}/abc?limit=100`],
    ['POST', list], ['POST', `${list}/abc/messages`], ['POST', `${list}/abc/close`], ['POST', '/api/user/logout'],
  ];
  for (const [method, path] of open) assert.equal(isSupportRoute(method, path), true, `${method} ${path}`);
  const closed: [string, string][] = [
    ['GET', '/api/user/me'], ['GET', '/api/user/overview'], ['GET', '/api/user/logout'], ['POST', '/api/user/logout-all'], ['GET', '/api/market/tickers'],
    ['POST', '/api/auth/unlock'], ['POST', '/api/auth/signin/pin'], ['POST', '/api/profile/push-token'], ['GET', '/api/pay/transactions'],
    ['DELETE', list], ['PUT', `${list}/abc/messages`],['DELETE', `${list}/abc`], ['PATCH', `${list}/abc`], ['POST', `${list}/abc`], ['POST', `${list}/abc/other`], ['GET', `${list}/abc/messages`],
    ['GET', `${list}x`], ['GET', '/api/user/me?x=/api/support/tickets'],
  ];
  for (const [method, path] of closed) assert.equal(isSupportRoute(method, path), false, `${method} ${path}`);
});
