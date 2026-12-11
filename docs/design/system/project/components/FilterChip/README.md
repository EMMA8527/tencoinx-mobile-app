# FilterChip

A pill that narrows a list in place: "All coins", "Gainers", "Losers", "New", "Watchlist" above the Markets table.

**Provide:** a label, an optional lucide icon, whether it is on, and a handler. A row of chips is either single-choice (`radiogroup`, one chip always on) or multi-select (each chip a toggle button with `aria-pressed`).

**Anatomy**
- A pill 32 tall (`size-chip`), `radius-full`, a 1px `border` and a `surface` fill. 10 on the icon side and 12 on the other, a 16pt icon, a 4 gap, then the label in `bodyStrong` (13).
- The icon is optional. Use one only where it helps scanning (a trend arrow for Gainers, a star for Watchlist); "All coins" gets the grid because a row where only some chips have icons looks broken.
- The row scrolls horizontally with the last chip peeking and a fade at the right edge. Never wrap chips onto a second line.

**States**
- **Default:** `surface` fill, `border` edge, `text` label, `textSecondary` icon.
- **On:** a `primarySoft` wash layered over `surface`, a `primaryBorder` edge, `primaryLight` label and `tint` icon. The wash is layered over `surface` on purpose: straight over `background` in light mode `primaryLight` is 4.2:1, over `surface` it is 4.6:1 (AA).
- **Pressed:** scale 0.97 and a light haptic. **Focus:** the 2px `tint` ring. **Disabled:** 40% opacity, and say why nearby if it matters.
- The visible chip is 32 tall; the hit area extends to 44 top and bottom (`hitSlop`), and neighbouring chips are 8 apart so hit areas never overlap sideways.

**Accessibility**
- Single-choice: the row is a `radiogroup` with a label ("Filter coins"), and each chip is a `radio` with `accessibilityState.checked`. Multi-select: each chip is a button with `accessibilityState.selected`.
- Changing the chip announces the result: "Gainers, 24 coins".

**Do**
- Keep labels to one or two words in sentence case.
- Keep the first chip as the "everything" reset.

**Don't**
- Don't fill the chip solid gold: the one gold fill on a screen is its primary action (or the Pay disc).
- Don't use a chip to navigate to another screen; use a row or a link.
