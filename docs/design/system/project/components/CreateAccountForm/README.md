# CreateAccountForm

The sign-up form, compact: **one Full name field**, then Email, Phone number and Password (D-013). It exists to show the full-name rule in context: every form in the app that asks who someone is asks for one "Full name", never first name and last name.

**Provide:** the four values, validation messages from the server, and the submit handler. The API takes one `fullName`. Where a provider (KYC, a bank, a card issuer) needs a first and last name, the backend derives them from the full name; the app never splits it.

**Anatomy**
- Fields in order: **Full name**, Email, Phone number (a fixed "+234" prefix well, then the number), Password (with a Show/Hide control). Each is the Input pattern: a visible label above in `bodyStrong`, 48 tall, `inputBg`, 1px `borderStrong`, `radius-tile`. Gaps are 12 between fields (`space-md`) and 4 between a label, its field and its hint.
- Hints sit under the field in `caption` and `textSecondary`: "Use the name on your ID. You will need it to verify your identity." Hints are replaced by the error when there is one.
- One primary button, "Create account", full width, then the legal line in `caption`, centred.
- Keyboards and autofill: Full name `autoComplete="name"` with word capitalisation; Email `email-address`; Phone `phone-pad`; Password `newPassword` with the secure toggle.

**States**
- **Focus:** a 1.5px `tint` border on the field. **Filled:** value in `text`.
- **Error:** a `danger` border and a `caption` message in `danger` that names the cause and the fix: "Enter a full email address, like emma@example.com." The field keeps what was typed. Validate on blur and again on submit; never block typing.
- **Submitting:** the button shows its inline spinner at the same width, and the form is read-only.
- **Server error:** a banner above the form, for what no single field explains ("We couldn't create your account. Check your connection and try again.").

**Accessibility**
- Every field has a real label, linked to its input. Errors are linked with `aria-describedby` and announced. The Show control has the label "Show password" and toggles to "Hide password".

**Do**
- Ask once: "Full name". Show the same full name back in the Home greeting.

**Don't**
- Don't ask for first name and last name, middle name, or a title as separate fields, and don't rely on the placeholder as the label.
- Don't put a tab bar on this screen: the user is not signed in.
