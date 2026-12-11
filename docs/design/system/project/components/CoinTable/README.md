# CoinTable

A ranked, scannable list of coins. A header row, then one **RankedCoinRow** per coin. It carries Markets (All coins), Gainers, Losers, New listings and Watchlist; only the last column changes.

**Provide:** the rows (rank, name, ticker, price as a formatted string, the 24h change as a signed decimal, a 7-day series, and the trailing value), the trailing kind, and the loading and error state.

**Columns** (6 between columns; 393 wide: 361 for the card, 343 inside after 8 of side padding. Table rows use `space-sm` side padding, not `pad-card`, because a ranked table is the densest thing in the app)

| Column | Width | Content |
|---|---|---|
| Rank | 12 | `caption`, `textSecondary`, tabular |
| Coin | fills the rest | a 24 logo (`size-coin-logo`), the name (`bodyStrong`, truncates with an ellipsis), the ticker (`caption`, `textSecondary`) |
| Price | 70 | `body`, tabular, right-aligned. Prices under $0.001 use a subscript zero count: $0.00001234 shows as "$0.0₄1234" (four zeros), so it fits 70. The full value is on the coin screen and in the accessible label |
| 7d | 28 | a 1.5px sparkline, 20 tall |
| 24h | 58 | a change pill: `successSoft` or `dangerSoft`, `captionStrong`, **signed** ("+1.41%", "−0.02%" with a true minus) |
| Trailing | 50 (44 for the star) | one of **volume** ("$856.21M", `caption`), **listed** ("2h ago", `caption`, with the NEW badge after the ticker), or **watch** (the WatchStar) |

- Rows are 52 tall (`size-row-table`), the header is 28. Rows are separated by a hairline `border`, inside one `surface` card with `radius-card`. The header uses `caption` in `textSecondary` (the 11 pt table-header use D-013 allows), sentence case ("Price", "7d", "24h", "Volume", "Listed", "Watch").
- The whole row is one pressable that opens the coin. The WatchStar is its own 44×44 target inside it, so a tap on the star never opens the coin.
- The sparkline's colour comes from the series itself (its first and last point), not from the 24h pill, because a coin can be up on the week and down on the day. With fewer than two points, leave the cell empty.
- In a table the **sign** (+ or −) is the non-colour cue for direction. A ▲ would cost 10 pt per row. Everywhere else the ▲ or ▼ rule stands.

**States**
- **Loading:** a skeleton in the same grid (rank, logo and two lines, price, trend, pill, trailing). The header stays live. Skeleton rows keep the 52 height, so nothing jumps when data arrives.
- **Error:** an ErrorBanner above the table says what happened and the time of the cached prices, with Retry. The last good rows stay below it.
- **Empty:** an EmptyState inside the card with the cause and the fix: "No coins match these filters", "Clear filters". On Watchlist the empty state is different (see the screen).
- **Partial:** if volume or the series is missing for some coins, show an en dash or leave the sparkline empty; never a 0.
- **Live update:** a changed price tints for 400 ms and never reflows the row.

**Accessibility**
- The table is a `table`, with column headers. Each row's label is the whole sentence: "Bitcoin, $67,234.00, up 1.41 percent, in your watchlist".
- Type: prices and changes are tabular. At the largest Dynamic Type, the 7d column is dropped before anything else wraps, and the rank column goes next.

**Do**
- Format prices by magnitude (two decimals above $1, significant digits below), with the currency symbol.
- Keep the sort stable between refreshes; re-sort only when the user asks.

**Don't**
- Don't use colour for the volume or listed columns, and don't add a sixth column: rank, coin, price, trend, change and one trailing value is the ceiling at 393.
- Don't render a separate card per row; rows share one card, as the ListRow does.
