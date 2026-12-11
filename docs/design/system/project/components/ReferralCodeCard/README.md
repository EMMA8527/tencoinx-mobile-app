# ReferralCodeCard

Everything the user needs to invite a friend, in one card: their code, their link, the one Share button, a QR code, and quick share targets. **Designed only: Refer & Earn has no backend yet (D-013).**

**Provide:** the referral code and the link (both from the server), and handlers for copy, the system share sheet, the QR sheet, and each share target.

**Anatomy**
- A `surface` card (`pad-card` 12, `radius-card`), top to bottom: the code row, the link row, the action row, the share targets.
- **Code and link** are read-only copy fields: 40 tall, `inputBg`, a 1px `borderStrong` edge, `radius-tile`. The code is `figure` with 1pt tracking so TX8246 reads as characters; the link is `body` and truncates with an ellipsis in the middle of the path, never at the host. Each has a 44×44 copy button inside the field.
- **Share invitation** is the screen's one primary action: a gold button 48 tall with the share icon. Beside it a secondary 48×48 icon button shows the QR code in a sheet.
- **Share targets**: WhatsApp, Telegram, SMS and More, each a 36 `surfaceLight` well with a `caption` label and a 44 minimum target. The wells use neutral lucide icons (message, send, message-square, ellipsis): brand logos and their brand colours are not part of the palette and not in lucide. The labels say which app.

**States**
- **Copied:** the copy icon becomes a check in `success`, "Copied" is announced as a status, and a light haptic fires. It reverts after 2 s. With reduce motion the swap is instant.
- **Loading:** two skeleton fields; Share is disabled until the code exists.
- **Error:** "We couldn't load your code. Check your connection and try again." with Retry in place of the fields.
- **Share cancelled:** nothing happens. No toast.

**Accessibility**
- Copy buttons say what they copy: "Copy referral code", "Copy referral link". The Share button's name is its visible label. The QR button is "Show QR code".
- The code is read character by character ("T X 8 2 4 6") via `accessibilityLabel`.

**Do**
- Share a message that names TenCoinX and carries the link; let the system sheet add the rest.

**Don't**
- Don't put the code in a share target's URL without the link's tracking path, and don't colour share targets by brand.
- Don't show a second gold-filled button.
