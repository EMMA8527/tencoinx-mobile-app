# CreateAccountForm

The sign-up form, built from the CEO's reference (`references/ceo-2026-12-11/signup.jpg`) with one change: **one Full name field** in place of First name, Middle name and Last name (D-013). Every form in the app that asks who someone is asks for one "Full name".

**Provide:** the six values and two agreements, field errors from the server, and the submit handler. The API takes one `fullName`. Where a provider (KYC, a bank, a card issuer) needs name parts, the backend takes them from the verified identity record; the app never splits the name.

**Anatomy, top to bottom (as in the reference)**
1. **Full name** \* with a person icon. Placeholder "Enter your full name". Hint: "As it appears on your ID. You need it to verify your identity."
2. **Phone number** \* with a country button (flag, "+234", a chevron) then a divider, a phone icon and the number. The country button opens the country sheet; Nigeria is the default.
3. **Email address** \* with a mail icon.
4. **Invitation code** (Optional) with a ticket icon. Prefilled when the app is opened from an invite link.
5. **Password** \* with a lock icon and an eye button. Hint: "8 or more characters, with a letter and a number." (the server rule).
6. **Confirm password** \* with a lock icon and an eye button.
7. Two agreement checkboxes, each required: "I agree to the TENCOINX **Terms and Conditions**" and "I agree to the TENCOINX **Privacy Policy**". The document names are underlined links in `primaryLight` that open the document in a sheet without losing what was typed.
8. One primary button, **Continue** with a trailing arrow, full width.
9. "Already have an account? **Log in**", centred.

**Field pattern**
- Label above in `bodyStrong`; a required field ends in a `danger` asterisk; the optional field says "(Optional)" in `textSecondary`. The asterisk is decoration: the input carries `required`.
- Field: 48 tall, `inputBg`, 1px `borderStrong`, `radius-tile`; an 18 pt leading icon in `textSecondary`, 12 from the left edge; the value in `body`; placeholder in `textMuted`.
- Eye button: 18 pt eye-off icon, a 44 pt hit area, label "Show password" (then "Hide password").
- Checkbox: 20 pt box, `radius` 6, 1.5px `borderStrong`; checked fills with `tint` and shows the check in `onPrimary`. The whole row is the hit area (at least 44 tall).
- Gaps: 12 between fields, 4 between a label, its field and its hint.

**States**
- **Empty:** Continue is dimmed (`aria-disabled`) until every required field has a value and both boxes are ticked. It still responds to a press by listing what is missing.
- **Focus:** a 1.5px `tint` border.
- **Error:** a `danger` border and a `caption` message under the field that names the fix ("Passwords don't match. Type the same password again."). The field keeps what was typed. Validate on blur and on Continue; never block typing. An unticked agreement gets its message under the row.
- **Submitting:** the button shows its spinner at the same width; the form is read-only.
- **Server error:** a banner above the form for what no single field explains.

**Keyboards and autofill:** Full name `textContentType="name"`, word capitalisation; Phone `phone-pad`, `telephoneNumber`; Email `email-address`, no capitalisation; Invitation code upper case, no autocorrect; both passwords `newPassword`, secure entry.

**Accessibility:** every field has a real label linked to its input; errors are linked with `aria-describedby` and announced; the country button reads "Country code, Nigeria, plus 234. Change country".

**Don't**
- Don't ask for first, middle and last name as separate fields.
- Don't rely on the placeholder as the label.
- Don't put a tab bar on this screen: the user is not signed in.
