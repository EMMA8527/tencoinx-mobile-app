# CommissionProgress

How far each friend has taken the user's commission, on a scale of five. It is the heart of the referral dashboard (policy 6.5): "3 of 5" for one friend, "5 of 5" for another, "0 of 5" for someone who has not started. **Designed only: Refer & Earn has no backend yet.** Two parts: the **bar** and the **row** that carries it.

**Provide:** per friend, a masked handle, the joined date, the commission count (0 to 5, from the server's commission counter), and a status: `active`, `completed` or `unverified`. The server sends the status; the app never infers it from the count.

**The bar**
- Five equal pips, 6 tall and 3 apart, one for each commission the friend can earn. A pip is **on** once that commission is earned. Five pips rather than a continuous bar, because the limit is five events and each one counts: 3 of 5 reads at a glance, and the same five steps are on the Referral rules screen.
- On: `tint` (gold; `primary` is 2.0:1 on white in light mode, `tint` passes 3:1). Off: `borderStrong` at 45% opacity, which stays visibly empty on both surfaces. Beside it "3 of 5" in `captionStrong`, tabular. The number carries the meaning, so the bar never has to be read by colour.
- **Completed** (5 of 5): the pips turn `textMuted` (4.8:1 on `surface` in dark, 5.0:1 in light; a mark needs 3:1), not green or gold. A completed friend has nothing more to earn, so the colour goes quiet: gold stays for friends who are still earning.
- A `progressbar` with `aria-valuenow`, `aria-valuemax` 5 and `aria-valuetext` "3 of 5 commissions". The visible "3 of 5" is hidden from a screen reader so it is not read twice.

**The row**
- A 32 `surfaceLight` well with a person icon, then the **masked handle** (`bodyStrong`, "@ch***ma") over "Joined 12 Dec" (`caption`, `textSecondary`), then the status chip at the right; the bar takes its own line under the handle, full width of the text column. The reference put everything in one line; the second line gives the bar 150 pt instead of 80 and keeps every label at its size.
- **A friend is never shown by full name.** The handle is masked by the server (first two and last two letters, "@ch***ma"), so the app never receives the full username of a friend. The referrer sees no phone, email or real name.
- Rows live in one `surface` list (`radius-card`) with hairline separators inset 56, like ListRow. They are informational and do not navigate: no chevron, no pressed state. (A per-friend ledger detail is possible later.)
- The joined date reads "12 Dec" in the current year and "12 Dec 2025" for an earlier one; its accessible label gives the whole date.

**Status chip** (same shape as StatusChip, `captionStrong`)
- **Active**: `success` on `successSoft`. The friend is earning you commission.
- **Completed**: neutral (`surfaceLight`, `text`) with a check: the five commissions are earned and the entitlement has expired (policy 3.2). A word and an icon, not colour alone.
- **Not verified yet**: `warning` on `primarySoft`, with a clock. A friend who joined but has not finished identity verification (policy 1) cannot earn you commission yet, so the bar is at 0 of 5 and the chip says why. Nothing the referrer can do speeds it up, so the row is not a button.
- **What makes a friend "active"** (for example a first eligible trade) is an open point for the CTO. The design shows the three statuses the CEO's reference and the policy imply; if the programme needs another ("Verified, no trades yet"), it is one more chip.

**States**
- **Loading:** skeleton rows in the same layout, a well, two lines, a chip, a bar.
- **Empty:** not drawn here: the section shows an EmptyState (see ReferEarnScreen).
- **Error:** an ErrorBanner above the cached rows with Retry; if there are none, the banner replaces the list.

**Do:** keep the order newest first. **Don't:** colour a friend's row by status, show a full name, or draw a bar as a percentage: it is five commissions, not 60%.
