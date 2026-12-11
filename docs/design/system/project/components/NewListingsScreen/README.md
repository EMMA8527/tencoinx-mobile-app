# NewListingsScreen

Coins listed recently, newest first. Each row says how long ago the coin was listed and carries the gold NEW badge.

**Primary action:** "View all new listings", the full-width row at the end of the table. Opening a coin is the row tap.

**Components:** ScreenBar, SegmentedControl (24h, 7d, 30d, 1y), CoinTable (trailing: listed, NewBadge after each ticker), the "View all new listings" row, and the TabBar with Market active.

**Behaviour**
- The segmented control picks how far back to look. "Listed" is relative ("2h ago", "3d ago") and its accessible label gives the date.
- The list is sorted by listing time, newest first, not by change. The change pill still shows the move since listing.
- The NEW badge shows for coins under the NewBadge threshold; the "Listed" column stays for all rows.

**States**
- **Loading:** table skeleton, control live.
- **Error:** ErrorBanner above the cached table.
- **Empty** (second phone): an EmptyState saying what is missing and the action that fills it: "No new listings in the last 24 hours" with "Show 7 days", which sets the control and reloads.

**Data each screen needs**
- A listing timestamp (UTC) per coin, and a query for coins listed since a date. **This is likely missing today**: the backend may not record when a coin was added.
- Price, change since listing or over 24h, name, ticker, logo, and a 7-day series (a new coin may have fewer than 7 days: draw what exists).
