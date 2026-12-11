# TransactionShortcuts

Five status filters into the transaction history, at the end of Home: All, Pending, In process, Successful, Failed. Each opens History with that status already applied.

**Provide:** the five statuses (fixed order), and optionally a count for each: the number of Pending, In process and Failed transactions.

**Anatomy**
- Five equal tiles with an 8 gap, 56 tall, `surface`, 1px `border`, `radius-tile`. An 18pt icon over a one-word label.
- **Icons are neutral**: `textSecondary` for all five. The reference colours each icon; we don't, because colour here would mean nothing the label doesn't already say. Colour appears only where it carries meaning: a **count badge** on Pending and In process (`warning` on a `primarySoft` wash) and on Failed (`danger` on `dangerSoft`). Successful never gets a badge, since there is nothing to act on.
- Labels are `captionStrong` (11), the one place 11 pt carries a navigation label. They are single words of up to 10 characters, and "In process" and "Successful" do not fit at 13 in a fifth of the row. They are repeated in full in the accessible label.
- Icons: List (All), Hourglass (Pending), RefreshCw (In process), CircleCheck (Successful), CircleX (Failed).

**States**
- Default, pressed (scale 0.97), and focus. When History is open with a status applied, the matching tile in this row is not highlighted (the row is only on Home).
- **No counts:** the badges are simply omitted. Counts are an enhancement; the row works without them.
- **Loading:** the five tiles are drawn at once; only the badges wait.

**Accessibility**
- Each tile reads "Pending, 2". The row is a navigation landmark, "Transactions by status".
- Touch: 56 tall by about 66 wide, over the 44 minimum.

**Do**
- Keep the order. It runs from everything, through what's waiting, to the outcomes.

**Don't**
- Don't colour the icons per status, and don't add a sixth tile; "Cancelled" is part of Failed here.
