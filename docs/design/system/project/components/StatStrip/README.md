# StatStrip

Four numbers in a row that summarise a programme: friends invited, active referrals, total earned and pending. Used on Refer & Earn; it is generic enough for any short set of related figures. A **three-cell facts variant** (`statstrip--facts`) states the programme's terms at a glance, under the headline on Refer & earn and on Referral rules: commission rate, commissions per friend, and how many friends you can invite.

**Provide:** four (or, for facts, three) label and value pairs. Money values are strings already formatted with the currency symbol; counts are integers. **For the facts, the rate (20%), the limit (5) and the friends rule are read from the server; the design never hard-codes them.**

**Anatomy**
- One `surface` card, `radius-card`, four equal cells divided by hairline `border` rules. Each cell is left-aligned: a 16pt neutral icon in `textSecondary`, the value in `figure` (15, tabular), the label in `caption` in `textSecondary`, wrapping to two lines.
- Icons are neutral. Pending is not drawn in `warning` here: it is a figure, not a status.
- Values never wrap; they truncate only as a last resort, and the type steps down first.

**States**
- **Zero:** the real zeros, "0" and "₦0.00". An empty programme is not an error.
- **Loading:** a skeleton block per value, labels stay (the facts variant shows the same).
- **Error:** an en dash for each value and a Retry in the section above, not four separate errors.
- **Facts cells** are the same cell: a 16 neutral icon (percent, layers, infinity), the value in `figure` ("20%", "5", "No limit"), the label in `caption` ("Commission rate", "Commissions per friend", "Friends you can invite"). Three cells share the width, so each label wraps to two lines at most. The reference puts the label above the value and draws coloured icon discs; ours keeps the StatStrip order (value, then label) and neutral icons.

**Accessibility**
- Each cell reads as "Total earned, 56,400 naira". The strip is a group labelled "Your referrals" (the facts strip: "Programme facts").

**Do**
- Keep the order from the front of the funnel (invited) to the money (earned, pending).

**Don't**
- Don't turn it into four tappable cards; if the numbers need drilling into, add a "View referrals" link below.
