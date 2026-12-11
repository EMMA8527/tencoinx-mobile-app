# HoldingCard

One coin the user owns, in the "My wallet" row on Home and at the top of Assets. It is its own component (D-013), split from CoinCard because it answers a different question: how much do I have, not what is it worth.

**Provide:** the coin's logo image, ticker and name, the quantity held (a decimal string), its fiat value, the 24h change of the position, and the route to the coin's wallet.

- Same shell as CoinCard: `surface`, 1px `border`, `radius-card`, `pad-card` (12), three to a row with an 8 gap.
- Top row: logo (24), ticker (`bodyStrong`), name (`caption`), and a chevron that says the card opens the wallet.
- The quantity is the `figure` (15, tabular), trailing zeros trimmed, **without the ticker** (it is already in the card's title; adding it would wrap "2,500.00 USDT" at 393). Then the fiat value in `caption` and `textSecondary`, prefixed "≈", then the change.
- Hidden balances mask the quantity and the value as `••••`. The change stays: it reveals no amount.
- A coin with a zero balance is not shown on Home. In Assets it shows "0" and a "Buy" action.
- Accessible label: "Bitcoin wallet, 0.0345 BTC, worth 2,319 dollars 57 cents, up 1.41 percent".

**Don't:** show the balance in the coin's own colour, or round a quantity to fit. Scale the type down one step before cutting digits.
