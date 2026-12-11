# ListRow

One item in a grouped list: a transaction, a setting, a recipient.

**Provide:** an icon, a title, a subtitle, and optionally an amount with a status or a trailing chevron.

- 56 tall (`size-row-list`), inside a `surface` group with `radius-card` and `pad-card` side padding. Hairline separators are inset 56 from the left, so they line up after the icon.
- A 32 `surfaceLight` icon well holds the icon in `textSecondary`. The title is `bodyStrong`; the subtitle is `caption` in `textSecondary`.
- Amounts: credits are `success` with "+", debits are `text`. Both are `figure` and tabular. The StatusChip sits under the amount.
- Mask account numbers to their last four digits.
