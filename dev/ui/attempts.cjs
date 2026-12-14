/** What the send, withdrawal and transfer scenarios share to play a request whose answer was lost. */

/**
 * Loses the answer to the first `lost` tries, then gives `then`. Fails unless every try carries the same request, the
 * PIN aside, whatever happened to the app in between.
 */
const sameRequest = (then, lost = 1) => {
  const seen = new Set();
  return ({ body, count }) => {
    const { pin: _pin, ...request } = body;
    seen.add(JSON.stringify(request));
    if (!request.idempotencyKey || seen.size !== 1) throw new Error(`a try changed the request: ${[...seen].join(' | ')}`);
    console.log(`try ${count}: key ${request.idempotencyKey}`);
    return count <= lost ? 'offline' : then;
  };
};

/** Closes and opens the app on the same screen: only what the phone stored is left. */
const restart = async (page) => { await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(3500); };

/** From here on the phone cannot store an unanswered request. */
const fullPhone = (page) => page.evaluate(() => {
  const setItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function store(key, value) {
    if (/^tcx_(open|sell_attempt)/.test(key)) throw new Error('QuotaExceededError');
    setItem.call(this, key, value);
  };
});

/** Opens the app again on a phone that cannot read its record of unanswered requests. */
const unreadablePhone = async (page) => {
  await page.addInitScript(() => {
    const getItem = Storage.prototype.getItem;
    Storage.prototype.getItem = function read(key) {
      if (/^tcx_open/.test(key)) throw new Error('keychain');
      return getItem.call(this, key);
    };
  });
  await restart(page);
};

/** Stops the run when a request leaves that should not. */
const never = () => { throw new Error('a request left'); };

module.exports = { sameRequest, restart, fullPhone, unreadablePhone, never };
