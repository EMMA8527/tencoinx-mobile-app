# ActionTile

One money action, shown as a gold icon ring over a label; five of them sit in one row under the hero card.

**Provide:** the lucide icon, the label, the route, and an optional disabled reason.

- Tile: `surface`, 1px `border`, `radius-tile`, 64 tall (`size-tile`). The five tiles share the row equally, with an 8 gap (`gap-row`).
- Ring: 32 (`size-icon-ring`), a 1.5px `tint` stroke with an 18pt `tint` icon. Use `tint`, not `primary`: in light mode primary is 2.0:1 on white.
- The label is `bodyStrong` in `text`, one word: Buy, Sell, Send, Receive, Convert.
- Icons: Plus, Minus, Send, Download, ArrowLeftRight.
- Pressed: scale 0.97 with a light haptic.
- Disabled: 40% opacity. It stays tappable and shows a toast with the reason ("Selling crypto is not available yet"). Never hide a tile silently.
