# WatchStar

The toggle that adds a coin to, or removes it from, the user's watchlist. It lives in the last column of the Markets table and on the coin screen.

**Provide:** whether the coin is watched, the coin's name for the label, and a handler that returns the new state.

**Anatomy**
- A star icon, 18pt in table rows and 22pt on a coin screen, inside a 44×44 hit area (`touch-target`). The visual is small; the target is not.
- **Off:** an outline star in `textSecondary` (7.3:1 on `surface` in light mode; marks need 3:1).
- **On:** a filled star in `tint`: 9.7:1 in dark mode and 5.0:1 in light. It is the only gold in the row, so it reads as "mine".

**Behaviour**
- It is a toggle: `accessibilityRole="button"` with `accessibilityState.checked` (web: `aria-pressed`). The label names the action and the coin, "Add Bitcoin to watchlist", and flips to "Remove Bitcoin from watchlist" when on.
- The change applies at once (optimistic, a light haptic) and rolls back with a toast ("Couldn't update your watchlist. Try again.") if the request fails. A toast confirms the first add only: "Added to watchlist".
- With reduce motion, no scale pop; the fill swaps instantly.
- Tapping the star never opens the coin: the row's tap target excludes it.

**Don't**
- Don't use the star for anything else (favourites, ratings, rewards).
- Don't colour it green or red: gold is "mine", not a market move.
