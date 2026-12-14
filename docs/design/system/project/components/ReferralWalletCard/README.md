# ReferralWalletCard

The commission the user has earned from referrals and can take out. It is the one money figure on Refer & Earn, so it takes the screen's gold border. **Designed only: it moves money, so it needs a product spec before it is built (D-013).**

**Provide:** the withdrawable balance (a decimal string), and the route to the withdrawal flow.

**Anatomy**
- `surface`, `radius-hero` (16), a 1px `primaryBorder`, and in light mode `shadow-hero`: the same framing as the HeroCard, because it plays the same role on this screen.
- Left to right: a 36 `surfaceLight` well with a `tint` wallet icon; the title "Referral wallet" (`headline`) over "Available to withdraw" (`caption`, `textSecondary`); the amount in `title` (18, tabular) in `primaryLight`; a chevron.
- The whole card is one pressable that opens the withdrawal flow. There is no separate Withdraw button, so the screen keeps one primary action (Share invitation).
- It is pinned at the bottom of Refer & earn, as in the CEO's reference (that screen is pushed, so there is no tab bar), so the balance is always in view. Tapping it opens the ReferralWalletScreen, where Withdraw lives.

**States**
- **Zero:** "₦0.00" in `textSecondary` and "Nothing to withdraw yet". The card stays, so the user can see what they will earn; it still opens the wallet, which explains.
- **Loading:** a skeleton for the amount. **Hidden balances:** `••••••`, like every money figure in the app.
- **Error:** an en dash for the amount and an inline Retry. Never show 0 for an unknown balance.

**Accessibility**
- Label: "Referral wallet, available to withdraw, 44,100 naira". Role button.

**Do**
- Show the amount in the currency the wallet is held in. **Which currency that is (naira, dollars or the coin) is an open point:** the figures here are naira only because the reference's are.

**Don't**
- Don't add a gold-filled Withdraw button next to Share, and don't let this card compete with another gold border on the same screen.
