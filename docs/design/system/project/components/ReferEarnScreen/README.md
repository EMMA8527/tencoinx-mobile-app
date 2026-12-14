# ReferEarnScreen

Invite friends and earn 20% of their trading fees, on the first 5 eligible commissions from each friend. Built from the CEO's reference (`references/ceo-2026-12-12/referral-home.jpg`) in our night vault, not its purple, and to the official programme policy (`docs-referral-programme.md`). **Designed only: Refer & Earn has no backend yet.** The rate, the limit, every amount and every status on it come from the server: nothing drawn here is a rule, and the figures are the reference's own examples.

**Primary action:** "Share invitation", the one gold-filled button on the screen. The screen's one gold border is the referral wallet card, pinned at the bottom.

**Components:** ScreenBar (back, "Refer & earn", a support button), the headline, StatStrip in its facts variant, SegmentedControl (My referrals, Rules), StatStrip (four figures), ReferralCodeCard, SectionHeader with "View all", CommissionProgress rows, and ReferralWalletCard in a pinned footer. A pushed screen, so no tab bar.

**Top to bottom (the reference's order)**
1. **Title and support.** "Refer & earn" with the headset button at the right ("Contact support", hit 44). The reference has the TENCOINX logo between the back arrow and the headset; a pushed screen has none here, as on every other pushed screen.
2. **Headline.** "Invite friends, earn 20%" in `display`, with "20%" in `primaryLight` (it is the programme's one figure), then "Earn 20% of your friends' trading fees on the first 5 eligible commissions from each friend." in `body`. This is the screen's one `display`, as on Create account; the money hero is the wallet card, in `title`. The 3D gift art, the coin and the purple glow of the reference are left out: gold-on-black illustration is for the promo card and empty states only.
3. **Facts strip.** Commission rate 20%, Commissions per friend 5, Friends you can invite: No limit.
4. **Segments.** "My referrals" and "Rules". Choosing Rules opens the Referral rules screen (pushed); going back returns here with My referrals selected.
5. **Four figures.** Friends invited, Active referrals, Total earned, Pending (the reference's four, as one StatStrip rather than four tiles: a quiet card, and the figures line up).
6. **Code and link.** The ReferralCodeCard: code with copy, link with copy, Share invitation, the QR button, then WhatsApp, Telegram, SMS and More.
7. **Commission progress.** A SectionHeader with "View all" (opens the list), then up to three CommissionProgress rows: a friend's masked handle, joined date, "3 of 5" with its bar, and a status: Active, Completed, or "Not verified yet" for a friend at 0 of 5 who has not finished identity verification.
8. **The referral wallet card**, pinned at the bottom, with the amount available to withdraw. Tapping it opens the ReferralWalletScreen.

**Departures from the reference**
- Sentence case throughout ("Refer & earn", "Share invitation", "Friends invited"), no logo in the bar, no purple, no glow, no gift art, a segmented control that follows our Segmented control recipe (gold wash, never a solid fill).
- "Multiple Referrals: Unlimited" becomes "Friends you can invite: No limit", and the StatStrip order is value, then label. "Max per Referral: 5 Commissions" is "Commissions per friend: 5".
- The reference shows full usernames ("User_004235"). Ours are **masked handles** ("@ch***ma") and never a full name.
- The reference's link field shows "https://tencoinx.com/ref/TX8246". We show "tencoinx.com/ref/TX8246" and copy and share the full link.
- The progress bar is five pips, not a continuous bar, and "Completed" is neutral rather than green (see CommissionProgress).

**Behaviour**
- Copy a code or link: the icon becomes a check and "Copied" is announced. Share opens the system share sheet with a message that names TenCoinX and carries the link. The QR button opens a sheet with the code as a QR image. Share targets open that app with the same message.
- "View all" opens ReferralListScreen. The wallet card opens ReferralWalletScreen. The Rules segment opens ReferralRulesScreen.
- A pull to refresh reloads everything. The figures update when a friend's trade earns a commission.

**States**
- **Phones shown:** dark; light; dark with no referrals yet; dark loading.
- **No referrals yet:** real zeros ("0", "₦0.00"), the code and link still there so the first invite is one tap, an EmptyState in place of the list ("No friends yet", one line on what happens; no second button, because Share invitation is the action), and the wallet card at "₦0.00, Nothing to withdraw yet".
- **Loading:** the headline and labels stay; the facts, the four figures, the code and link, the rows and the wallet amount are skeletons in the same layout. Share is disabled until the code exists.
- **Error:** an ErrorBanner under the segments ("Your referrals didn't load. Check your connection, then try again.") with Retry; the last known figures stay below it. If the code itself fails, the banner replaces the code card; Share stays disabled. A partial failure (for example only the progress list) puts the note in that section only.
- **Offline:** the slim offline banner under the title. The code and link still copy from cache and Share works; the figures show their last values with their time. The wallet card still opens, and Withdraw there is disabled with "You're offline."
- **Programme paused, or the user not eligible:** a NoticeCard above the code says why, and Share is disabled with that reason.
- **Reduced motion:** nothing animates here apart from the copy tick and the skeleton shimmer, which stops.

**Open points (the CTO decides; the design does not)**
1. Which currency the referral wallet is held in (naira, dollars or the coin). The screen shows naira because the reference does.
2. What makes a referral "active" (a first eligible trade? any trade in a period?).
3. When pending becomes available (policy 6.4 and 7.2 say "settlement and validation").
4. The minimum withdrawal.
5. The facts strip and the Rules say "No limit" on friends, as the CEO's reference does. **The policy is silent on a cap on the number of friends** (3.3 only limits commissions per friend), so this is the CEO's statement, not the policy's. It must come from the server.

**Data the screen needs** (none exists today)
- A referral code, a link and the commission rate and limit for the user.
- Counts: friends invited (attributed sign-ups), active referrals, total earned, pending.
- Per friend: a masked handle, the joined date, the commission counter (0 to 5) and a status (`active`, `completed`, `unverified`), paged.
- The referral wallet's available balance and its currency.
- Attribution of the code at sign-up and the fraud and self-referral rules (policy 4 and 10). Programme terms.
