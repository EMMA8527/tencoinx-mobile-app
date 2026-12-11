# MarketStatCard

One market-wide figure with its 24h move and a trend: Market cap, 24h volume, BTC dominance. They sit three to a row at the top of Markets.

**Provide:** a label, the figure as a pre-formatted string with a compact suffix ($2.41T, $89.42B, 52.68%), the 24h change as a signed decimal, and the series for the sparkline.

**Anatomy**
- `surface`, 1px `border`, `radius-card`, `pad-card` (12). Three cards share the row with an 8 gap (`gap-row`), so each is about 115 wide at 393.
- Top to bottom: the label (`caption`, `textSecondary`), the figure (`figure`, 15, tabular), then a foot row with the change (`captionStrong`, ▲ or ▼) on the left and a 24 tall sparkline on the right, in `success` or `danger` with a faint fade underneath.
- No coin logo, no card background colour. BTC dominance does not get a Bitcoin orange.

**States**
- **Default:** as above. Press is not defined: these cards inform, they don't navigate.
- **Loading:** a skeleton in the same three-line layout.
- **Unavailable:** an en dash for the figure and "Not available right now" below. Never show 0 for a missing figure.
- **Stale:** if the data is older than a few minutes, the whole row gets a quiet "Updated 14:02" in `caption` under it, and the ErrorBanner is shown if a refresh failed.

**Accessibility**
- Each card is one element reading "Market cap $2.41T, up 2.35 percent in 24 hours". The sparkline is decorative.
- The figure stays on one line: scale it down one step before cutting digits.

**Do**
- Format large figures with one compact suffix (K, M, B, T) and two decimals.

**Don't**
- Don't use the green or red of the change as a card or border colour; it applies to the change and the trend line only.
- Don't link the card anywhere unless there is a screen for it.
