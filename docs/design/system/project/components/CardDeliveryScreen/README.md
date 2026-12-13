# CardDeliveryScreen

Where to send a physical card. It is the step after the user chooses "Physical card" on the request screen, so it has no tab bar. Built from the CEO's reference (`references/ceo-2026-12-13/delivery-address.jpg`) in our night vault, not its purple.

**Designed only: there is no card issuer and no backend yet. The delivery time shown ("2 to 5 business days within Nigeria") is the reference's figure and must come from the server, per country.**

**Primary action:** "Confirm address", with a check.

**Components:** ScreenBar (back, "Delivery address", a help button), a one-sentence intro, NoticeCard (twice, neither navigates, so no chevron), Input (read-only name, phone with country code, street address with a clear button, a note), the select field (country, state, city or LGA), a switch row, and Button. The reference's two icons beside the title (a card, a box and a pin) are left out so the screen has no second piece of artwork.

**Top to bottom (the reference's order)**
1. Notice: "Physical card delivery. We deliver your card to the address below."
2. **Full name** (read-only), **Phone number** with a country code, **Country**, **State**, **City or LGA**, **Street address** with a clear button, and **Delivery note** (Optional).
3. **Activation help** (Optional) with a switch.
4. Notice: "Delivery time. 2 to 5 business days within Nigeria."
5. **Confirm address.**

**Corrections to the reference**
- **"Installation service" is "Activation help."** A card is activated, not installed. The line under it reads "Get help activating and setting up your card when it arrives." The switch starts off; it is shown on so that its state can be seen. Whether the help costs anything is a product question (open).
- **The name is the verified full name, read-only, with a reason.** The field shows "Emma Paul" with a lock and the line "This is the name on your verified ID, so it can't be changed here." The courier and the issuer must see the same name as the identity check. It is one full name, as everywhere in the app.
- **Sentence case:** "Full name", "Phone number", "City or LGA", "Street address", "Delivery note", not "Full Name" and "State / Province". "Additional note" is "Delivery note".
- "Estimated delivery time: 2 to 5 business days" is a plain NoticeCard, not a gold-outlined box. This screen's one emphasis is the Confirm address button, so a second gold edge would compete with it.

**Behaviour**
- Phone: the country button opens the country sheet (Nigeria first); the number is checked against that country's length. Country, State and City or LGA are pickers that open a searchable sheet. Choosing a State clears the City or LGA, which then asks to be chosen again; changing the Country clears both.
- The street address has a clear button (44 hit area) that empties only that field and puts focus back in it.
- Confirm address is never dimmed; it validates and shows the errors. Valid, it saves the address and goes to the confirmation and PIN step (not drawn). The address is saved to the user's profile, to be reused.
- Every field keeps what was typed after an error. Focus moves to the first field with an error, and a status message says how many need attention.

**States**
- **Phones shown:** dark; light; dark with errors after pressing Confirm address: an incomplete phone number ("Enter all 10 digits after +234."), no City or LGA chosen ("Choose a city or LGA in Lagos.") and a street address that is too short ("Add the street and area so the courier can find you."). Each message sits under its field, is linked with `aria-describedby`, and the field has a `danger` border and keeps its text.
- **Loading:** skeleton fields in the same layout while the saved address and the country list load. The button is disabled.
- **Error:** a failed save shows an ErrorBanner above the button ("We couldn't save your address. Check your connection, then try again.") with Retry; the form keeps its values.
- **Offline:** the slim offline banner; Confirm address is disabled with "You're offline."
- **Not supported:** if the issuer does not deliver to the chosen country or state, the Country or State field shows the reason under it and the button stays available only for supported places.

**Accessibility:** every field has a visible label linked to it; required fields end in a `danger` asterisk and carry `required`; the read-only name is `aria-readonly` and its reason is its description; the switch is a `switch` with a label and a description, and a 44 hit area; the pickers are comboboxes with the value in their name.

**Data each screen needs** (none of it exists today)
- The verified full name and phone number from the profile.
- The countries, states and cities or LGAs the issuer delivers to, and the delivery time per place.
- A delivery-address payload: phone with country code, country, state, city or LGA, street address, optional note, and the activation-help choice. Where the issuer needs separate name parts, the backend derives them from the verified full name; the app never splits it.
- Address validation and its error messages from the server.
