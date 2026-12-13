# ChoiceTile

One option in a group where exactly one must be chosen: the card network and the card type. It is a tile rather than a chip because it carries a label and, often, a line of explanation.

**Provide:** the label, whether it is selected, an optional description, an optional icon, and, if the option is unavailable, the reason.

**Anatomy**
- `surface`, a 1px `border`, `radius-card`, `pad-card` (12), at least 56 tall (the whole tile is the hit area, so it is always over 44). Left to right: an optional 32 icon well (`surfaceLight`, `textSecondary` icon), the label in `bodyStrong` with an optional line under it, and a 20 radio mark on the right.
- **Network tiles** go two to a row with an 8 gap (about 176 wide at 393): label and mark only, since the network's logo is the issuer's artwork, not ours (see PaymentCard). **Type tiles** are full-width rows with an icon and a description in `body` (13), so "Online payments only" is read at 13.

**States** (the same recipe as the FilterChip's "on")
- **Unselected:** as above; an empty ring in `borderStrong`.
- **Selected:** a `primarySoft` wash layered over `surface`, a `primaryBorder` edge, a `primaryLight` label and a `tint` icon and check inside the ring. Never a solid gold fill: the one gold fill on a screen is its primary action. `primaryLight` on that wash is 10.2:1 in dark mode and 4.55:1 in light.
- **Disabled, with a reason:** the label, icon and ring drop to 40%, and the reason sits under the label at full strength in `caption` and `textSecondary`, because it is information, not decoration. The reason is neutral and says what is true ("Not available for USD cards"), never "You can't". The tile stays focusable so a screen reader can reach it and hear the reason, which is linked with `aria-describedby`.
- **Pressed:** scale 0.97 and a light haptic. **Focus:** the 2px `tint` ring.
- **Loading:** the row's skeleton keeps the same two-column grid. **Error:** none; a failed choice is shown under the group in `danger` `caption`.

**Behaviour:** choosing a tile selects it and clears the others at once. A disabled tile that gets tapped shows its reason in a toast. When another choice (the currency) makes the selected tile unavailable, the selection moves to the first available tile and a status message says so.

**Accessibility:** the group is a `radiogroup` with a label ("Card network"), each tile a `radio` with `aria-checked`, and a disabled one `aria-disabled` with its reason as the description. Arrow keys move the selection on web.

**Do:** keep labels to one or two words in sentence case.
**Don't:** use it for a list of more than six options (use a picker sheet), for navigation, or to show a state the user cannot change.
