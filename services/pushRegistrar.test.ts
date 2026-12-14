import assert from 'node:assert/strict';
import test from 'node:test';
import { createPushRegistrar, RETRY_GAP_MS, type DeviceToken } from './pushRegistrar.ts';

// Run: node --experimental-strip-types --test services/pushRegistrar.test.ts

const fcm = (token: string): DeviceToken => ({ token, tokenType: 'FCM' });
const flush = () => new Promise((done) => setImmediate(done));

function setup(options: { token?: DeviceToken | null; send?: (device: DeviceToken) => Promise<void> } = {}) {
  const state = { now: 1_000, token: options.token === undefined ? fcm('a') : options.token, reads: 0, sent: [] as string[], saved: 0 };
  const registrar = createPushRegistrar({
    read: async () => {
      state.reads += 1;
      return state.token;
    },
    send: async (device) => {
      state.sent.push(device.token);
      await options.send?.(device);
    },
    onSaved: () => {
      state.saved += 1;
    },
    now: () => state.now,
  });
  return { state, registrar };
}

test('nothing is read or sent while signed out', async () => {
  const { state, registrar } = setup();
  await registrar.sync();
  await registrar.tokenChanged(fcm('b'));
  assert.deepEqual([state.reads, state.sent], [0, []]);
});

test('a token is sent once per sign-in, however often sync runs', async () => {
  const { state, registrar } = setup();
  registrar.signedIn();
  await Promise.all([registrar.sync(), registrar.sync()]);
  await registrar.sync();
  registrar.signedIn();
  await registrar.sync();
  assert.deepEqual([state.sent, state.saved], [['a'], 1]);
  registrar.signedOut();
  registrar.signedIn();
  await registrar.sync();
  assert.deepEqual(state.sent, ['a', 'a']);
});

test('no permission is not a failure: the next sync asks again at once', async () => {
  const { state, registrar } = setup({ token: null });
  registrar.signedIn();
  await registrar.sync();
  state.token = fcm('a');
  await registrar.sync();
  assert.deepEqual(state.sent, ['a']);
});

test('a failure is silent and is tried again only after the gap', async () => {
  let up = false;
  const { state, registrar } = setup({
    send: async () => {
      if (!up) throw new Error('503');
    },
  });
  registrar.signedIn();
  await registrar.sync();
  // The phone's own token event, with the token that just failed, is not a reason to try again
  await registrar.tokenChanged(fcm('a'));
  state.now += RETRY_GAP_MS - 1;
  await registrar.sync();
  assert.deepEqual(state.sent, ['a']);
  up = true;
  state.now += 1;
  await registrar.sync();
  assert.deepEqual([state.sent, state.saved], [['a', 'a'], 1]);
});

test('a changed token is sent; the same one is not', async () => {
  const { state, registrar } = setup();
  registrar.signedIn();
  await registrar.sync();
  await registrar.tokenChanged(fcm('a'));
  await registrar.tokenChanged(fcm('b'));
  assert.deepEqual(state.sent, ['a', 'b']);
});

test('a token that changes during a request is sent after it', async () => {
  let release: () => void = () => undefined;
  const { state, registrar } = setup({
    send: (device) => (device.token === 'a' ? new Promise<void>((done) => (release = done)) : Promise.resolve()),
  });
  registrar.signedIn();
  const running = registrar.sync();
  await flush();
  await registrar.tokenChanged(fcm('a'));
  await registrar.tokenChanged(fcm('b'));
  assert.deepEqual(state.sent, ['a']);
  release();
  await running;
  assert.deepEqual([state.sent, state.saved], [['a', 'b'], 2]);
});

test('an answer that arrives after signing out counts for nobody', async () => {
  const releases: (() => void)[] = [];
  const { state, registrar } = setup({ send: () => new Promise<void>((done) => releases.push(done)) });
  registrar.signedIn();
  const first = registrar.sync();
  await flush();
  registrar.signedOut();
  registrar.signedIn();
  const second = registrar.sync();
  await flush();
  releases[0]?.();
  await first;
  assert.equal(state.saved, 0);
  releases[1]?.();
  await second;
  assert.deepEqual([state.sent, state.saved], [['a', 'a'], 1]);
});
