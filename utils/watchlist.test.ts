import assert from 'node:assert/strict';
import test from 'node:test';
import {
  RECENT_VIEWS_LIMIT,
  addWatched,
  insertWatched,
  moveWatched,
  parseMarketPrefs,
  recordView,
  removeWatched,
  serialiseMarketPrefs,
  type RecentView,
} from './watchlist.ts';

// Run: node --experimental-strip-types --test utils/watchlist.test.ts

test('addWatched appends once, upper-cases and ignores blanks', () => {
  let list: readonly string[] = [];
  list = addWatched(list, 'btc');
  list = addWatched(list, ' eth ');
  const same = addWatched(list, 'BTC');
  assert.deepEqual(list, ['BTC', 'ETH']);
  assert.equal(same, list, 'a repeat returns the same array');
  assert.equal(addWatched(list, '  '), list);
});

test('removeWatched removes one coin and leaves the order', () => {
  const list = ['BTC', 'ETH', 'SOL'];
  assert.deepEqual(removeWatched(list, 'eth'), ['BTC', 'SOL']);
  assert.equal(removeWatched(list, 'XRP'), list);
});

test('insertWatched restores a removed coin at its old place', () => {
  const list = ['A', 'C'];
  assert.deepEqual(insertWatched(list, 'b', 1), ['A', 'B', 'C']);
  assert.deepEqual(insertWatched(list, 'z', 99), ['A', 'C', 'Z']);
  assert.deepEqual(insertWatched(list, 'z', -3), ['Z', 'A', 'C']);
  assert.equal(insertWatched(list, 'a', 1), list);
});

test('moveWatched reorders and ignores impossible moves', () => {
  const list = ['A', 'B', 'C', 'D'];
  assert.deepEqual(moveWatched(list, 0, 2), ['B', 'C', 'A', 'D']);
  assert.deepEqual(moveWatched(list, 3, 0), ['D', 'A', 'B', 'C']);
  assert.equal(moveWatched(list, 1, 1), list);
  assert.equal(moveWatched(list, -1, 2), list);
  assert.equal(moveWatched(list, 1, 4), list);
});

test('recordView puts the newest first, drops repeats and caps at 20', () => {
  let recent: readonly RecentView[] = [];
  for (let i = 0; i < 25; i += 1) recent = recordView(recent, `C${i}`, 1000 + i);
  assert.equal(recent.length, RECENT_VIEWS_LIMIT);
  assert.equal(recent[0].symbol, 'C24');
  assert.equal(recent[RECENT_VIEWS_LIMIT - 1].symbol, 'C5');

  const again = recordView(recent, 'c10', 9000);
  assert.equal(again[0].symbol, 'C10');
  assert.equal(again[0].viewedAt, 9000);
  assert.equal(again.filter((view) => view.symbol === 'C10').length, 1);
  assert.equal(again.length, RECENT_VIEWS_LIMIT);
});

test('parseMarketPrefs round-trips and survives bad data', () => {
  const prefs = { watched: ['BTC', 'ETH'], recent: [{ symbol: 'SOL', viewedAt: 5 }] };
  assert.deepEqual(parseMarketPrefs(serialiseMarketPrefs(prefs)), prefs);

  assert.deepEqual(parseMarketPrefs(null), { watched: [], recent: [] });
  assert.deepEqual(parseMarketPrefs('{not json'), { watched: [], recent: [] });
  assert.deepEqual(parseMarketPrefs('[1,2]'), { watched: [], recent: [] });

  const messy = parseMarketPrefs(
    JSON.stringify({
      watched: ['btc', 7, 'BTC', null, 'eth'],
      recent: [
        { symbol: 'a', viewedAt: 1 },
        { symbol: 'B', viewedAt: 3 },
        { symbol: 'b', viewedAt: 2 },
        { symbol: 4, viewedAt: 9 },
        { viewedAt: 1 },
      ],
    }),
  );
  assert.deepEqual(messy.watched, ['BTC', 'ETH']);
  assert.deepEqual(messy.recent, [
    { symbol: 'B', viewedAt: 3 },
    { symbol: 'A', viewedAt: 1 },
  ]);
});
