# StatStrip

Four numbers in a row that summarise a programme: friends invited, active referrals, total earned and pending. Used on Refer & Earn; it is generic enough for any short set of related figures.

**Provide:** four label and value pairs. Money values are strings already formatted with the currency symbol; counts are integers.

**Anatomy**
- One `surface` card, `radius-card`, four equal cells divided by hairline `border` rules. Each cell is left-aligned: a 16pt neutral icon in `textSecondary`, the value in `figure` (15, tabular), the label in `caption` in `textSecondary`, wrapping to two lines.
- Icons are neutral. Pending is not drawn in `warning` here: it is a figure, not a status.
- Values never wrap; they truncate only as a last resort, and the type steps down first.

**States**
- **Zero:** the real zeros, "0" and "₦0.00". An empty programme is not an error.
- **Loading:** a skeleton block per value, labels stay.
- **Error:** an en dash for each value and a Retry in the section above, not four separate errors.

**Accessibility**
- Each cell reads as "Total earned, 56,400 naira". The strip is a group labelled "Your referrals".

**Do**
- Keep the order from the front of the funnel (invited) to the money (earned, pending).

**Don't**
- Don't turn it into four tappable cards; if the numbers need drilling into, add a "View referrals" link below.
