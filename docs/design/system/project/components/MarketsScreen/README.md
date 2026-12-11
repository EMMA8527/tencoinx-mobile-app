# MarketsScreen

The Market tab: the market at a glance, the day's biggest movers, and every coin in one scannable table. Shown in three states: the default, loading, and a failed refresh with the last prices kept.

**Primary action:** open a coin (every row is one tap). The one gold fill on screen is the active filter chip's wash and the Pay disc; the screen has no button because its job is to find a coin.

**Components:** ScreenBar (title and subtitle, a search button), FilterChip row (All coins, Gainers, Losers, New, Watchlist), three MarketStatCards, a SectionHeader and three CoinCards (mover variant) for Top gainers, a SectionHeader with a sort-and-filter button, the CoinTable (trailing: watch star), and the TabBar with Market active.

**Behaviour**
- The chips filter the all-coins table in place. "View all" next to Top gainers opens the Gainers screen, which has its own period selector and the volume column.
- The sort-and-filter button (36 drawn, 44 hit) opens a sheet with sort (market cap, price, 24h change, volume) and a price range. The sheet is not drawn here.
- Watching a coin from the table is optimistic and rolls back with a toast.

**States**
- **Loading:** skeletons in the exact layout: chips stay live, three stat skeletons, three mover skeletons, six table rows.
- **Error:** a `dangerSoft` ErrorBanner above the stats ("Prices didn't refresh. Showing prices from 14:02."), the cached data below, Retry in the banner.
- **Empty:** a chip with no results (for example Watchlist with nothing watched) shows the table's EmptyState: "No coins match these filters" and "Clear filters". See CoinTable.
- **Offline:** the slim offline banner under the title; the table shows the last prices.

**Data each screen needs (backend gaps to check)**
- Market cap, 24h volume and BTC dominance, each with a 24h change and a short series.
- Per coin: price, 24h change, 24h volume, market cap rank, and a 7-day series (about 14 to 28 points).
- The top gainers by 24h change (the same list as the Gainers screen, first three).
- The user's watchlist (coin ids) and an endpoint to add and remove.
- A way to search and to sort server-side.
