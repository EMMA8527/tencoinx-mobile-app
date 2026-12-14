# TENCOINX mobile design guide

This guide is the source of truth for the app's UI (D-012, amended by D-013). Every screen is rebuilt to it. D-013 (the CEO's feedback) brought the type and component sizes down one step, made the full name the only name, and added the Markets, Watchlist, Refer & Earn and Create account screens (section 12). The three card screens (Cards, Request a card, Delivery address) were then designed from the CEO's references of 2026-12-13; they are designed only (section 12.8 to 12.10). The four referral screens (Refer & earn, Referral rules, Referral wallet, My referrals) were designed from the CEO's references of 2026-12-12 and the official programme policy (`docs-referral-programme.md`, D-027); they are designed only (section 12.6). The reference is the CTO's home screen, `reference-home-dark.jpg` in this folder. All measurements below are in points, read from that screenshot (853 px wide, about 2.17 px per pt on a 393 pt phone).

Where the guide and the reference disagree, the reference wins on look. AGENTS.md §5 still wins on accessibility. Each place where it does is marked **AA override** below.

---

## 1. Character

**Night vault.** A true-black canvas and graphite cards, with gold as the one accent. Gold means value and action. Green and red only ever mean the market moved. Everything else is white and greys.

- **One hero per screen.** On home it's the balance card, the only card with a gold border, a glow and a chart. Every other screen picks its one figure (an amount being sent, a coin price, a receipt total) and gives it the same treatment. Nothing else on the screen competes with it.
- **Gold is rationed.** It goes on actions (icon rings, the Pay button, links) and on money figures. It never fills a large surface, apart from the Pay button and primary buttons.
- **Quiet structure.** Cards are separated by fill and a hairline border, never by shadows. There are no gradients except the chart fill, the Pay button and the promo art.
- **Numbers are the product.** Money and percentages use tabular figures, so columns of figures don't jitter as they update.

---

## 2. Colour tokens

An HTML version of this guide, with live component previews in both themes, is the TENCOINX design system artifact: https://claude.ai/artifact/NkHnRjBYZfwVTr8iQwV59M (its source is `docs/design/system/`).

Tokens live in `constants/colors.ts` and are read with `useTheme()`. Never hardcode a hex in a screen or component; there are 335 today, and the rollout removes them.

### 2.1 Dark (the reference)

| Token | Value | Use | Was |
|---|---|---|---|
| `background` | `#000000` | Screen canvas, tab bar | `#0B0F1A` |
| `surface` | `#0B0C0E` | Cards, tiles, list groups | `#131829` |
| `surfaceLight` | `#141518` | Raised items in a card: pills, icon wells, header buttons, the promo card | `#1A2038` |
| `border` | `#232428` | Card and tile hairlines (decorative) | `#2A3050` |
| `borderStrong` **new** | `#616268` | Input borders, and outlines that must read as controls (3:1) | — |
| `primary` | `#F5A623` | Gold: buttons, Pay, icon rings, active tab, chart | same |
| `primaryLight` | `#FFC247` | Gold text: money highlights, "View All", links | `#FFB84D` |
| `primaryBorder` **new** | `rgba(245,166,35,0.38)` | The hero card's gold border | — |
| `primarySoft` **new** | `rgba(245,166,35,0.12)` | Gold icon wells, the selected-chip fill | — |
| `onPrimary` **new** | `#140D00` | Text and icons on gold fills | — |
| `text` | `#FFFFFF` | Titles, figures, body | same |
| `textSecondary` | `#A3A4A8` | Subtitles, tickers, secondary figures | `#8892B0` |
| `textMuted` | `#7C7D82` | Hints, timestamps, inactive tab | `#5A6380` |
| `success` | `#16C784` | Up moves, success states, the LIVE badge | `#00D084` |
| `successSoft` **new** | `rgba(22,199,132,0.14)` | Behind the up-change pill | — |
| `danger` | `#F6465D` | Down moves, errors, destructive actions | `#FF3B30` |
| `dangerSoft` **new** | `rgba(246,70,93,0.14)` | Behind the down-change pill and error banners | — |
| `warning` | `#FFB100` | The pending or under-review status | `#F1C40F` |
| `info` | `#4A90D9` | Neutral notices (rare) | same |
| `overlay` | `rgba(0,0,0,0.72)` | Behind sheets and modals | same |
| `inputBg` | `#0B0C0E` | Input fill (same as surface) | `#1A2038` |
| `tint`, `tabIconSelected` | `#F5A623` | Active tab | same |
| `tabIconDefault` | `#8E8F94` | Inactive tab | `#5A6380` |
| `headerBg` | `#000000` | Header | `#0B0F1A` |

Measured in the reference: canvas `#000000`, cards `#07080A`–`#0A0B0D`, hairlines `#232323`–`#2C2C2C`, gold `#DE9721`–`#F89808` for fills and `#E8B536`–`#FFCC07` for text, green `#0DCB6F`–`#18DE75`, red `#BC353B`–`#EF040B`, secondary text `#A2A3A5`–`#C0BFBB`, inactive tab `#959698`. The tokens normalise these JPEG readings.

### 2.2 Light (derived; same roles)

The reference only shows dark. Light mode keeps the same hierarchy: the canvas is a cool neutral, not cream, so the gold stays the only warm thing.

| Token | Value |
|---|---|
| `background` | `#F4F4F5` |
| `surface` | `#FFFFFF` |
| `surfaceLight` | `#F0F0F2` |
| `border` | `#E4E4E7` |
| `borderStrong` | `#8A8B91` |
| `primary` | `#F5A623` (fills only) |
| `primaryLight` | `#9A6400` (gold *text* on light; AA 5.0) |
| `primaryBorder` | `rgba(176,116,0,0.45)` |
| `primarySoft` | `rgba(245,166,35,0.14)` |
| `onPrimary` | `#140D00` |
| `text` | `#0B0B0C` |
| `textSecondary` | `#55565B` |
| `textMuted` | `#6E6F75` |
| `success` | `#077A42` |
| `successSoft` | `rgba(7,122,66,0.10)` |
| `danger` | `#D1242F` |
| `dangerSoft` | `rgba(209,36,47,0.08)` (at 0.10, `danger` text on it fails AA at 4.47:1) |
| `warning` | `#9A6400` |
| `overlay` | `rgba(0,0,0,0.40)` |
| `inputBg` | `#FFFFFF` |
| `tint`, `tabIconSelected` | `#9A6400` (the AA gold for marks; `primary` is 2.0:1 on white) |
| `tabIconDefault` | `#6E6F75` |
| `headerBg` | `#F4F4F5` |

In light mode the hero card swaps its glow for a soft shadow: `0 8 24 rgba(0,0,0,0.06)`. It's the only shadow in the app.

### 2.3 Contrast (checked, WCAG 2.1)

The table below is the original check at the old sizes. D-013 brought 11 pt text into use, so section 3.1 rechecks every text-on-surface pair at the new sizes, in both themes, including the tinted fills.

| Pair | Ratio |
|---|---|
| Dark: `text` on `surface` | 19.6 |
| Dark: `textSecondary` | 7.9 |
| Dark: `textMuted` | 4.8 |
| Dark: `primaryLight` text | 12.2 |
| Dark: `success` | 8.9 |
| Dark: `danger` | 5.6 |
| Light: `text` | 19.7 |
| Light: `textSecondary` | 7.3 |
| Light: `textMuted` | 5.0 |
| Light: `primaryLight` | 5.0 |
| Light: `success` | 5.4 |
| Light: `danger` | 5.2 |
| `onPrimary` on gold | 9.5 |
| `borderStrong` (input outlines) | ≥ 3:1 |

**AA overrides:**
- **Labels on gold.** The reference's Pay button has a white label on gold, at 2.0:1. Use `onPrimary` for the Pay icon and label, and for every label on gold.
- **Text on a `success` fill** (the LIVE badge) uses `background`: 9.5:1 in dark mode and 4.9:1 in light. White would be 2.2:1.
- **Gold has three tokens, one per job.**
  - Fills use `primary`.
  - Marks (icon rings, icons, focus, the active tab) use `tint`.
  - Gold text uses `primaryLight`.

  In light mode `primary` is too pale for marks and text.
- **`textMuted` stays off `surfaceLight`** (4.4:1); use `textSecondary` there.

### 2.4 Colour rules

- Green and red mean market movement or success and error. Never use them as decoration.
- Always pair them with ▲ / ▼ or a word, because colour must never be the only signal.
- Coin colours (BTC orange, ETH blue, USDT green) come only from the coin's own logo image. Never use them as UI colour.
- The gold border belongs to the hero card alone. A second gold-bordered card on a screen is a bug.

---

## 3. Typography

Use the system face: SF Pro on iOS and Roboto on Android, which the reference uses. No new fonts (AGENTS.md §5). Personality comes from weight contrast and the big tabular money figure, not from a typeface.

The scale came down one step in D-013. The old values are in brackets.

| Role | Size / line height | Weight | Notes |
|---|---|---|---|
| `display` (hero money) | 26 / 32 (30 / 36) | 700 | Tabular, `letterSpacing: -0.4`. Never wraps; scale it down to fit. |
| `title` (screen titles) | 18 / 24 (20 / 26) | 700 | |
| `section` ("Market", "My wallet") | 16 / 22 (17 / 22) | 600 (700) | |
| `headline` (card titles, the greeting name) | 14 / 18 (15 / 20) | 600 | |
| `figure` (card prices, balances) | 15 / 20 (16 / 22) | 600 | Tabular |
| `body` | 13 / 18 (14 / 20) | 400 | |
| `bodyStrong` | 13 / 18 (14 / 20) | 600 | Labels, buttons, tile labels, coin names |
| `caption` | 11 / 14 (12 / 16) | 400 | **Secondary metadata only:** tickers, table headers, timestamps, helper text |
| `captionStrong` | 11 / 14 (12 / 16) | 600 | Change percentages (tabular), volumes, chips, the LIVE badge |
| `tab` | 10 / 12 | 600 | Tab labels, uppercase as in the reference (HOME, CARD, PAY, ASSETS, MARKET) |

- **13 pt is the floor for primary content** (D-013). 11 pt is for secondary metadata, never for a name, a price, a label someone must read to act, or body copy. One deliberate exception: the one-word labels on TransactionShortcuts use `captionStrong`, because "In process" and "Successful" do not fit a fifth of the row at 13.
- The LIVE and NEW badges are 10 pt bold (uppercase, 0.4 tracking) and live inside chips, so they sit under the 11 pt floor on purpose: they are the only uppercase labels besides the tab bar.
- Put `fontVariant: ['tabular-nums']` on every money figure, quantity and percentage.
- Allow Dynamic Type up to `maxFontSizeMultiplier` 1.3 on body and captions, and 1.15 on `display`, so layouts hold. At the largest sizes a table drops the 7-day column first.
- Copy is sentence case: "Total balance", "View all", "My portfolio" (D-013 changed these from the reference's title case). Uppercase is only for tab labels and the LIVE and NEW badges.

### 3.1 Contrast at the new sizes

At 11 pt every text pair needs 4.5:1. All were recomputed from `constants/colors.ts` (composited over the real surface for the tinted fills). Pairs that fail are marked and each has a usage rule.

| Pair | Dark | Light |
|---|---|---|
| `text` on `surface` | 19.6 | 19.7 |
| `textSecondary` on `background` / `surface` / `surfaceLight` | 8.4 / 7.9 / 7.3 | 6.7 / 7.3 / 6.4 |
| `textMuted` on `background` / `surface` | 5.1 / 4.8 | 4.6 / 5.0 |
| `textMuted` on `surfaceLight` | **4.45 fails** | **4.40 fails** |
| `primaryLight` on `surface` | 12.2 | 5.0 |
| `primaryLight` on `surfaceLight` | 11.4 | **4.40 fails** |
| `primaryLight` on `primarySoft` over `surface` (selected chip, NEW, Max) | 10.2 | 4.55 |
| `primaryLight` on `primarySoft` over `background` | 11.3 | **4.17 fails** |
| `success` on `successSoft` over `surface` | 7.3 | 4.72 |
| `success` on `successSoft` over `background` | 8.1 | **4.31 fails** |
| `danger` on `dangerSoft` over `surface` | 4.87 | 4.61 |
| `danger` on `dangerSoft` over `background` | 5.3 | **4.21 fails** |
| `warning` on `primarySoft` over `surface` | 9.0 | 4.55 |
| `tabIconDefault` on `background` (10 pt tab label) | 6.5 | 4.56 |
| `onPrimary` on `primary` | 9.5 | 9.5 |
| `background` on `success` (LIVE) | 9.5 | 4.9 |
| `onPrimary` on `tint` (the verified check, a mark: needs 3:1) | 9.5 | 4.0 |

Rules that follow:
- **`textSecondary` is the 11 pt colour.** It is 6.4:1 or better on every surface in both themes. Use `textMuted` for placeholders and the tab-bar-level hints on `background` or `surface` only, never on `surfaceLight`.
- **Tinted fills sit on `surface`, never straight on `background`.** A selected chip, segment, NEW badge or Max chip layers `primarySoft` over `surface`; change pills and status chips live inside cards and list groups. On `background` in light mode they fall to 4.2–4.3:1.
- **`primaryLight` text stays off `surfaceLight`** in light mode.
- No colour value changed in `constants/colors.ts`; every failing pair above is avoided by placement.

---

## 4. Space, shape, layout

D-013 tightened everything one step. Old values are in brackets.

- **Grid:** 4 pt.
- **Screen padding:** 16 horizontally.
- **Gaps:** 8 between sibling cards in a row (10); 10 between stacked cards (12); 20 above a section header (24).
- **Padding:** cards 12 (16), the hero card 16 (20). Table rows use 8 at the sides.
- **Heights:** action tiles 64 (70), ranked table rows 52, list rows 56 (64), inputs and buttons 48 (52), chips and segments 32, header icon buttons and the avatar 36 (40), tile icon ring 32 (40), the Pay disc 60 (64) raised 18 (20). Coin logos are 24 in cards and table rows (28) and 32 in list rows.
- **Radii.** They follow hierarchy, rather than using one value everywhere, and came down with the sizes:

| Element | Radius |
|---|---|
| Hero card | 16 (20) |
| Cards (market, holding, notice, promo, list groups, tables) | 12 (16) |
| Action tiles, shortcut tiles | 12 (14) |
| Header icon buttons, segmented control | 10 (12) |
| Inputs | 12 (14) |
| Primary button | 12 (14) |
| Pills, badges, chips, avatars | full |
| Pay button | full (circle) |

- **Borders:** 1 pt hairline `border` on every card and tile. The hero card uses `primaryBorder`.
- **Touch targets: at least 44×44, always.** Many things are now drawn smaller than 44 (header buttons 36, chips 32, segments 32, the watch star 18, copy icons 12 to 16). The hit area extends to 44 with `hitSlop`; neighbours are spaced so hit areas never overlap. A row of 52 or more is its own target. The Header's username line, for instance, is a 14 pt line with a 44 pt hit area.
- **Safe areas:** respect them top and bottom. The tab bar sits above the home indicator.

### Home layout (the reference)

```
[avatar] Welcome back,                       [theme] [bell•3]
         Emma Paul (✓)
         @emmapaul  [copy]
┌─ hero card (gold border) ───────────────────────────┐
│ Total balance (eye)               (My portfolio  >) │
│ USD equivalent                                      │
│ $20,955.09                  ╱╲╱‾gold sparkline ●    │
│ (▲ 5.23%) 24h                                       │
│─────────────────────────────────────────────────────│
│ ● Crypto $20,908.65 ▲5.35% │ ● Fiat ₦46,440.00 ≈ $46.44 ▲0.12% │
└─────────────────────────────────────────────────────┘
[ + Buy ] [ − Sell ] [ ➤ Send ] [ ⤓ Receive ] [ ⇄ Convert ]
┌ (shield) Security notice                          > ┐
Market (LIVE)                                 View all >
[ BTC card ] [ ETH card ] [ USDT card ]
My wallet                                     View all >
[ BTC ] [ ETH ] [ USDT ]                   ← holding cards
┌ Trade smarter. / promo art                        > ┐
Transactions                                  View all >
[ All ] [ Pending ] [ In process ] [ Successful ] [ Failed ]
HOME   CARD   ( PAY )   ASSETS   MARKET
```

Content is left-aligned throughout. Only the action tile labels, the shortcut tile labels and the tab labels are centred.

---

## 5. Components

Build these once in `components/ui/` and compose every screen from them.

### Header (home)
- 36 pt avatar with a `surfaceLight` fill, a `primaryBorder` ring and the first letter of the full name in gold.
- Three lines beside it (D-013):
  1. "Welcome back," in `caption`, `textSecondary`.
  2. The **full name** ("Emma Paul") in `headline`, directly followed by the verified mark: a 16 pt BadgeCheck, filled with `tint`, the check in `onPrimary`. Icon only, no "Verified" text.
  3. `@emmapaul` in `caption`, `textSecondary`, followed by a 12 pt copy icon. The whole line is one pressable (hit area 44) that copies "@emmapaul"; the icon turns into a tick for 2 s.
- Under review, the check is replaced by a `warning` "Under review" pill. Unverified, by a "Verify identity" pill with a chevron that opens KYC. With no username yet, line 3 is hidden.
- **Two** icon buttons on the right: theme toggle and notifications, each 36 pt with a `surfaceLight` fill and a `border` hairline, hit at 44. The hide-balances eye lives on the hero card.
- The notification badge is a gold circle with `onPrimary` digits; above 99 it shows "99+".

### Hero card
- `surface` fill, a `primaryBorder` hairline, radius 16 and padding 16.
- In dark mode, a faint inner glow: a radial `primarySoft` gradient anchored bottom-right, behind the chart.
- Row 1: "Total balance" (`headline`) with an eye toggle, and a "My portfolio" pill (`surfaceLight`, chart icon, chevron) on the right.
- Row 2: "USD equivalent" in `caption`, in `textSecondary`.
- The figure in `display` (26). Hidden balances show `••••••`, and the chart flattens.
- A change pill (`successSoft`/`dangerSoft` fill, ▲/▼ and the percentage), followed by "24h" in `caption`.
- **Sparkline:** a 2 pt gold line with a gold gradient fill fading to transparent, and an end dot (gold, with a glow). It runs across the right of the card, 150 × 64.
- A `border` divider, then the **crypto and fiat split**. Each half shows a coloured dot, a label (`bodyStrong`), an amount (`figure`, `primaryLight`) and a change in `captionStrong`. Fiat shows the naira balance (₦46,440.00) with "≈ $46.44" beside its change. A hairline sits between the halves.

### Action tiles
- Five equal tiles in one row: `surface` fill, `border` hairline, radius 12, 64 pt tall.
- Each tile has a 32 pt icon ring: a 1.5 pt `tint` stroke circle with an 18 pt `tint` lucide icon. The label (`bodyStrong`, white) sits under it.
- Icons: Plus (Buy), Minus (Sell), Send (Send), Download (Receive), ArrowLeftRight (Convert).
- **Pressed:** scale 0.97 with a light haptic.
- **Disabled** (feature off): 40% opacity. Tapping explains why in a toast; never hide the tile silently. **Convert has no backend flow yet (D-013)**, so it ships disabled until one exists.

### Notice card
- `surface`, radius 12, padding 12.
- A 36 pt `surfaceLight` circle holding a gold outline icon, then the title (`headline`) and body (`caption`, `textSecondary`), and a chevron.
- Use it for security notices, KYC prompts and feature restrictions.

### Section header
- The title in `section`. It may take a LIVE badge: a `success` fill with `background`-coloured text, 10 pt bold, used for real-time data only.
- On the right, "View all" in `primaryLight` `bodyStrong` with a chevron (drawn at text height, hit at 44).

### Coin cards (Market and top movers)
- `surface`, radius 12, padding 12. Three cards share the row equally with an 8 gap, as in the reference. There's no horizontal scroll on Home; "View all" opens the full list.
- **Market card:** a 24 pt coin logo, the name (`bodyStrong`) and ticker (`caption`); the price (`figure`); the change (`captionStrong` with ▲/▼); and a 1.5 pt sparkline in the change colour.
- **Mover card** (Markets, "Top gainers"): the same shell, with the change as the `figure` in `success` and no price.

### Holding card (My wallet)
- Its own component since D-013. The same shell as a coin card.
- The logo, ticker (`bodyStrong`) and name (`caption`) with a chevron; the quantity (`figure`, tabular, no ticker, so "2,500.00" fits); the fiat value (`caption`, `textSecondary`, "≈ $2,319.57") and the change.

### Promo card
- `surfaceLight`, radius 12.
- Copy on the left: a `headline` title on two lines and a `caption` body. Art on the right: a gold shield, bitmap or Lottie, no wider than 28% of the card. A chevron.
- At most one per screen.

### Tab bar
- `background` fill with a hairline top border.
- Five tabs: Home, Card, Pay (centre), Assets, Market. Lucide icons at 24 pt; the active tab is gold, inactive is `tabIconDefault`. Labels use `tab`.
- **Pay** is a 60 pt gold circle, raised 18 pt above the bar.
  - Its fill is a gold radial gradient from `primaryLight` to `primary`.
  - The QR icon and the "PAY" label sit inside the disc, as in the reference, both in `onPrimary`. The disc has a 4 pt ring in `background`, so it reads as cut out of the bar.
  - In dark mode, a soft gold glow sits underneath.

### Filter chip
- A pill 32 tall (hit 44), `surface` with a `border` hairline, an optional 16 pt icon and a `bodyStrong` label. A row scrolls sideways with the last chip peeking and a fade at the edge.
- **On:** a `primarySoft` wash layered over `surface`, `primaryBorder`, a `primaryLight` label and a `tint` icon. Never a solid gold fill: the one gold fill on a screen is its primary action.
- Single-choice rows are a `radiogroup`; multi-select chips are toggles with `aria-pressed`.

### Segmented control
- Two to four peer views: the period (24h, 7d, 30d, 1y) or two tabs (My watchlist, Recently viewed). A `surface` track with a `border` hairline, radius 10; segments 32 tall (hit 44).
- **Selected:** the same gold wash as an on chip. Never red for Losers: green and red mean a market move only.

### Market stat card
- Label (`caption`), figure (`figure`), then the change with a 24 pt sparkline. Three to a row: Market cap, 24h volume, BTC dominance. `surface`, radius 12, padding 12. No brand colours. They inform and do not navigate.

### Coin table and ranked coin row
- One `surface` card (radius 12) holding a 28 pt header row and 52 pt rows with hairline separators. Columns: rank, coin (24 logo, name in `bodyStrong`, ticker in `caption`), price, a 28 × 20 seven-day sparkline, a signed change pill, and **one configurable trailing column**: volume, "listed 2h ago" or the watch star.
- Prices under $0.001 use a subscript zero count ($0.0₄1234 is $0.00001234) so the column stays 70 wide. In a table, the sign (+ or −) is the non-colour direction cue instead of ▲/▼.
- States: loading skeleton in the same grid, an error banner over cached rows, and an empty state with a cause and a fix.

### Watch star and NEW badge
- **Watch star:** an 18 pt star in a 44 × 44 target. Off: an outline in `textSecondary`. On: filled `tint`. A toggle (`aria-pressed`); optimistic, with a rollback toast.
- **NEW badge:** gold-toned, never blue: a `primarySoft` wash over `surface`, `primaryBorder`, `primaryLight` text, 10 pt bold. It follows the ticker.

### Transaction shortcuts
- Five status filters into History: All, Pending, In process, Successful, Failed. Tiles 56 tall with an 18 pt **neutral** icon (`textSecondary`) and a `captionStrong` label. Colour appears only on the count badges: `warning` for Pending and In process, `danger` for Failed.

### Referral components (designed only, D-013; reworked to the programme policy, D-027)
The CEO's referral references (`references/ceo-2026-12-12/`) set the content and layout; the colours stay the night vault (no purple, no glow, no 3D art, no new tokens). The rate, the limit, every amount, the minimum withdrawal and every status come from the server.
- **Referral code card:** the code and the link as read-only copy fields with 44 pt copy buttons; **one** gold "Share invitation" button with a 48 × 48 QR button; four share targets (WhatsApp, Telegram, SMS, More) with neutral lucide icons and a `caption` label.
- **Stat strip:** four figures (friends invited, active referrals, total earned, pending) in one card with hairline dividers; neutral icons. A **three-cell facts variant** states the programme at a glance: commission rate, commissions per friend, friends you can invite.
- **Step flow** ("How it works"): a real sequence, so a numbered, vertical list, with the digit circles in the gold wash.
- **Commission progress** (new): a **bar** of five pips, one per commission, and a **row** (a masked handle, the joined date, a status chip and the bar). Pips on: `tint`; off: `borderStrong` at 45%; a completed friend's pips go `textMuted`, because nothing more can be earned. Statuses: Active (`success`), Completed (neutral, with a check), Not verified yet (`warning`, with a clock). A friend is never shown by full name.
- **Commission track** (new): the five-commission limit drawn once: five `tint` steps at 20%, then a locked "6th and after: No commission", for the Rules screen's example. It shows the rule, never the user's progress.
- **Value chip** (a recipe on the Rules screen): the filter chip's "on" recipe (`primarySoft` over `surface`, `primaryBorder`, `primaryLight`) at 28 tall, for a rule's figure ("20%", "5 times", "No limit").
- **Referral wallet card:** the one gold-bordered card on Refer & earn: a wallet well, "Referral wallet", the withdrawable amount in `title` and `primaryLight`, a chevron. The whole card is the pressable. It is **pinned at the bottom** of that pushed screen, as in the reference. On the wallet screen itself the balance card is the HeroCard shell.

### Card components (designed only)
The CEO's card references (`references/ceo-2026-12-13/`) show the content and layout; the colours stay the night vault (no purple, no glow, no new tokens). There is no card issuer and no backend yet.
- **PaymentCard:** the TENCOINX card face, a real 1.586 : 1 card (329 wide on the Cards screen). It is an object, so the face keeps the dark tokens in both themes: a graphite gradient from `border` through `surfaceLight` to `surface`, a `primaryBorder` edge (it is the screen's one gold border) and fine gold line work in `tint` and `primarySoft`: a dotted Africa and a fan of thin curves. Top left: the TENCOINX wordmark (the "X" in `tint`) and "Virtual card" or "Physical card"; top right: the network name as plain text. A gold chip, a contactless mark, the masked number with the last four digits, cardholder, valid thru and CVV masked. Cards print capitals, so the name and labels are set in capitals by CSS and stay normal case in the text. Variants: virtual, physical, frozen (grey, with a "Frozen" pill and a snowflake: a word and an icon, not colour alone) and details revealed. **Never draw or approximate the Visa, Mastercard, Verve or AfriGO logos:** the app uses the official artwork the issuer supplies. The full number and CVV need the PIN, hide again after a short time and on leaving the screen, and screenshots are blocked on that view.
- **ChoiceTile:** one option of a `radiogroup` (card network, card type). `surface`, `border`, `radius-card`, at least 56 tall. Selected follows the FilterChip's "on" recipe: a `primarySoft` wash over `surface`, `primaryBorder`, a `primaryLight` label and a `tint` check in the ring. Never a solid gold fill. A disabled tile drops to 40% and keeps its reason ("Not available for USD cards") at full strength under the label.
- **Also used by the card screens, small:** a neutral "Frozen" StatusChip variant (`surfaceLight`, `text`, a snowflake), a four-up ActionTile row, a StatStrip with three cells, a select field (an Input that opens a picker sheet), a read-only Input with a lock and its reason, and a `switch` row. The select, the read-only field and the switch are recipes in the previews; promote them to components when a second screen needs them.

### Not in the reference, derived from it
- **Primary button:** gold fill, `onPrimary` label (`bodyStrong`), 48 tall, radius 12, full width at the screen bottom.
  - Pressed: `primaryLight` fill.
  - Loading: an inline spinner replaces the label, and the width stays the same.
  - Disabled: 40% opacity.
- **Secondary button:** transparent fill, 1 pt `borderStrong` border, white label.
- **Text button:** `primaryLight` label only.
- **Inputs:** 48 tall, `inputBg`, a 1 pt `borderStrong` border and radius 12.
  - Focus: a 1.5 pt gold border.
  - Error: a `danger` border with a message below in `caption` `danger`. The input keeps what was typed.
  - Every input has a label above it; placeholders never stand in for labels.
- **Amount entry** (Send, Buy, Withdraw): the amount in `display` (26), centred, with the currency switcher pill above it. Show the balance and limits below in `caption`, and a Max chip. Validate on the server's rules, with the message shown inline.
- **List rows** (transactions, settings):
  - Height 56, sitting inside a `surface` group with radius 12 and hairline separators inset 56.
  - A 32 pt icon well (`surfaceLight` circle). Title in `bodyStrong` and subtitle in `caption`.
  - The amount sits on the right: `figure`, white for debits, `success` with "+" for credits. The status chip goes under it.
- **Status chips:**
  - Completed: `success` on `successSoft`.
  - Pending / Processing / Under review: `warning` on a 14% warning tint.
  - Failed / Cancelled: `danger` on `dangerSoft`.
  - The chip text is the status word, in `captionStrong`.
- **Bottom sheets:** `surface`, top radius 24, a 36×4 grabber in `border`, over `overlay`. Use them for pickers, confirmations and PIN entry.
- **PIN pad:** 4 dots (gold when filled) above a 3×4 grid of 64 pt circular keys (`surfaceLight`, digits in `title`), plus biometrics and delete. A wrong PIN shakes the dots and shows the attempts left. A lockout states the unlock time.
- **Toasts:** top, `surfaceLight`, radius 14, an icon in the status colour, one line. They auto-dismiss after 4 s and stay up while touched.

---

## 6. States

Design every state, on every screen.

- **Loading:** skeletons in the exact layout. Blocks are `surfaceLight` with a slow (1.2 s) shimmer, or a static tint when reduce motion is on. No full-screen spinners. Buttons use the inline spinner.
- **Empty:** one icon in a gold ring, a `headline` saying what's missing, and a primary action. For example: "No transactions yet" with a "Fund wallet" button.
- **Error:** what happened and how to fix it, with a Retry. Never apologise, never be vague. Keep the cached data on screen and put a `dangerSoft` banner above it.
- **Offline:** a slim banner under the header ("You're offline. Balances may be out of date."). Disable money actions with that reason.
- **Partial:** if one provider fails (for example market prices), show the rest and a quiet inline note on that section only.
- **Tables and lists (Markets, Watchlist):** loading is a skeleton in the same grid; an error is a banner above the cached rows; an empty list names the cause and offers the fix ("No coins match these filters" with "Clear filters"; "No coins on your watchlist yet" with "Add coins to watchlist"; "No new listings in the last 24 hours" with "Show 7 days"). A missing figure is an en dash, never a 0.
- **Hidden balances:** the eye toggle masks every money figure app-wide (`••••`) and is remembered between sessions.
- **Review / pending:** KYC under review, a withdrawal processing, a buy pending. Show the `warning` chip and a single sentence saying what happens next and when.

---

## 7. Motion

- **One orchestrated moment:** on home load, the hero sparkline draws left to right (600 ms, ease-out), then the end dot pulses once. Nothing else animates in by itself.
- **Responses:**
  - Press: scale 0.97 and a light haptic.
  - Sheets slide up in 250 ms.
  - Tab switches cross-fade in 150 ms.
  - A success screen shows a check stroke-draw with a success haptic.
  - A wrong PIN shakes the dots with an error haptic.
- Live price updates tint the changed figure for 400 ms. They never move the layout.
- With `AccessibilityInfo.isReduceMotionEnabled`, skip the draw, pulse, shimmer and scale, keep the haptics, and never block input.

---

## 8. Icons and imagery

- Use `lucide-react-native` only: stroke 1.75, at 20 pt in tiles and 24 pt in the tab bar and header.
- Action icons are gold. Navigation and utility icons are white or `textSecondary`.
- Coin logos are the real asset images (24 pt in cards and tables, 32 in list rows), never icon fonts.
- Promo art is the one place for illustration: gold-on-black, kept to the promo card and empty states.

---

## 9. Copy

- Plain verbs, sentence case and specific words. Buttons say exactly what happens ("Send ₦5,000", "Confirm sale"), and the success screen echoes the same verb ("Sent").
- Money always shows its currency symbol or code. Use the locale's grouping and fixed decimals: 2 for fiat, the coin's precision for crypto (trailing zeros trimmed in lists, kept on receipts).
- **Full name, one field (D-013).** Every form asks for a single "Full name", never first name and last name, and the app shows that same full name everywhere (the Home greeting, receipts, the Profile). The username appears as `@username` under it. Where a provider (KYC, a bank, a card issuer) needs a first and last name, the backend derives them from the full name; the app never splits it.
- No all-caps labels: sentence case everywhere ("View all", "Total balance", "My wallet"). The only uppercase text is the tab labels and the LIVE and NEW badges. Periods are lower case ("24h", "7d", "30d", "1y").
- Error copy names the cause and the fix, for example: "Daily limit reached. You can send ₦4,500 more today."

---

## 10. Accessibility floor (AGENTS.md §5)

- Every touchable has `accessibilityRole` and `accessibilityLabel`. Icon-only buttons have labels that say what they do ("Hide balances", "Notifications, 3 unread").
- Money figures read naturally ("20,955 dollars 9 cents, up 5.23 percent in 24 hours").
- Keep focus order top to bottom. No information is carried by colour alone.
- Touch targets are at least 44 pt. Text contrast meets the table in 2.3.
- Test both themes, Dynamic Type at the largest setting, and VoiceOver/TalkBack on every new screen.

---

## 11. Wiring the app to this guide

1. **Tokens first.** Update `constants/colors.ts` to section 2: change the values and add `borderStrong`, `primaryBorder`, `primarySoft`, `onPrimary`, `successSoft` and `dangerSoft` to `ThemeColors`. `constants/typography.ts` (section 3) and `constants/layout.ts` (section 4) already carry the D-013 scale and sizes, under the same exported names; layout gained `cardPadding`, `heroPadding`, `coinLogo`, `coinLogoRow`, `tableRowHeight`, `listRowHeight`, `chipHeight` and `sparklineWidth`. Screens built in phase 1 need no change to compile, but they should be re-checked against the new sizes.
2. **Primitives** in `components/ui/`, following section 5: `Screen`, `Card`, `HeroCard`, `ActionTile`, `NoticeCard`, `SectionHeader`, `CoinCard`, `HoldingCard`, `FilterChip`, `SegmentedControl`, `MarketStatCard`, `CoinTable` (with `RankedCoinRow`), `WatchStar`, `NewBadge`, `TransactionShortcuts`, `ListRow`, `StatusChip`, `Button`, `Input`, `AmountInput`, `Sheet`, `PinPad`, `Toast`, `Skeleton`, `EmptyState`, `ErrorBanner` and `Sparkline` (react-native-svg).
3. **Screens, in this order:**
   1. tab bar and Home;
   2. Assets and Markets;
   3. the money flows: Pay, Send, Deposit, Withdraw, Buy, Sell, Convert, Receive and the receipts;
   4. Auth and KYC;
   5. Profile, Settings and Notifications;
   6. Cards.
4. **For every screen:** remove its hardcoded hex values, use the primitives, design every state in section 6, and check it in both themes on a small (375 pt) and a large (430 pt) phone before calling it done.

---

## 12. Screens added by D-013

Each screen is a 393 pt phone composition in the design system's "Screens" group, shown in dark and light side by side. Every screen keeps the tab bar and has one clear primary action. The exceptions are Create account (the user is not signed in) and the pushed card steps, Request a card and Delivery address.

Three of them have no backend yet:
- **The card screens** (Cards, Request a card, Delivery address) are designed only: there is no card issuer and no backend. The fees, limits and delivery times in them are the reference's figures and must come from the server.
- **Refer & Earn is designed but has no backend yet (D-013).** Commission, a referral wallet and payouts move money. The official programme policy (D-027) is now the product spec for the rules, but the ledger, the settlement rules and the withdrawal flow still need design and the open points in 12.6 before it is built.
- **Convert has no backend flow yet.** Its Home tile is drawn and ships disabled.

### 12.1 Home (updated)
- **Primary action:** Buy (the first tile).
- Header with the full name, check, `@username` and copy; the hero with the crypto and fiat split; five action tiles; notice; Market; My wallet; promo; Transactions shortcuts; tab bar.
- **Data each screen needs:** profile (full name, username, KYC state); unread count; totals and the crypto and fiat split with 24h changes; a balance series; fiat balance and its USD equivalent; market prices; wallets; and optionally counts of pending, in-process and failed transactions.

### 12.2 Markets
- **Primary action:** open a coin. Chips (All coins, Gainers, Losers, New, Watchlist), three stat cards, Top gainers, and the all-coins table with watch stars and a sort-and-filter button. Designed states: loading skeletons and a failed refresh with the cached prices kept.
- **Data each screen needs:**
  - market cap, 24h volume and BTC dominance, each with a 24h change and a short series;
  - per coin: price, 24h change, 24h volume, market-cap rank, and a 7-day series (14 to 28 points);
  - the top gainers by 24h change;
  - the user's watchlist and an endpoint to add and remove;
  - search and server-side sort.

### 12.3 Gainers and Losers
- **Primary action:** open a coin. A period selector (24h, 7d, 30d, 1y) over a ranked table with volume. One layout; only the sort and sign change.
- **Data each screen needs:** per coin and per period, the percentage change (sortable on the server); 24h volume (or period volume); price, name, ticker, logo; a 7-day series; paging.

### 12.4 New listings
- **Primary action:** "View all new listings". A period selector, a table with the "Listed" column and the gold NEW badge, and an empty state with "Show 7 days".
- **Data each screen needs:** a **listing timestamp per coin** and a query for coins listed since a date (probably missing today); price, change since listing or over 24h, name, ticker, logo; a series that may be shorter than 7 days.

### 12.5 Watchlist
- **Primary action:** "Add coins to watchlist". Two tabs (My watchlist, Recently viewed), a "Clear recent views" action, and an empty watchlist state.
- **Data each screen needs:** **watchlist storage** (per-user coin ids with order, and add, remove and reorder; likely missing, and could start on the device and sync later); **recently viewed** (a capped list of coin ids with last-viewed time; can live on the device, cleared on logout); price, 24h change, name, ticker, logo and a 7-day series per coin.

### 12.6 Refer & earn (designed only)
Four screens, built from the CEO's references of 2026-12-12 (`referral-home.jpg`, `referral-rules.jpg`) and the official policy (`docs-referral-programme.md`, D-027), in the night vault. Images: `screens/referral/`. The policy decides every fact. Where the reference and the policy differ, the policy wins and the departure is written down.

**Refer & earn** (`screens/referral/ReferEarnScreen.png`)
- **Primary action:** "Share invitation". The one gold border is the referral wallet card, pinned at the bottom. A pushed screen: no tab bar.
- **Top to bottom:** the title "Refer & earn" with a back button and a support button; the headline "Invite friends, earn 20%" and "Earn 20% of your friends' trading fees on the first 5 eligible commissions from each friend."; the facts strip (commission rate 20%, commissions per friend 5, friends you can invite: no limit); segments "My referrals" and "Rules"; four figures (friends invited, active referrals, total earned, pending); the code and link with copy, Share invitation, QR, WhatsApp, Telegram, SMS and More; "Commission progress" with "View all" and up to three rows (a masked handle, joined date, "n of 5" with a bar, a status); the referral wallet card with the amount available to withdraw.
- **Departures:** no logo, gift art or purple; the four figures are one strip; the bar is five pips; friends are masked handles ("@ch***ma"), never full names; Completed is neutral, not green; the "Rules" segment pushes the Rules screen.
- **Phones:** dark, light, no referrals yet, loading.

**Referral rules** (`ReferralRulesScreen.png`; no primary action, a reading screen)
- The facts strip, How it works (StepFlow, four steps), Key referral rules (six rows, the first three with a gold value chip: 20%, 5 times, no limit), the five-commission example as a track with "6th and after: No commission", and the Important note; then the policy's line that taking part does not guarantee referral income.
- **Corrections from the policy:** "up to 5 times per friend" (the limit is per referred friend); commission is 20% of the trading fee, not of the trade; commissions are credited once they clear, not "automatically"; withdrawal is "with the methods TENCOINX supports", not "to your Fiat or Crypto wallet"; the reference's decorative green checks are dropped.
- **Phones:** dark, light.

**Referral wallet** (`ReferralWalletScreen.png`; policy section 7, no CEO reference)
- **Primary action:** "Withdraw". The one gold border is the balance card: "Available to withdraw" as the hero, then total earned and pending. History has segments Commissions (pending, available, reversed) and Withdrawals (successful, pending, failed, reversed, each failed or reversed one with its reason), and "Show more".
- **Withdraw unavailable** is never just a dimmed button: below the minimum ("The minimum withdrawal is ₦5,000.00. You need ₦3,800.00 more."), identity not verified (a notice that opens KYC and "Verify your identity to withdraw."), or nothing available; the reason sits under the button at full strength and is its description.
- **Phones:** dark, light (Withdrawals), below the minimum, not verified, nothing earned yet, loading.

**My referrals** (`ReferralListScreen.png`)
- Filters All, Active, Completed; the CommissionProgress rows; "Showing 7 of 12" and "Show more" (paged, 20 at a time). A friend who is not verified yet appears under All only.
- **Phones:** dark, light (Active), no referrals yet, a filter with no matches, loading.

**Error and offline** (all four): an ErrorBanner with Retry over the last known data; an unknown figure is an en dash, never 0; offline keeps the cached figures and copy and Share working, and disables Withdraw with "You're offline."

**Open points (the CTO decides; the design does not):**
1. Which currency the referral wallet is held in (naira, dollars or the coin). The designs show naira because the reference does.
2. The minimum withdrawal, and the withdrawal fees.
3. What makes a referral "active".
4. When pending becomes available (policy 6.4, 7.2: "settlement and validation").
5. "No limit on friends" is the CEO's statement; the policy is silent on it.
7. Which withdrawal methods exist (7.3).

- **Data these screens need (none exists today):**
  - per user: a referral code, link, commission rate and per-friend limit;
  - counts: friends invited, active referrals, total earned, pending;
  - per friend: a masked handle, joined date, commission counter (0 to 5) and status, paged and filterable;
  - the wallet: available, total earned, pending and currency;
  - the commission ledger (policy 9) and the withdrawal history with statuses and reasons, paged;
  - the minimum, the fees and the limits, the user's verification state, and the withdrawal flow with an idempotency key (money: needs a product spec and a ledger design);
  - attribution of the code at sign-up, and the fraud and self-referral rules (policy 4 and 10).

### 12.7 Create account
Built from the CEO's sign-up reference (`references/ceo-2026-12-11/signup.jpg`), with one Full name field in place of First, Middle and Last name (D-013).
- **Primary action:** "Continue", to the phone-code step.
- **Top to bottom:**
  - A round back button.
  - The app icon (56 pt) with the TENCOINX wordmark under it, the "X" in `tint`.
  - "Create your account" in `display`, then "Join TENCOINX and enjoy secure crypto and fiat services across Africa."
  - The fields, each with a leading icon:
    - Full name \*;
    - Phone number \*, with a country button (flag, +234, chevron);
    - Email address \*;
    - Invitation code (Optional);
    - Password \* and Confirm password \*, each with an eye button.
  - Two required agreements, "I agree to the TENCOINX Terms and Conditions" and "… Privacy Policy", with the document names as underlined links.
  - Continue with a trailing arrow.
  - "Already have an account? Log in".
  - Soft gold waves sit in two corners, decoration only.
- **Rules:**
  - Required fields end in a `danger` asterisk.
  - Continue is dimmed until every required field has a value and both boxes are ticked.
  - Errors sit under their field, and every field keeps what was typed.
- **Data each screen needs:**
  - A sign-up payload: `fullName`, phone with country code, email, optional `invitationCode`, password, and the accepted Terms and Privacy Policy versions. This is the D-013 contract change: today the API takes `firstName`, `lastName` and `username`; the username becomes server-generated.
  - Field errors for a taken email or phone and an unknown invitation code.
  - The server's password rule: 8 to 72 characters, with a letter and a number.
  - The country list.

### 12.8 Cards (designed only)
Built from `references/ceo-2026-12-13/cards-home.jpg` in the night vault. Image: `screens/cards/CardsScreen.png`.
- **Primary action:** Fund. The PaymentCard is the screen's one gold border.
- **Top to bottom:** the title "Cards", segments "My cards (2)" and "Requests" with an add button, a PaymentCard carousel with the neighbours peeking and page dots, four actions (Fund, Withdraw, Freeze, Copy), the card balance in USD with a hide button, daily limit, monthly limit and card status, and "Manage card" (Card details, Card PIN, Spending limits, Security). Tab bar with Card active.
- **Corrections to the reference:** a virtual card is online only and never "in-store"; the full number, CVV and Copy need the PIN, hide again quickly and are screenshot-blocked; Card PIN is for physical cards only, so on a virtual card the row stays and is disabled with "Physical cards only."; Freeze becomes Unfreeze, and Fund, Withdraw and Copy explain themselves when disabled; sentence case, except on the card face.
- **Departures:** "Manage card" is a list, not a 2 by 2 grid of tiles; the dots match the card count; no back arrow or bell on a tab screen.
- **Phones:** dark, light, a frozen physical card, the Requests segment (Under review, On its way, Declined with its reason), and no cards yet.
- **Data each screen needs (none exists):** the user's cards (kind, network, last four, expiry, cardholder, status, USD balance), per-card daily and monthly limits, the card requests with status and decline reason, and fund, withdraw, freeze, reveal-details and set-PIN actions. The reveal and the PIN endpoints are PIN-gated and short-lived.

### 12.9 Request a card (designed only)
Built from `references/ceo-2026-12-13/card-request.jpg`. No tab bar. Image: `screens/cards/CardRequestScreen.png`.
- **Primary action:** Continue. The one gold border is the "You pay" total.
- **Top to bottom:** fees ($3.00 to create, 1% funding fee on amounts above $100, $1.00 for a declined payment), verification status, card country and currency, card network (Visa, Mastercard, Verve, AfriGO), card type (virtual or physical), the funding amount with $50, $100, $200 and $500 and the available balance, the terms checkbox, **the total (added: $3.00 + $100.00 + $0.00 = "You pay $103.00")**, and Continue.
- **Corrections:** virtual is online only; networks depend on the currency and the issuer, so an unavailable one is disabled with a neutral reason ("Not available for USD cards"); sentence case.
- **Departures:** network tiles are two to a row and type tiles are full-width rows (no logos to draw, and a reason needs room); the "View" link is the underlined terms link.
- **Phones:** dark, light, physical chosen (Verve disabled, the button leads to the address step), and not verified (a notice and a disabled Continue with its reason).
- **Data each screen needs (none exists):** the fees, the countries, currencies, networks and card kinds the issuer offers with a reason for each unavailable one, the user's verification state and available balance, funding limits, the terms, a quote that returns the total, and a create-card request with an idempotency key.

### 12.10 Delivery address (designed only)
Built from `references/ceo-2026-12-13/delivery-address.jpg`. The step after choosing Physical; no tab bar. Image: `screens/cards/CardDeliveryScreen.png`.
- **Primary action:** Confirm address.
- **Top to bottom:** the delivery notice, full name (read-only), phone with country code, country, state, city or LGA, street address with a clear button, an optional note, "Activation help" (optional switch), the delivery time ("2 to 5 business days within Nigeria"), and Confirm address.
- **Corrections:** "Installation service" is "Activation help" (a card is activated, not installed); the name is the verified full name, read-only, with its reason; sentence case.
- **Phones:** dark, light, and with errors after Confirm address (an incomplete phone number, no city or LGA, a street address that is too short; every field keeps its text).
- **Data each screen needs (none exists):** the verified full name and phone, the countries, states and cities the issuer delivers to with the delivery time for each, an address payload, and server-side validation.

### 12.11 Backend gap summary
| Need | Used by | Likely state |
|---|---|---|
| Market cap, volume, BTC dominance with changes | Markets | to check |
| Per-coin volume, market-cap rank, 7-day series | Markets, Gainers, Losers, Watchlist | to check |
| Change over 24h, 7d, 30d and 1y, sortable | Gainers, Losers | to check |
| Coin listing timestamp | New listings | likely missing |
| Watchlist and recently viewed | Watchlist, Markets stars | likely missing |
| Referral code, link, rate and per-friend limit; counts (invited, active, earned, pending) | Refer & earn, Referral rules | missing; policy exists (D-027), "active" is undefined |
| Per-friend commission counter, masked handle, status; paged and filterable | Refer & earn, My referrals | missing |
| Referral wallet (available, total, pending, currency), commission ledger, withdrawal history and the withdrawal flow with a minimum, fees and an idempotency key | Referral wallet | missing; money: needs a ledger design, the currency, the minimum and the settlement timing |
| Single `fullName` on sign-up and profile | Create account, Home | queued (D-013) |
| Transaction counts by status | Home shortcuts | optional |
| Convert flow | Home | missing |
| Card issuer, cards, balances, limits and card actions (fund, withdraw, freeze, reveal, PIN) | Cards | missing; needs an issuer and a product spec (money) |
| Card requests, fees, available networks and a payment quote | Request a card | missing; needs an issuer and a product spec (money) |
| Delivery addresses and delivery times | Delivery address | missing |
