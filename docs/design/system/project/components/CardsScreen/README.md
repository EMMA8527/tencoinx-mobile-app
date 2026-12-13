# CardsScreen

The Card tab: the user's cards as a carousel, what they can do with the selected card, its balance and limits, and the settings. Built from the CEO's reference (`references/ceo-2026-12-13/cards-home.jpg`) in our night vault, not its purple.

**Designed only: there is no card issuer and no backend yet.** The balance, limits, fees and statuses shown are the reference's figures. They must come from the server, and nothing here is a rule.

**Primary action:** Fund, the first tile. The screen's one gold border is the PaymentCard.

**Components:** ScreenBar ("Cards" and a one-line subtitle), SegmentedControl (My cards (2), Requests) with an add button, PaymentCard in a carousel with page dots, four ActionTiles (Fund, Withdraw, Freeze, Copy), a card balance block built from a StatusChip and the StatStrip cell (daily limit, monthly limit, card status), a SectionHeader and a ListRow group ("Manage card"), and the TabBar with Card active. A NoticeCard appears only on a frozen card; EmptyState appears with no cards.

**Top to bottom**
- Title "Cards" and a subtitle. The reference also has a back arrow, the logo and a bell; a tab screen has no back, and the bell stays in Home's header.
- Segments "My cards (2)" and "Requests", and a 38 add button ("Request a card", `tint` plus) that opens the request screen.
- The carousel: the active card is 329 wide, the next card peeks, and on the last card the previous one peeks on the left. The dots say where you are ("Card 2 of 2" to a screen reader). The reference shows three dots under "My cards (2)"; here the dots match the count.
- Four actions: Fund, Withdraw, Freeze, Copy.
- Card balance in USD with a hide button, then daily limit, monthly limit and card status.
- Manage card: Card details, Card PIN, Spending limits, Security.

**Corrections to the reference**
1. **A virtual card is online only.** The reference says "online, in-store and subscription payments" for a virtual card. The subtitle now says virtual cards are for online payments and physical cards for stores. The word "in-store" is never used for a virtual card.
2. **The full number, CVV and Copy need the PIN.** "Card details" ("Number, CVV and expiry. Needs your PIN.") and Copy both open the PIN pad first. The details hide again after a short time and when the user leaves the screen, and screenshots are blocked on that view (see PaymentCard). The reference does not say how they are revealed, so this is our rule.
3. **Card PIN is for physical cards only.** We keep the item in the list and, on a virtual card, show it disabled with the reason "Physical cards only." Three items would make the list jump when the user swipes from a virtual to a physical card; a disabled row keeps it still and says why. Tapping it shows the same reason in a toast. On a physical card (third phone) the PIN item is a normal row.
4. **Freeze turns into Unfreeze** on a frozen card (third phone). Fund, Withdraw and Copy go to 40% and the notice under the tiles says why: "Payments are declined until you unfreeze it. Fund, Withdraw and Copy are off." Tapping a disabled tile repeats the reason in a toast. Two more rules are proposed, not decided: Withdraw is disabled, with "Nothing to withdraw yet.", when the balance is $0.00, and Fund is disabled, with "Verify your identity to fund a card.", when the user is not verified. Whether a frozen card may still be funded is a product call (open); the design turns Fund off so the user is never surprised.
5. **Sentence case**: "My cards", "Card balance", "Manage card". The card face prints capitals (see PaymentCard).

**Other departures from the reference**
- "Manage card" is a ListRow group (a row each: icon, name, one line, chevron) and not four tiles in a 2 by 2 grid, because the descriptions wrap to three lines in a half-width tile at 13 pt. The order is kept.
- "Quick Actions" with "View All" is now "Manage card" with no link: all four items are shown.
- The card status is a StatusChip, "Active" in `success` on `successSoft`. "Frozen" uses a neutral chip (`surfaceLight` with a snowflake and a word), because frozen is not a market move or a warning. This neutral chip is a new variant of StatusChip, proposed here: it is not in the StatusChip card yet.
- The balance is `title` (18), not `display`: the card is the hero here.

**Behaviour**
- Swiping the carousel changes the card; the actions, balance, limits and the Manage card list follow it. Dots and the segment count update.
- Freeze and Unfreeze take effect at once on the server; the tile shows its spinner and the card face updates when the server confirms. No optimistic freeze: if the call fails the user must not believe a lost card is frozen.
- The eye hides the balance (`••••`), like every money figure in the app. It is remembered.
- Fund and Withdraw move money, so they open flows that are not drawn here and ask for the PIN.

**States**
- **Phones shown:** dark; light; dark with a frozen physical card (note the Unfreeze tile, the status chip and the enabled Card PIN row); light on the Requests segment; dark with no cards yet.
- **Requests segment:** a ListRow group of the user's card requests, newest first. Each row names the network and the type, says when it was requested, and shows a StatusChip: "Under review" (`warning`), "On its way" (`warning`, the in-process style) and "Declined" (`danger`). A declined row also gives the reason, in `caption`, in plain words: "The issuer couldn't confirm your delivery address. Check it and request again." Tapping a row opens the request's detail, where "Request again" lives. Statuses come from the server as an enum and are mapped with an exhaustive switch.
- **No cards yet:** an EmptyState with the card icon, "No cards yet", a line on what to do, and the one primary action "Request a card".
- **Loading:** skeletons in the layout: a card-shaped block with the dots, four tile skeletons, the balance block and four rows. The segments and the add button stay live.
- **Error:** an ErrorBanner under the segments ("Your cards didn't load. Check your connection, then try again.") with Retry, and the last known cards below it if there are any.
- **Offline:** the slim offline banner under the title. Fund, Withdraw, Freeze, Unfreeze and Copy are disabled with the reason "You're offline."; the cached cards and balance show with their time.
- **Partial:** if the balance fails but the card loads, the balance block shows an en dash and an inline Retry; the rest stays.
- **Hidden balances:** the balance shows as `••••`. The limits are not balances, so they stay.

**Data each screen needs** (none of it exists today)
- The user's cards: id, kind (virtual or physical), network, last four digits, expiry, cardholder name, status (active, frozen and any others the issuer has) and the card's USD balance.
- Per card: daily limit, monthly limit, and what the user may change.
- The user's card requests: kind, network, status, the decline reason and dates.
- Actions: fund, withdraw, freeze and unfreeze, reveal details (PIN-gated, short-lived), set or change the card PIN (physical only).
- Whether the user is verified, for the Fund rule.
