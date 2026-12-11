# SegmentedControl

Switches between two to four peer views of the same list: the period on Gainers, Losers and New listings (24h, 7d, 30d, 1y), and the two tabs on Watchlist (My watchlist, Recently viewed).

**Provide:** the labels, the selected one, and a handler. Use `radiogroup` for a setting that re-queries the same list (period) and `tablist` when each segment is a different list under it (Watchlist).

**Anatomy**
- A track in `surface` with a 1px `border` and `radius-control` (10), 2 of padding. Segments share the width equally.
- Each segment is 32 tall (`size-chip`) with the label in `bodyStrong` (13), centred. Labels are lower case for periods ("24h", "7d", "30d", "1y") and sentence case for tabs.

**States**
- **Selected:** a `primarySoft` wash over `surface`, a `primaryBorder` edge and a `primaryLight` label (4.6:1 in light mode).
- **Unselected:** `textSecondary` label on the track (7.3:1 in light mode).
- **Pressed:** scale 0.97. **Focus:** the 2px `tint` ring. The selection moves with a 150 ms cross-fade, not a slide; with reduce motion it is instant.
- **Loading:** keep the control live. Only the list below shows a skeleton, so a slow period does not freeze the control.
- The visible segment is 32 tall and the hit area extends to 44 vertically; segments are never narrower than 44.

**Accessibility**
- Period: `radiogroup` labelled "Period", each segment a `radio` ("24 hours" as the accessible name, "24h" on screen).
- Tabs: `tablist`, each segment a `tab` with `selected`, controlling the list below.

**Do**
- Reset scroll to the top when the period changes, and keep the same sort.

**Don't**
- Don't use more than four segments, and don't colour a segment by what it shows (no red "Losers" tab): green and red mean a market move, never a selection.
