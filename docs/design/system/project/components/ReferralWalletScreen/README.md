# ReferralWalletScreen

The referral wallet: what the user has earned from referrals, what they can take out, and the history of both. **There is no CEO reference for it: it is designed in this guide's language from section 7 of the official programme policy. Designed only: Refer & Earn has no backend yet, and this screen moves money, so it needs a product spec and a ledger design before it is built.** Every amount, the currency, the minimum and the fees come from the server.

**Primary action:** "Withdraw", the one gold-filled button. The screen's one gold border is the balance card at the top.

**Components:** ScreenBar (back, "Referral wallet", a support button), the HeroCard shell (the available amount and two figures), a NoticeCard (only when identity is not verified), Button, a SectionHeader, SegmentedControl (Commissions, Withdrawals), and a ListRow group with a "Show more" row. Reached from the wallet card on Refer & earn, so no tab bar.

**Top to bottom (policy 7.1)**
1. **Balance card.** "Available to withdraw" (`headline`, with the hide-balances eye) over the amount in `display`. Under a hairline, two halves: **Total earned** and **Pending** (`figure` in `primaryLight`, with a caption: "All your commissions" and "Not available yet"). The available amount is the hero because it is the one number the user can act on. The wallet is separate from the user's crypto and fiat balances, so it is not shown in them (7).
2. **Withdraw** and, under it, one line: the minimum and "Limits and fees may apply" when it is available; the reason when it is not.
3. **History.** Segments **Commissions** and **Withdrawals**, then a list and "Show more" (paged, 20 at a time, newest first).
   - **Commissions:** "Commission from @ch***ma", "Commission 3 of 5, 12 Dec" (the commission event number, policy 9), the amount, and a chip: **Pending** (`warning`, the amount in `text`) or **Available** (`success`, the amount in `success` with "+"), or **Reversed** (`danger`, the amount in `text`).
   - **Withdrawals:** the amount in `text` (a debit) with a chip: **Successful** (`success`), **Pending** (`warning`), **Failed** or **Reversed** (`danger`). Pending says what happens next ("We're processing it. We'll tell you when it's done."); Failed and Reversed give the reason in `body`, in plain words, and say where the money is. The reason and the status come from the server as an enum and a message, mapped with an exhaustive switch.
   - The handle is masked, as everywhere a friend appears. A row opens its detail (a receipt for a withdrawal, the ledger entry for a commission). Not drawn.

**When Withdraw is unavailable**
- **Below the minimum** (third phone): Withdraw is dimmed to 40% and the reason sits under it at full strength: "The minimum withdrawal is ₦5,000.00. You need ₦3,800.00 more." The amount and the minimum are examples: both come from the server.
- **Identity not verified** (fourth phone): a NoticeCard above the button, "Verify your identity to withdraw", opens KYC; Withdraw is dimmed with "Verify your identity to withdraw." under it.
- **Nothing available** (fifth phone, a new user): "Nothing to withdraw yet. Commissions show here once your friends trade." and an EmptyState in the history.
- A press on a dimmed Withdraw still speaks: it repeats the reason in a toast. The reason is also the button's `aria-describedby`. It is never just a dimmed button.
- Other server-side reasons (a limit reached, a withdrawal already pending, the programme paused) use the same pattern: one plain sentence with the cause and the fix.

**Withdrawing** is not drawn: tapping Withdraw opens the amount entry (the app's AmountInput, with the minimum and the available balance), then the confirmation sheet with the fee and the total, then the PIN. It moves money, so it asks for the PIN and uses an idempotency key. The policy's requirements (7.3): account verification, limits, a minimum, fees, security authorisation, regulatory requirements.

**States**
- **Phones shown:** dark (Commissions); light (Withdrawals, with all four statuses); dark below the minimum; light not verified; dark with nothing earned; dark loading.
- **Loading:** skeletons for the balance card and the list; Withdraw is disabled with its spinner; the segments stay live.
- **Error:** an ErrorBanner under the title with Retry; the last known balance stays below it, dimmed. A balance that is unknown shows an en dash, never 0, and Withdraw is disabled with "We couldn't load your balance."
- **Offline:** the slim offline banner; the history shows from cache; Withdraw is disabled with "You're offline."
- **Hidden balances:** the eye hides every figure on the screen (`••••••`) and is remembered, like everywhere.
- **Empty history:** an EmptyState per segment, with no action (there is nothing for the user to do here but wait for friends to trade).

**Open points (the CTO decides)**
1. Which currency the wallet is held in; the figures are naira only as in the reference.
2. The minimum withdrawal, and the fees.
3. When pending becomes available (policy 6.4, 7.2).
4. Which withdrawal methods exist (7.3: "the methods supported by TENCOINX"). The screen does not name one; the withdrawal flow will.
5. Whether a reversed commission also shows a reason from the server (policy 10: rewards can be withheld, reversed or suspended).

**Data the screen needs** (none exists today)
- The wallet: available, total earned, pending, currency.
- The commission ledger, newest first and paged: the friend's masked handle, the commission event number (1 to 5), the amount, the settlement status (`pending`, `available`, `reversed`) and the date (policy 9).
- The withdrawals: amount, status (`pending`, `successful`, `failed`, `reversed`), date and a reason.
- The minimum, the fee and the limits, the user's verification state, and the withdrawal flow itself with an idempotency key.
