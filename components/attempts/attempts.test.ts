import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import type { AttemptStorage } from './attemptShelf';

// Run: node --experimental-strip-types --test components/attempts/attempts.test.ts

// The app imports without extensions; Node needs them
registerHooks({
  resolve: (specifier, context, next) =>
    next(/^\.\.?\//.test(specifier) && !specifier.endsWith('.ts') ? `${specifier}.ts` : specifier, context),
});
const { EARLIER_TRY_IS_OVER_MS, readAttemptFailure } = await import('./attemptRules.ts');
const { createShelf, sendAttempt } = await import('./attemptShelf.ts');

const refusal = (message: string, status: number, code?: string) => Object.assign(new Error(message), { status, code });
const offline = () => new TypeError('Network request failed');
const wrongPin = refusal('Incorrect transaction PIN', 401);
const ended = refusal('This withdrawal did not go through. Please start a new withdrawal.', 409);
const low = refusal('Insufficient balance', 400);

// --- What a failure says about the key ---

test('no clear answer is never a failure', () => {
  const aborted = Object.assign(new Error('Aborted'), { name: 'AbortError' });
  for (const error of [offline(), aborted, refusal('Something went wrong.', 500), refusal('x', 503), refusal('x', 504), refusal('x', 408), 'odd']) {
    assert.deepEqual(readAttemptFailure(error, null, 0), { kind: 'unknown' });
  }
});

test('the key is dropped only when nothing can exist under it', () => {
  const sent = 1000;
  const soon = sent + 10_000;
  const late = sent + EARLIER_TRY_IS_OVER_MS + 1;
  const forget = (error: Error, since: number | null, now: number) => {
    const failure = readAttemptFailure(error, since, now);
    return failure.kind === 'refused' && failure.forget;
  };
  const nothingDone = refusal('Crypto withdrawals are unavailable right now.', 503, 'NOTHING_DONE');
  // Nothing came before it: any refusal is the whole story
  for (const error of [wrongPin, low, nothingDone]) assert.equal(forget(error, null, soon), true, error.message);

  // After an unanswered try, these never settle it, however long ago it was
  const silent = [
    wrongPin,
    refusal('Withdrawals are locked on new devices.', 403),
    refusal('Check the request', 422),
    refusal('Please wait for your previous request to finish.', 429),
    nothingDone,
    refusal('Phone number verification is required before proceeding', 400),
    refusal('Set a transaction PIN before moving funds', 400),
    refusal('User profile not found', 404),
    refusal('Unsupported chain: tron', 400),
  ];
  for (const error of silent) assert.equal(forget(error, sent, late), false, error.message);

  // Past the lookup, so no row: true of the first try only once it cannot still be running
  assert.equal(forget(low, sent, soon), false);
  assert.equal(forget(low, sent, late), true);

  // It speaks of this very key
  const texts = [ended.message, 'This sale did not go through. Please start a new sale.', 'Your previous attempt with this request did not go through. Please try again.'];
  for (const text of texts) assert.equal(forget(refusal(text, 409), sent, soon), true, text);
});

// --- Keeping it and sending through it ---

interface Item {
  key: string;
  sentAt: number;
  to: string;
}
const parse = (value: unknown): Item | null => {
  const item = value as Partial<Item> | null;
  return typeof item?.key === 'string' && typeof item.sentAt === 'number' && typeof item.to === 'string' ? (item as Item) : null;
};

/** A phone whose storage outlives the app. `open()` starts the app again. */
function phone(clock = { now: 1000 }) {
  const disk = new Map<string, string>();
  const faults = { read: false, write: false };
  const storage: AttemptStorage = {
    getItemOrThrow: async (key) => {
      if (faults.read) throw new Error('keychain');
      return disk.get(key) ?? null;
    },
    setItemOrThrow: async (key, value) => {
      if (faults.write) {
        disk.delete(key); // As the iOS keychain does before it adds the new value
        throw new Error('disk full');
      }
      disk.set(key, value);
    },
    removeItem: async (key) => void disk.delete(key),
  };
  let keys = 0;
  const start = () => {
    const shelf = createShelf<Item>(storage, parse);
    const send = <R>(to: string, answer: (item: Item) => Promise<R>, options: { slot?: string; repeatOf?: string } = {}) =>
      sendAttempt<Item, R>({
        shelf, slot: options.slot ?? 'u1', noun: 'send', fresh: { key: `key-${(keys += 1)}`, sentAt: 0, to }, same: (a, b) => a.to === b.to,
        repeatOf: options.repeatOf, send: answer, now: () => clock.now,
      });
    const open = (slot = 'u1') => shelf.change(slot, (items) => items);
    return { shelf, send, open };
  };
  return { disk, faults, clock, start };
}

const lost = async (): Promise<never> => {
  throw offline();
};
const refuse = (error: Error) => async (): Promise<never> => {
  throw error;
};
const echoKey = async ({ key }: Item) => key;

test('it is on the phone before the request leaves', async () => {
  const { disk, start } = phone();
  let during = '';
  await start().send('a', async () => void (during = disk.get('u1') ?? ''));
  assert.match(during, /"key":"key-1"/);
  assert.equal(disk.has('u1'), false, 'an accepted one is gone');
});

test('if it cannot be saved or the record cannot be read, nothing is sent', async () => {
  for (const fault of ['write', 'read'] as const) {
    const { faults, start } = phone();
    faults[fault] = true;
    let sent = 0;
    const result = start().send('a', async () => void (sent += 1));
    await assert.rejects(result, /Nothing was sent: this phone couldn't save the send/);
    assert.equal(sent, 0, fault);
  }
});

test('after a restart the same send carries the same key, and then counts as repeated', async () => {
  const { start } = phone();
  assert.equal((await start().send('a', lost)).kind, 'unknown');
  const result = await start().send('a', echoKey);
  assert.deepEqual(result, { kind: 'accepted', answer: 'key-1', repeated: true });
  assert.equal((await start().open()).length, 0);
  assert.deepEqual(await start().send('a', echoKey), { kind: 'accepted', answer: 'key-3', repeated: false }, 'settled: the next is a new one');
});

test('an app closed while waiting still has it', async () => {
  const { start } = phone();
  void start().send('a', () => new Promise<never>(() => {}));
  await new Promise((done) => setTimeout(done, 5));
  assert.deepEqual((await start().open()).map(({ key }) => key), ['key-1']);
});

test('a different send never replaces one without an answer', async () => {
  const { start } = phone();
  const app = start();
  await app.send('a', lost);
  await app.send('b', lost);
  await app.send('c', echoKey);
  assert.deepEqual((await start().open()).map(({ key, to }) => [key, to]), [['key-1', 'a'], ['key-2', 'b']]);
});

test('each customer has their own', async () => {
  const { start } = phone();
  const app = start();
  await app.send('a', lost);
  const other = await app.send('a', echoKey, { slot: 'u2' });
  assert.equal(other.kind === 'accepted' && other.answer, 'key-2');
  assert.equal((await app.open()).length, 1);
});

test('a first refusal leaves nothing behind; a later one keeps the key and its age', async () => {
  const { clock, start } = phone();
  const app = start();
  const first = await app.send('a', refuse(wrongPin));
  assert.equal(first.kind === 'refused' && first.settled, true);
  assert.equal((await app.open()).length, 0);

  await app.send('a', lost);
  clock.now += 60_000;
  const later = await app.send('a', refuse(wrongPin));
  assert.equal(later.kind === 'refused' && later.settled, false);
  assert.deepEqual(await app.open(), [{ key: 'key-2', sentAt: 1000, to: 'a' }]);
  // Five minutes after the try without an answer, not after the wrong PIN
  clock.now = 1000 + EARLIER_TRY_IS_OVER_MS + 1;
  const last = await app.send('a', refuse(low));
  assert.equal(last.kind === 'refused' && last.settled, true);
});

test('a settled one is not started again from its own screen', async () => {
  const { start } = phone();
  const app = start();
  await app.send('a', lost);
  const result = await app.send('a', refuse(ended), { repeatOf: 'key-1' });
  assert.equal(result.kind === 'refused' && result.ended && result.settled, true);
  let sent = 0;
  await assert.rejects(app.send('a', async () => void (sent += 1), { repeatOf: 'key-1' }), /has ended/);
  assert.equal(sent, 0);
});

test('a refusal of the first try does not settle a second one that has left since', async () => {
  const { start } = phone();
  const app = start();
  let refuseFirst: (error: Error) => void = () => {};
  const first = app.send('a', () => new Promise<never>((_, reject) => (refuseFirst = reject)));
  await new Promise((done) => setTimeout(done, 5));
  const keys: string[] = [];
  const second = app.send('a', async ({ key }) => {
    keys.push(key);
    await new Promise((done) => setTimeout(done, 20));
    throw offline();
  });
  await new Promise((done) => setTimeout(done, 5));
  refuseFirst(low);
  const result = await first;
  assert.equal(result.kind === 'refused' && result.settled, false);
  await second;
  assert.deepEqual(keys, ['key-1']);
  assert.deepEqual((await app.open()).map(({ key }) => key), ['key-1']);
});

test('a write that fails keeps what was open before it', async () => {
  const { faults, start } = phone();
  const app = start();
  await app.send('a', lost);
  faults.write = true;
  await assert.rejects(app.send('b', echoKey));
  assert.deepEqual((await app.open()).map(({ to }) => to), ['a']);
  faults.write = false;
  await app.send('b', lost);
  assert.deepEqual((await start().open()).map(({ to }) => to), ['a', 'b'], 'stored again once the phone can');
});

test('what Sell stored as one attempt is read; damaged records are left out', async () => {
  const { disk, start } = phone();
  disk.set('u1', JSON.stringify({ key: 'old', sentAt: 1, to: 'a', uncertain: true }));
  assert.equal((await start().open())[0]?.key, 'old');
  disk.set('u1', JSON.stringify([{ key: 'k', sentAt: 1 }, { key: 'good', sentAt: 1, to: 'b' }]));
  assert.deepEqual((await start().open()).map(({ key }) => key), ['good']);
  disk.set('u1', '{');
  assert.equal((await start().open()).length, 0);
});
