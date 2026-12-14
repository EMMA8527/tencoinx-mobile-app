# ReferralListScreen

Every friend the user has referred, with their commission progress, filtered and paged. It opens from "View all" in the Commission progress section of Refer & earn. **Designed only: Refer & Earn has no backend yet.** There is no CEO reference for it; it is the full list behind the home screen's three rows.

**Primary action:** none. The screen is for reading and filtering, and there is no money figure on it.

**Components:** ScreenBar (back, "My referrals", a one-line subtitle, a support button), FilterChip radiogroup (All, Active, Completed), a "Showing 7 of 12" caption, CommissionProgress rows in one list, and a "Show more" row. A pushed screen, so no tab bar.

**Behaviour**
- **Filters:** All, Active and Completed. A friend who is **Not verified yet** appears under **All** only: they are neither active nor completed. Choosing a chip re-queries the list from the top and announces the result ("Active, 8 friends"); the chips stay live while the list loads. One chip is always on.
- **Paging:** 20 at a time, newest first (by joined date), with a "Showing 7 of 12" caption that updates, and a "Show more" row at the end that appends the next page (cursor-based). The row shows its spinner while it loads. If a page fails, an inline Retry sits in the row; the rows already there stay.
- The rows are informational (see CommissionProgress): masked handle, joined date, "3 of 5" with its bar, and the status.
- A friend's name, phone and email are never shown. The referrer sees only the masked handle.

**States**
- **Phones shown:** dark (All); light (Active); dark with no referrals yet; dark with a filter that has no matches ("No completed referrals yet", with what completes a friend); dark loading.
- **No referrals yet:** an EmptyState, "No friends yet", with one line on what happens. No second button: sharing is on the Refer & earn screen, one back-tap away. The chips stay, so the screen does not change shape when the first friend arrives.
- **A filter with no matches:** an EmptyState inside the card naming the cause.
- **Loading:** six skeleton rows in the same layout; the chips stay live.
- **Error:** an ErrorBanner under the chips with Retry; the cached rows stay below it.
- **Offline:** the slim offline banner; the cached list shows with its time; Show more is disabled with "You're offline."

**Accessibility:** the filters are a `radiogroup` (each a `radio`); the list is a list with a label; the count caption is a polite live region.

**Open points:** what makes a friend "active" (see ReferEarnScreen). The completed count and the active count (8 here, matching the home screen) come from the server so the caption is exact.

**Data the screen needs** (none exists today): a paged referral list (cursor) with a status filter: a masked handle, the joined date, the commission counter (0 to 5), the status, and the total for the current filter.
