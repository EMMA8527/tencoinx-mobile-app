# HeroCard

The one figure a screen is about, framed in the only gold-bordered card on that screen.

**Provide:** the total in the display currency, the 24h change, a short balance history for the sparkline, the crypto and fiat split with their changes, the fiat balance in naira with its dollar equivalent, and the hidden-balance flag.

- `surface` fill, a 1px `primaryBorder` hairline, `radius-hero` (16) and `pad-hero` (16) inside. Dark mode adds a radial `primarySoft` glow behind the chart; light mode uses `shadow-hero` instead.
- The figure is `display` (26) with tabular numerals. It never wraps: scale it down to fit.
- The sparkline is a 2px `primary` line with a `primary` fade to transparent and an end dot. It draws once on load (600 ms) and is static when reduce motion is on.
- **The split row** (D-013) divides the total into Crypto and Fiat. Crypto shows its dollar value; Fiat shows the naira balance with "≈" and its dollar equivalent beside the change. Amounts are `figure` in `primaryLight`; changes are `captionStrong` in `success` or `danger` with ▲ or ▼.
- Hidden balances mask every figure as `••••••` and flatten the chart. The eye toggle says "Show balances" or "Hide balances".
- With no history from the API, draw a flat line. Never draw invented data.
- One per screen. On Send or Buy, the amount entry takes this role instead.
