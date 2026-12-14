// Run: node --experimental-strip-types --test services/appLock.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CLOCK_SLACK_MS,
  HOLD_CAP_MS,
  IDLE_LIMIT_MS,
  SAVE_EVERY_MS,
  createAppLock,
  idleMs,
  isCovered,
  storedIdleMs,
} from './appLock.ts';

const MINUTE = 60_000;
const START = 1_700_000_000_000;

/** A phone whose clock only moves when told to. Timers run in order, as the real ones would. */
function phone() {
  let wall = START;
  let up = 1_000;
  let timers: { at: number; run: () => void }[] = [];
  const saves: (number | null)[] = [];
  const lock = createAppLock({
    now: () => ({ wall, up }),
    schedule: (run, ms) => {
      const timer = { at: up + ms, run };
      timers.push(timer);
      return () => {
        timers = timers.filter((other) => other !== timer);
      };
    },
    save: (at) => void saves.push(at),
  });
  const pass = (ms: number) => {
    const end = up + ms;
    for (;;) {
      const next = timers.filter((timer) => timer.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!next) break;
      timers = timers.filter((timer) => timer !== next);
      wall += next.at - up;
      up = next.at;
      next.run();
    }
    wall += end - up;
    up = end;
  };
  return {
    lock,
    pass,
    saves,
    status: () => lock.getState().status,
    /** The phone sleeps or the app is suspended: the clock moves on, timers and the steady clock do not. */
    sleep: (ms: number) => {
      wall += ms;
    },
    changeClock: (ms: number) => {
      wall += ms;
    },
    timers: () => timers.length,
    wall: () => wall,
  };
}

const signedIn = () => {
  const device = phone();
  device.lock.open();
  return device;
};

test('locks after 5 minutes without input, not before', () => {
  const { pass, status } = signedIn();
  pass(IDLE_LIMIT_MS - 1);
  assert.equal(status(), 'open');
  pass(1);
  assert.equal(status(), 'locked');
});

test('a customer who keeps touching the app is never locked, for longer than the 6 hours of a session', () => {
  const { lock, pass, status, timers } = signedIn();
  for (let minute = 0; minute < 7 * 60; minute += 4) {
    pass(4 * MINUTE);
    lock.input();
    assert.equal(status(), 'open');
    assert.equal(timers(), 1);
  }
});

test('the limit counts from the last input, not from the first', () => {
  const { lock, pass, status } = signedIn();
  pass(4 * MINUTE);
  lock.input();
  pass(IDLE_LIMIT_MS - 1);
  assert.equal(status(), 'open');
  pass(1);
  assert.equal(status(), 'locked');
});

test('a touch that arrives after the limit locks instead of counting', () => {
  const { lock, sleep, status } = signedIn();
  // The phone slept, so the timer never ran
  sleep(IDLE_LIMIT_MS);
  lock.input();
  assert.equal(status(), 'locked');
});

test('touches while locked do not open it or count', () => {
  const { lock, pass, status, saves } = signedIn();
  pass(IDLE_LIMIT_MS);
  saves.length = 0;
  lock.input();
  assert.equal(status(), 'locked');
  assert.deepEqual(saves, []);
});

test('time in another app counts as idle', () => {
  for (const [away, expected] of [[IDLE_LIMIT_MS - 1, 'open'], [IDLE_LIMIT_MS, 'locked']] as const) {
    const { lock, sleep, status } = signedIn();
    lock.setInFront(false);
    sleep(away);
    lock.setInFront(true);
    assert.equal(status(), expected);
  }
});

test('coming back is judged before anything is uncovered', () => {
  const { lock, sleep } = signedIn();
  const seen: boolean[] = [];
  lock.subscribe(() => seen.push(isCovered(lock.getState())));
  lock.setInFront(false);
  sleep(IDLE_LIMIT_MS);
  lock.setInFront(true);
  assert.deepEqual(seen, [true, true]);
});

test('the app is covered while it is not in front, and a signed-out app never is', () => {
  const { lock } = phone();
  lock.setInFront(false);
  assert.equal(isCovered(lock.getState()), false);
  lock.open();
  assert.equal(isCovered(lock.getState()), true);
  lock.setInFront(true);
  assert.equal(isCovered(lock.getState()), false);
});

test('a cold start before 5 minutes opens, after it locks', () => {
  for (const [closed, expected] of [[IDLE_LIMIT_MS - 1, 'open'], [IDLE_LIMIT_MS, 'locked'], [0, 'open']] as const) {
    const { lock, status, wall } = phone();
    lock.restore(String(wall() - closed));
    assert.equal(status(), expected);
  }
});

test('time before a cold start counts towards the limit after it', () => {
  const { lock, pass, status, wall } = phone();
  lock.restore(String(wall() - 4 * MINUTE));
  pass(MINUTE - 1);
  assert.equal(status(), 'open');
  pass(1);
  assert.equal(status(), 'locked');
});

test('a stored time that cannot be trusted locks', () => {
  for (const saved of [null, '', '  ', 'soon', 'NaN', 'Infinity', String(START + CLOCK_SLACK_MS + 1)]) {
    const { lock, status } = phone();
    lock.restore(saved);
    assert.equal(status(), 'locked', String(saved));
  }
  assert.equal(storedIdleMs(String(START + CLOCK_SLACK_MS), START), 0);
});

test('a clock moved back locks, a small correction does not', () => {
  const moved = signedIn();
  moved.changeClock(-CLOCK_SLACK_MS - 1);
  moved.lock.input();
  assert.equal(moved.status(), 'locked');

  const corrected = signedIn();
  corrected.changeClock(-CLOCK_SLACK_MS);
  corrected.lock.input();
  assert.equal(corrected.status(), 'open');
});

test('a clock set back by less than the time away cannot hide it while the app runs', () => {
  const { lock, pass, changeClock, status } = signedIn();
  lock.setInFront(false);
  pass(IDLE_LIMIT_MS);
  changeClock(-IDLE_LIMIT_MS + 1_000);
  lock.setInFront(true);
  assert.equal(status(), 'locked');
  assert.equal(idleMs({ wall: 0, up: 0 }, { wall: 1_000, up: IDLE_LIMIT_MS }), IDLE_LIMIT_MS);
});

test('restoring twice changes nothing: another try at the launch cannot open a lock', () => {
  const { lock, status, wall } = phone();
  lock.restore(null);
  lock.restore(String(wall()));
  assert.equal(status(), 'locked');
});

test('the last input is kept at most every few seconds, and exactly when the app is left', () => {
  const { lock, pass, saves } = signedIn();
  assert.deepEqual(saves, [START]);
  pass(SAVE_EVERY_MS - 1);
  lock.input();
  assert.equal(saves.length, 1);
  lock.setInFront(false);
  assert.deepEqual(saves, [START, START + SAVE_EVERY_MS - 1]);
});

test('locking forgets the time, so closing a locked app does not open it', () => {
  const { lock, pass, saves } = signedIn();
  pass(IDLE_LIMIT_MS);
  assert.equal(saves.at(-1), null);
  lock.setInFront(false);
  assert.equal(saves.at(-1), null);
});

test('a session the server ended locks at once, and several refusals are one lock', () => {
  const { lock } = signedIn();
  let changes = 0;
  lock.subscribe(() => (changes += 1));
  lock.endSession();
  lock.endSession();
  lock.endSession();
  assert.equal(changes, 1);
  assert.deepEqual(lock.getState(), { status: 'locked', inFront: true, sessionEnded: true });
});

test('a session that ends behind the lock is remembered, and a new one clears it', () => {
  const { lock, pass } = signedIn();
  pass(IDLE_LIMIT_MS);
  assert.deepEqual(lock.getState(), { status: 'locked', inFront: true, sessionEnded: false });
  lock.endSession();
  assert.deepEqual(lock.getState(), { status: 'locked', inFront: true, sessionEnded: true });
  lock.open();
  assert.deepEqual(lock.getState(), { status: 'open', inFront: true });
});

test('signed out, nothing locks: not time, not a refusal', () => {
  const { lock, pass, status, timers } = signedIn();
  lock.turnOff();
  assert.equal(timers(), 0);
  pass(IDLE_LIMIT_MS * 2);
  lock.input();
  lock.endSession();
  lock.setInFront(false);
  lock.setInFront(true);
  assert.equal(status(), 'off');
});

test('an identity check in front is not interrupted, up to its cap', () => {
  const { lock, pass, status } = signedIn();
  lock.hold();
  pass(HOLD_CAP_MS + IDLE_LIMIT_MS - 1);
  assert.equal(status(), 'open');
  pass(1);
  assert.equal(status(), 'locked');
});

test('after the check the full limit starts again', () => {
  const { lock, pass, status } = signedIn();
  const release = lock.hold();
  pass(8 * MINUTE);
  release();
  pass(IDLE_LIMIT_MS - 1);
  assert.equal(status(), 'open');
  pass(1);
  assert.equal(status(), 'locked');
});

test('a check does not excuse time in another app', () => {
  const { lock, pass, sleep, status } = signedIn();
  lock.hold();
  pass(4 * MINUTE);
  lock.setInFront(false);
  sleep(4 * MINUTE);
  lock.setInFront(true);
  assert.equal(status(), 'open');
  lock.setInFront(false);
  sleep(IDLE_LIMIT_MS);
  lock.setInFront(true);
  assert.equal(status(), 'locked');
});

test('random use: open exactly while the last input is under 5 minutes old', () => {
  // A small linear congruential generator, so a failure can be repeated
  let seed = 42;
  const random = (max: number) => {
    seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
    return seed % max;
  };
  for (let run = 0; run < 200; run += 1) {
    const device = signedIn();
    let last = device.wall();
    let locked = false;
    for (let step = 0; step < 40; step += 1) {
      const action = random(4);
      const ms = random(7 * MINUTE);
      if (action === 0) device.pass(ms);
      else if (action === 1) {
        device.lock.setInFront(false);
        device.sleep(ms);
        device.lock.setInFront(true);
      } else if (action === 2) {
        device.sleep(ms);
        device.lock.input();
      } else device.lock.input();
      if (device.wall() - last >= IDLE_LIMIT_MS) locked = true;
      else if (action >= 2 && !locked) last = device.wall();
      assert.equal(device.status(), locked ? 'locked' : 'open', `run ${run}, step ${step}`);
      if (!locked) continue;
      device.lock.open();
      last = device.wall();
      locked = false;
    }
  }
});
