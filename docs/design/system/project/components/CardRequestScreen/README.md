# CardRequestScreen

Where the user chooses a card and pays for it. Built from the CEO's reference (`references/ceo-2026-12-13/card-request.jpg`) in our night vault, not its purple. Reached from the add button on the Cards screen, so it has no tab bar.

**Designed only: there is no card issuer and no backend yet. The fees shown ($3.00 to create, 1% on funding above $100, $1.00 for a declined payment) are the reference's figures. They are not rules.** The server must send every fee, limit and available option, and the total is always computed on the server.

**Primary action:** "Continue". The screen's one gold border is the "You pay" total, the one figure the screen is about.

**Components:** ScreenBar (back, "Request a card", a help button), a one-sentence intro, SectionHeader, StatStrip (the fees, three cells), NoticeCard (verification), Input (the two selects and the amount, with a `$` prefix), ChoiceTile in two radiogroups (network, type), FilterChip (the $50, $100, $200 and $500 quick amounts, one choice), a checkbox, the HeroCard shell (the total), and Button.

**Top to bottom (the reference's order)**
1. **Fees:** card creation $3.00, funding fee 1% (on amounts above $100), declined payment $1.00, and one line that says when the declined fee applies. The reference's long note under the third figure is this line.
2. **Verification:** "Identity verified. You can request a card." with a "Verified" StatusChip. When the user is not verified it becomes "Verify your identity to get a card" and opens KYC (fourth phone).
3. **Card country** and **Card currency**: two selects that open a picker sheet. A line under the currency says "The currency decides which networks you can choose."
4. **Card network:** Visa, Mastercard, Verve, AfriGO, two to a row.
5. **Card type:** Virtual card ("Get it instantly. Online payments only.") and Physical card ("Delivered to your address. Use it in stores and online.").
6. **Fund your card:** "Amount to fund (USD)" with the available balance, the quick amounts, and "A 1% funding fee applies to amounts above $100."
7. **Terms:** "I agree to the TENCOINX card terms and conditions. I have read and understood the fees and the card usage policy."
8. **You pay** (new, see below), then **Continue**.

**Added to the reference: the total.** The reference asks the user to continue without saying what they will be charged. Directly above Continue the total lists card creation $3.00, card funding $100.00 and funding fee $0.00, and "You pay $103.00" in `display` and `primaryLight`. It updates as the amount, network or type change. It is the screen's hero, so it carries the `primaryBorder` (and `shadow-hero` in light mode). Nobody should pay without seeing the total.

**Corrections to the reference**
- **Virtual is online only**, and the tile says so. "In-store" is not used for a virtual card.
- **Networks depend on the currency and the issuer.** A network the server says is unavailable is shown disabled with its reason, worded neutrally: "Not available for USD cards". ChoiceTile shows the disabled tile. If the choice made earlier becomes unavailable (the user changes currency), the selection moves to the first available network and a status message says so.
- Sentence case: "Card network", "Card type", "Amount to fund", "Virtual card". The reference's "Card Request", "Card Network (Brand)" and "Fund Your Card" are not used.
- Also: the reference says "Your TENCOINX Balance"; here it is "Available balance", which is what the user can spend on the card.

**Other departures from the reference**
- **Network tiles are two to a row, not four.** There are no logos to put in them (we never draw the networks' marks) and a disabled tile needs room for its reason.
- **Card type tiles are full-width rows,** not side by side, so the description is 13 pt.
- The reference's separate "View" link next to the terms is dropped: the underlined "card terms and conditions" opens them, as on Create account.
- The quick amounts are one choice, so they are a FilterChip radiogroup. The amount field is an Input with a `$` prefix, not the large AmountInput: that display is for a money flow where the amount is the hero, and here the total is.
- A help button replaces the reference's "?" ring. The reference's small card illustration under the title is dropped, so the PaymentCard stays the only card artwork in the flow.

**Behaviour**
- Continue is enabled only when the user is verified, the terms are ticked, and the amount is valid. While it is disabled it still responds to a press and says what is missing. The reason is also written under the button ("Verify your identity to continue.").
- For a virtual card, Continue goes to a confirmation that asks for the PIN, then charges. For a physical card it goes to the delivery address (CardDeliveryScreen) first; the third phone shows the line "Next step: your delivery address." under the button.
- The funding amount is checked against the available balance: "You have $1,250.00 available. Enter $1,250.00 or less." The server's minimum and maximum come from the issuer.
- Every field keeps what the user entered when anything fails.

**States**
- **Phones shown:** dark; light; dark with Physical chosen; light with the user not verified (the notice, a dimmed Continue and the reason).
- **Loading:** skeletons for the fees, the verification notice and the two selects; the tiles and the form wait for the options. Continue is disabled.
- **Error:** an ErrorBanner above the fees ("The card options didn't load. Check your connection, then try again.") with Retry; nothing is enabled until the options load.
- **Offline:** the slim offline banner; Continue is disabled with "You're offline."
- **Success:** the confirmation and PIN step that follows, then the new card on the Cards screen. Not drawn here.

**Accessibility:** the two groups are radiogroups with labels; the selects are comboboxes with the visible label in their name; the checkbox's label is the whole sentence; the total is a live region so a screen reader hears the new figure; the disabled Continue is linked to its reason.

**Data each screen needs** (none of it exists today)
- Fees: card creation, funding fee (rate and the amount it starts above) and declined payment fee, per card kind and network.
- The countries and currencies the issuer supports, and for each choice the networks and card kinds that are available, with a reason for any that are not.
- The user's verification state and their available balance.
- Funding minimum and maximum, the card terms (a link and a version), and a quote endpoint that returns the total.
- A create-card request that takes an idempotency key, because it moves money.
