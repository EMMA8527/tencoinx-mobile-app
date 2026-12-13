# PaymentCard

The TENCOINX card face: the one bold object on the Cards screens and the screen's single hero. **Designed only: there is no card issuer and no backend yet.** The CEO's references (`references/ceo-2026-12-13/`) show the content and layout; the colours stay our night vault.

**Provide:** the card kind (virtual or physical), the network name as text, the cardholder's full name, the last four digits, the expiry, and whether the card is frozen. The full number and CVV are not part of the normal data: they come from the issuer only after the PIN check, for the reveal below.

**Anatomy** (a real card, 1.586 : 1, so 329 wide is 207 tall)
- Top left: the TENCOINX wordmark with the "X" in `tint`, as on Create account, and "Virtual card" or "Physical card" under it in `caption` and `textSecondary`. Top right: the network name as plain text.
- A gold chip and a contactless mark. Then the masked number "•••• •••• •••• 6789" in 17 pt, tabular, with the last four in `text` and the dots in `textSecondary`.
- Bottom row: Cardholder, Valid thru and CVV (masked as "•••"). The name, labels and values are typed in normal case and set in capitals by CSS, because cards print capitals. Everywhere else in the app copy stays sentence case.
- Face: graphite. A diagonal gradient from `border` through `surfaceLight` to `surface`, with a faint `primarySoft` glow at the bottom right. Fine gold line work in `tint` and `primarySoft`: a dotted Africa (built from dots on a grid, Nigeria marked by one brighter dot) and a fan of thin curves rising from the bottom right. There is no purple and no neon glow.
- The edge is `primaryBorder`. **This card is the screen's one gold border.** Nothing else on the Cards screens gets one. In light mode the wrapper adds `shadow-hero`, as on the HeroCard.
- Radius `radius-hero` (16). The width follows its container; on the Cards screen it is 329 so the next card peeks.

**Always dark.** A card is an object, so its face keeps the dark tokens in both themes (the element carries `data-theme="dark"`). In the app, build the face from the dark palette, not from `useTheme()`.

**Network marks.** The network is set as plain text ("Visa", "Mastercard"). We never draw or approximate the Visa, Mastercard, Verve or AfriGO logos. The app uses the official artwork the card issuer supplies, in the same top-right spot, at the size the network's brand rules allow.

**Variants**
- **Active virtual:** as above.
- **Physical:** the same face, labelled "Physical card".
- **Frozen:** the face turns grey and dims, and a "Frozen" pill with a snowflake sits on it, so the state is a word and an icon as well as a colour. The details are still readable; nothing can be spent.
- **Details revealed:** the full number (in groups of four) and the CVV show, with "Hides in 28 s", a "Hide now" button and the line "Screenshots are off while the details show." The number is never on screen for long: see below.

**Showing the full number and CVV**
- Both are masked on the card, as in the reference.
- To reveal them the user enters their PIN first. They hide again after a short time (30 s here) and as soon as the user leaves the screen or the app goes to the background.
- On that view the app blocks screenshots and screen recording (the platform's secure flag).
- Copying the number also needs the PIN, and the clipboard is cleared after a short time.
- Never log the number or CVV, never cache them, and never put them in a push or an email.

**States**
- **Loading:** a skeleton in the card's shape (same aspect ratio and radius), no chip or text.
- **Error:** the card is replaced by an ErrorBanner with Retry. Never draw a card with made-up digits.
- **Offline:** the masked card still shows from cache with the last four digits; the reveal is disabled with the reason "You're offline."

**Accessibility**
- Each card is a group named "TENCOINX virtual card, Visa, number ending 6789, cardholder Emma Paul, valid thru 08/29" (and ", frozen" when it is). The text inside is hidden from screen readers so it is not read twice.
- Text on the face passes 4.5:1: `text` is 17:1 and `textSecondary` is 6.3:1 even on the lightest part of the gradient, in both themes, because the face is always dark. The gold line work is decoration.

**Do**
- Keep the cardholder's full name exactly as verified, "Emma Paul", and let the face set it in capitals.
- Use it once per screen as the hero. In a carousel, only the centred card has the `primaryBorder`; the peeking cards keep the same face but are not another hero.

**Don't**
- Don't draw the network's logo, don't show the full number by default, and don't colour the face by network.
