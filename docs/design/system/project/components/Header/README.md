# Header

The home screen's top row: who is signed in, whether they are verified, and two utility buttons. Matches the reference (D-013).

**Provide:** the user's **full name**, their username (or none yet), the KYC state (`verified`, `review` or `unverified`), the unread notification count, and handlers for the theme toggle, notifications, copy and the KYC route.

**Anatomy**
- Avatar, then three lines, then two icon buttons.
  1. "Welcome back," in `caption` and `textSecondary`.
  2. The **full name** ("Emma Paul") in `headline`, directly followed by the verified mark: a 16pt BadgeCheck icon, filled with `tint`, the check inside it in `onPrimary`. It is an icon only, with no "Verified" text. It is a `role="img"` named "Verified". The name truncates with an ellipsis before it pushes the mark off the row; the mark never shrinks.
  3. `@emmapaul` in `caption` and `textSecondary`, followed by a 12pt copy icon. **The whole line is one pressable** (`accessibilityRole="button"`, label "Copy username @emmapaul") with `hitSlop` to 44 pt, so the tap target is the line, not the icon.
- Never show a first name on its own, and never first and last name as two fields or two styles. The API returns one full name.
- The avatar is 36 (`size-avatar`), `surfaceLight` with a `primaryBorder` ring and the first letter of the full name in `primaryLight`.
- **Right side: only the theme toggle and the bell.** The hide-balances eye is not in the header; it lives on the HeroCard beside "Total balance". Each button is drawn at 36 (`size-header-button`) with `radius-control`, and hit at 44 (`touch-target`) with `hitSlop`. Labels say what they do: "Switch to light theme", "Notifications, 3 unread". The badge is a `primary` circle with `onPrimary` digits (10 pt); above 99 it shows "99+".
- Don't add a third icon button; move extra actions into Profile.

**States**
- **Verified:** the filled gold check after the name. Contrast: the check is `onPrimary` on `tint`, 9.5:1 in dark mode and 4.0:1 in light (a mark needs 3:1).
- **Under review:** the check is replaced by an "Under review" pill: `warning` text on a `primarySoft` wash over `surface`, a `primaryBorder` edge, 18 tall.
- **Unverified:** the check is replaced by a "Verify identity" pill with a chevron that opens KYC. Same shape, `text` label, a `borderStrong` edge.
- **No username yet** (a new account before the server has generated one): line 3 is hidden and the header shows two lines. Never show "@" alone or a placeholder.
- **Copied:** the copy icon becomes a tick in `primaryLight`, the label changes to "Username copied" and is announced as a status, and a light haptic fires. After 2 s it reverts. With reduce motion the swap is instant. The clipboard holds "@emmapaul" (the "@" included).
- **Long names:** the name ellipsises on one line; the mark and the buttons stay.

**Don't:** show "Welcome back, Emma" with the first name only, put a "Verified" word next to the check, or add a hide-balances button here.
