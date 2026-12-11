# GainersLosersScreen

The best and worst movers over a chosen period, side by side. One layout, two lists: only the sort and the sign change.

**Primary action:** open a coin (every row is one tap). No button: the job is to compare.

**Components:** ScreenBar (back, title, one-line subtitle, search), SegmentedControl (24h, 7d, 30d, 1y), the CoinTable (trailing: volume), and the TabBar with Market active.

**Behaviour**
- The period re-queries the same list. The list keeps its position at the top; the control stays live while the table shows skeleton rows.
- Gainers sort by change descending, Losers ascending. Ten rows, then a "Show more" row for the next ten.
- The Losers screen is not red. Only the change pills and sparklines are, because they are market moves; the control, the title and the chrome are the same as Gainers.
- The sign (+ or −) is the direction cue in the table, with the pill colour as reinforcement.

**States**
- **Loading:** table skeleton (CoinTable), control live.
- **Error:** the ErrorBanner above the table, cached rows kept.
- **Empty:** unlikely for a period; if the API returns none: "No data for this period yet. Try 24h."
- **Stale period:** if a period fails, keep the previous period's rows dimmed to 60% and show the banner.

**Data each screen needs**
- Per coin and per period (24h, 7d, 30d, 1y): the percentage change, so the list can be sorted server-side.
- 24h volume per coin (shown for the selected period if the API can supply period volume; otherwise 24h volume, labelled).
- Price, name, ticker, logo, and a 7-day series.
- Paging (cursor or offset), because lists beyond ten are common.
