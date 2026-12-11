# HomeScreen

The home tab, composed from the system's components. Updated for D-013: the full-name header, the crypto and fiat split in the hero, five action tiles, and the transaction-status shortcuts at the end. The second phone shows the same screen with balances hidden and the identity check under review.

**Primary action:** Buy, the first tile. The Pay disc in the tab bar is the second gold element and is part of the navigation.

**Provide (from the API):** the profile (full name, username, KYC state), the unread count, the total and the crypto and fiat split with 24h changes, a balance history series, the fiat balance in naira and its dollar equivalent, market prices, the user's wallets, and (optional) the count of pending, in-process and failed transactions.

- Order, top to bottom: Header, HeroCard, ActionTile row (Buy, Sell, Send, Receive, Convert), NoticeCard, Market (SectionHeader, three CoinCards), My wallet (SectionHeader, three HoldingCards), PromoCard, Transactions (SectionHeader, TransactionShortcuts), then TabBar.
- 16 screen padding, 10 between stacked blocks (`gap-stack`), 20 above each section header (`gap-section`).
- One orchestrated moment: the hero sparkline draws in, then its end dot pulses once. Nothing else animates on load.
- Every state is designed: skeletons on first load, cached data under an ErrorBanner on failure, the offline banner, and hidden balances across every figure. If the user has no transactions yet, the Transactions section is omitted.
- Convert has no backend flow yet (D-013): the tile is drawn, and until the flow exists it is disabled with a toast.
- Figures are the references' own example numbers; the app shows live data and never ships placeholder numbers.
