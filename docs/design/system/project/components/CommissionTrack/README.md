# CommissionTrack

The five-commission limit, drawn once so nobody has to read it: five gold steps, then a locked "6th and after: no commission". It is the "Commission example" on the Referral rules screen. **Designed only: Refer & Earn has no backend yet.**

**Provide:** the commission rate and the limit, from the server. The track draws the limit as the count of earned steps, so a limit other than five would change the track, not the screen's code. The example amounts ("$10.00 earns $2.00") are the programme policy's own illustration (3.1) and must be labelled as one.

**Anatomy**
- A `surface` card with a `headline` title "Commission example" and, under it, "For each friend you refer" in `caption`. The limit is per friend (policy 3.3), and the title says so.
- A row of six steps. The first five are a 28 circle filled with `tint` with a check in `onPrimary` (the same mark as the verified check: 9.5:1 in dark and 4.0:1 in light, a mark needs 3:1), joined by a 2 `primaryBorder` line. Under each circle the ordinal ("1st") in `bodyStrong` and "20%" in `caption`, `textSecondary`.
- The sixth step is set apart by a hairline: a 28 circle with a 1.5 `borderStrong` outline and a lock, "6th and after" in `bodyStrong` and "No commission" in `caption`. It has no line to it. A lock and words, not a colour, say the entitlement has ended.
- Under the track, one sentence on a worked example and that it is only an illustration.

**Behaviour:** static. It does not animate and it is not a control. It shows the rule, not the user's progress (that is the CommissionProgress bar on their dashboard).

**Accessibility:** an ordered list (`ol`) with a label that says the whole rule: "Commission per friend: 1st to 5th commission, 20% each; the 6th and after, no commission". The circles are decorative.

**Do:** say "up to 5 times per friend" in the copy around it. **Don't:** use it to show real earnings, or fill it in as a progress control: the dashboard bar does that.
