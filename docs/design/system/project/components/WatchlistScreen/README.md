# WatchlistScreen

The coins the user follows, plus the ones they looked at recently. Two tabs, shown side by side, and the empty watchlist.

**Primary action:** "Add coins to watchlist" on My watchlist, the one gold action on that tab (gold text on a card, with a plus). On Recently viewed the only action is the quiet "Clear recent views".

**Components:** ScreenBar (a gold star, the title "Watchlist", an Edit button), SegmentedControl (tabs: My watchlist, Recently viewed), CoinTable (trailing: watch), the action bar, and the TabBar with Market active.

**Behaviour**
- **My watchlist** lists watched coins in the user's order. Edit lets the user remove and reorder them; the stars are on. Removing a coin with its star removes the row with a 150 ms fade and an "Undo" toast.
- **Recently viewed** lists the coins opened lately, newest first, with their star state, so adding one is a single tap. It keeps the last 20.
- **Add coins to watchlist** opens a searchable picker (a sheet). **Clear recent views** clears the list after one tap and shows a toast with Undo: "Recent views cleared". It is not a confirmation dialog, because it is reversible and low-stakes.

**States**
- **Empty watchlist** (third phone): an EmptyState with a star ring, "No coins on your watchlist yet", "Tap the star on any coin to follow its price here." and the primary action "Add coins to watchlist".
- **Empty recently viewed:** "Nothing viewed yet. Coins you open show up here."; no Clear action.
- **Loading:** table skeleton in the same grid (CoinTable), tabs live. **Error:** ErrorBanner above the cached rows.
- **Offline:** the cached watchlist stays; add and remove are queued or disabled with the reason.

**Data each screen needs**
- **Watchlist storage:** a per-user list of coin ids with order, and endpoints to read, add, remove and reorder. **Likely missing**: there may be nothing on the backend, so the guide's first build can keep it on-device and sync later; that decision is the CTO's.
- **Recently viewed:** a per-user, capped list of coin ids with the last-viewed time. It can live on the device. It should be cleared on logout.
- Price, 24h change, name, ticker, logo and a 7-day series per coin.
