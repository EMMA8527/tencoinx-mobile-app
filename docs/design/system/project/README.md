TENCOINX is a mobile wallet for fiat and crypto: hold naira and coins, send money, buy, sell and convert. The interface is a **night vault**: a true-black canvas with graphite cards, and gold as the one accent. Gold means value and action. Green and red only ever mean the market moved. Everything else is white and greys.

These pages mirror the app's code exactly: colours from `constants/colors.ts`, type from `constants/typography.ts`, and spacing and sizes from `constants/layout.ts`, under the same names. The written guide is `docs/design/DESIGN.md` (decisions D-012 and D-013). D-013 made content smaller and denser, made the full name the only name, and added the Markets, Watchlist, Refer & Earn and Create account screens. The referral screens were then reworked from the CEO's references of 2026-12-12 and the official programme policy (`docs-referral-programme.md`, D-027). Every card in this system shows its content in dark and in light, in its own `data-theme` containers. The reference screenshot it was built from is under Assets → Reference.

## Principles

- **One hero per screen.** Only one card gets the `primaryBorder` gold edge: the HeroCard on Home, and the amount on every money flow. If a screen has two gold-bordered things, one of them is wrong.
- **Gold is rationed.** `primary` fills the Pay button, primary buttons and badges. `tint` marks actions (icon rings, the active tab, focus). `primaryLight` is gold text on money and links. Gold never washes a large surface.
- **Quiet structure.** Separate cards by `surface` on `background` and a 1px `border`, never by shadows. The only shadows are `shadow-hero` (light mode) and `shadow-pay`.
- **Numbers are the product.** Every money figure, quantity and percentage uses tabular numerals: `display`, `figure` and `captionStrong` carry them.

## Colour

- **Canvas and surfaces.** Put `background` behind everything, `surface` on cards and tiles, and `surfaceLight` on things raised inside a card (pills, icon wells, header buttons, the promo card).
- **Text.** `text` for titles and figures. `textSecondary` for subtitles, tickers and helper copy. `textMuted` for hints on `background` or `surface` only; it drops to 4.4:1 on `surfaceLight`.
- **Gold has three jobs, one token each:**
  - `primary` is a fill, with `onPrimary` on it;
  - `tint` is a mark (icon or stroke);
  - `primaryLight` is text.

  In light mode `primary` is 2.0:1 on white, which is why marks and text use the darker `tint` and `primaryLight` there.
- **Market colour.** Use `success` and `danger` (with `successSoft` and `dangerSoft` behind pills and chips) only for movement and outcomes, and always with ▲ or ▼ or a status word. `warning` on `primarySoft` means pending or under review.
- **Never put white on gold or on green.** Labels on `primary` use `onPrimary`. The LIVE badge on `success` uses `background` as its text colour.
- **Coin brand colours** (BTC orange, ETH blue) come only from the coin's own logo image, never from UI tokens.

Every text pair named in a token's usage note passes WCAG 2.1 AA in both themes. Control edges (`borderStrong`, `tint`) pass 3:1.

## Type

The app uses the platform's own face (SF Pro on iOS, Roboto on Android). The personality comes from weight contrast and one big tabular figure, not from a typeface.

- `display` (26/32, 700) appears once per screen, for the hero money figure. It never wraps; scale it down instead.
- `title` (18/24) for screen titles, `section` (16/22, 600) for content sections ("Market", "My wallet"), `headline` (14/18) for card titles.
- `figure` (15/20) for prices and balances. `body` and `bodyStrong` (13/18) for copy and labels. `caption` and `captionStrong` (11/14) for tickers, table headers, timestamps and changes.
- D-013 brought the scale down one step. **13 is the floor for primary content; 11 is for secondary metadata only.** Tinted fills (selected chips, pills, NEW) sit on `surface`, because on `background` in light mode they fall under 4.5:1 at 11pt.
- `tab` for tab labels. Tab labels and the LIVE badge are the only uppercase text.
- Dynamic Type is capped at 1.3× (1.15× for `display` and `tab`) so layouts hold.

## Space, shape and layout

- A 4pt grid: `space-xs` to `space-xxxl`. Screens have `space-lg` (16) side padding.
- Gaps: `gap-row` (8) between cards in a row, `gap-stack` (10) between stacked blocks, and `gap-section` (20) above a section header. Cards pad `pad-card` (12), the hero `pad-hero` (16).
- Radii follow hierarchy, so they are not all the same:
  - `radius-hero` (16) for the hero;
  - `radius-card` (12) for cards;
  - `radius-tile` (12) for tiles, inputs and buttons;
  - `radius-control` (10) for header buttons and segmented controls;
  - `radius-sheet` (24) for the tops of sheets;
  - `radius-full` for pills and the Pay button.
- Every tappable thing is at least `touch-target` (44). Anything drawn smaller than 44 (header buttons at `size-header-button` 36, chips and segments at `size-chip` 32, the watch star, copy icons) extends its hit area to 44.
- Content is left-aligned. Only tile labels, tab labels and the amount entry are centred.

## States

Design every state on every screen:

- **Loading:** a Skeleton in the exact layout.
- **Empty:** an EmptyState with one action.
- **Error:** an ErrorBanner over cached data, with Retry.
- **Offline:** a banner, with money actions disabled and the reason given.
- **Partial:** a note on the failed section only.
- **Hidden balances:** every figure shows as `••••`, and the setting is remembered.
- **Pending and review:** a StatusChip plus one sentence on what happens next.

## Motion

- **One orchestrated moment:** on Home, the hero sparkline draws in (600 ms), then its end dot pulses once.
- **Everything else answers a touch:**
  - press: scale 0.97 with a light haptic;
  - sheets: slide up in 250 ms;
  - tabs: cross-fade in 150 ms;
  - success: a check draws in;
  - wrong PIN: the dots shake.
- Live prices tint the changed figure for 400 ms and never move the layout.
- With reduce motion on, drop the draw, pulse, shimmer and scale, and keep the haptics.

## Iconography

- Use `lucide-react-native` only: stroke 1.75, 20pt in tiles and rows, and 24pt in the tab bar and header.
- Action icons are `tint`. Navigation and utility icons are `text` or `textSecondary`.
- Coins use their real logo images (24 in cards and tables, 32 in rows). The lettered discs in these previews only stand in for them.
- Illustration appears only in the PromoCard and empty states: gold on dark.
- No emoji in the UI.

## Writing

- Plain verbs, sentence case and specific words. A button says exactly what happens ("Send ₦5,000", "Confirm sale"), and the result echoes it ("Sent").
- Money always carries its currency symbol or code. Fiat shows 2 decimals; crypto shows the coin's precision, with trailing zeros trimmed in lists and kept on receipts.
- Errors name the cause and the fix ("Daily limit reached. You can send ₦4,500 more today."). They never apologise and are never vague.
- **One "Full name" field, never first name and last name.** The Home greeting shows the full name with `@username` under it. Backend derives first and last names for providers.
- No all-caps labels: only the tab bar, LIVE and NEW are uppercase.
- The brand is written **TenCoinX** in copy, as in the security notice: "TenCoinX will never ask for your password or private keys."

## Accessibility floor

- Every touchable has a role and a label that says what it does ("Hide balances", "Notifications, 3 unread").
- Money reads naturally, and changes say "up" or "down".
- Focus order runs top to bottom. Colour never carries meaning alone.
- Check both themes, the largest Dynamic Type size, and VoiceOver and TalkBack on every new screen.

## Rebuilding this folder

- `tools/gen.py <project>` writes every preview and README (it is the source: do not hand-edit generated files). `tools/gen_tokens_css.py <project>` writes `tokens.css` from `tokens.json`.
- `tools/render.py <project> --out DIR [--only Name ...] [--scale 2]` renders previews to PNG with headless Chrome. `--write-heights` measures each card and writes `tools/heights.json`, which `gen.py` uses for the `@dsCard height`; run `gen.py` again after it.
- `tools/cover.src.html` is the one-theme Cover artwork that `gen.py` turns into the two-theme Cover.
- Screens are in the "Screens" group: Home, Markets, Gainers and losers, New listings, Watchlist, Create account, the four referral screens (all designed only, no backend: Refer & earn, Referral rules, Referral wallet and My referrals; the programme's rate, limit, amounts and minimum withdrawal always come from the server, and the open points are in DESIGN.md 12.6), and the three card screens: Cards, Request a card and Delivery address (designed only: no card issuer and no backend yet). Rendered PNGs are in `docs/design/screens/ds-v2/`, for the card screens in `docs/design/screens/cards/`, and for the referral screens in `docs/design/screens/referral/`. New referral components: CommissionProgress (the five-pip bar and the friend row) and CommissionTrack (the five-commission example).
