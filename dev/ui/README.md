# Screenshots and checks for the UI build

One Expo web server (port 8099, started by the Lead) and one browser are shared by every agent. Both commands wait their turn.

```
dev/ui/check.sh app/crypto/buy.tsx components/crypto/buy      # types (whole app) and eslint, your files only
node dev/ui/shot.cjs dev/ui/scenarios/buy.cjs                 # every shot of the area
node dev/ui/shot.cjs dev/ui/scenarios/buy.cjs review          # only the shots whose name contains "review"
```

A scenario file:

```js
const { me, overview } = require('../fixtures.cjs');
const quote = { data: { /* copy the real shape from the backend's DTO or entity */ } };

module.exports = {
  // Answers for every shot. Keys are "METHOD /path" without the /api prefix; a trailing * matches the rest.
  api: { 'GET /crypto/assets': { data: [] }, 'POST /crypto/quote': quote },
  shots: [
    { name: 'buy-dark', route: '/crypto/buy?symbol=BTC' },
    { name: 'buy-light', route: '/crypto/buy?symbol=BTC', dark: false },
    { name: 'buy-dark-375', route: '/crypto/buy?symbol=BTC', width: 375 },
    { name: 'buy-loading', route: '/crypto/buy', api: { 'POST /crypto/quote': 'loading' } },
    { name: 'buy-offline', route: '/crypto/buy', api: { 'POST /crypto/quote': 'offline' } },
    { name: 'buy-refused', route: '/crypto/buy', api: { 'POST /crypto/quote': { $status: 400, body: { message: 'Minimum is 5,000' } } } },
    { name: 'buy-review', route: '/crypto/buy', act: async (page) => { await page.getByLabel('Amount').fill('5000'); await page.getByRole('button', { name: 'Continue' }).click(); } },
  ],
};
```

Other fields: `height` (default 852; use more to see a long screen), `wait` (ms), `signedIn: false` for the sign-in screens, `storage` (localStorage entries, or a function that returns them, for times counted from the shot's start), `reducedMotion`, `clock: true` (then `page.clock.fastForward(ms)` in `act` moves the app's clock and timers). `act` also gets the count of calls per endpoint. An answer can be a function of `{ url, method, body, count }`.

The user, balances, settings and six coins are mocked already (`fixtures.cjs`). A request with no mock prints a line and gets an empty list. The tool prints the address it ended on: check that you weren't redirected.

`cards.cjs` and `referral.cjs` picture screens that are switched off today, so they need a preview route that the app must never ship. Copy it in, take the pictures, then delete the copy:

```
cp dev/ui/routes/cards/zz-preview.tsx app/cards/        # cards.cjs
cp dev/ui/routes/referral/zz-dev.tsx app/referral/      # referral.cjs
cp dev/ui/routes/push/push.web.ts services/              # push.cjs: plays a phone's permission and pushes in the browser
cp dev/ui/routes/lock/biometric.web.ts utils/        # lock.cjs, with push.web.ts: plays Face ID
```

## Click-through preview

The web build in a phone frame with made-up data, for people who review the app. It is a snapshot: export again to see new code.

```
npx expo export --platform web --output-dir .expo/preview
node dev/ui/preview.cjs        # http://localhost:8100/__preview
```
