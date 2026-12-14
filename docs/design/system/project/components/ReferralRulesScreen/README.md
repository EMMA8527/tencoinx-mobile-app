# ReferralRulesScreen

What the programme is, in plain words: how it works, six key rules, the five-commission example and the one note that matters. Built from the CEO's reference (`references/ceo-2026-12-12/referral-rules.jpg`) in our night vault, not its purple, with every fact taken from the official programme policy. **Designed only: Refer & Earn has no backend yet; the rate, the limit and the rules come from the server.**

**Primary action:** none. This is a reading screen; the way back is the back button. The user's action, "Share invitation", is on the screen they came from.

**Components:** ScreenBar (back, "Referral rules", a support button), a one-line intro, StatStrip (facts variant), StepFlow, a card of rule rows, CommissionTrack, a note, and a fine-print paragraph. A pushed screen, so no tab bar and no gold border: it carries no money figure of its own.

**Top to bottom (the reference's order)**
1. **Title, support and the one-line intro:** "Understand how Refer & earn works, what you earn and the conditions that apply."
2. **Facts strip:** Commission rate 20%, Commissions per friend 5, Friends you can invite: No limit.
3. **How it works.** StepFlow, four steps: Share your link; A friend joins ("They sign up with your code and verify their identity."); They trade ("Their eligible trades count."); You earn 20% ("You earn 20% of the trading fee, up to 5 times per friend."). Vertical, not four across (see StepFlow).
4. **Key referral rules.** Six rows: an icon well, a title in `bodyStrong`, and one sentence in `body` (13, so the rule is read at the floor). Commission rate ("20%"), Commission limit ("5 times"), Friends you can invite ("No limit") each carry a gold value chip (`primarySoft` wash over `surface`, `primaryBorder`, `primaryLight`, `bodyStrong`; the same recipe as a selected filter chip, 4.55:1 in light). Eligibility, Earnings and Withdrawal have no chip.
5. **Commission example, for each friend you refer.** CommissionTrack: five gold steps at 20%, then a locked "6th and after: No commission", and the policy's worked example as an illustration.
6. **Important.** A note with an info icon: "You earn 20% on the first 5 eligible commissions from each friend. After the 5th, that friend no longer earns you commission. Your friend can keep using TENCOINX as normal."
7. **Fine print.** "Taking part doesn't guarantee referral income. You earn commission only when a friend's eligible trades generate trading fees and the programme conditions are met. Cancelled, reversed or duplicate trades don't count." (Policy 13 and 8.2.)

**Corrections to the reference, taken from the policy**
- It says "up to 5 times per friend", never "up to 5 times" alone: the limit is per referred friend (3.2, 3.3). The reference's "(Up to 5 Times)" under "You Earn 20%" is the same statement made ambiguous.
- Commission is **20% of the trading fee**, not of the trade (3.1). The Commission rate row says so.
- "Commissions are automatically credited to your Referral Wallet" becomes "recorded in your referral wallet and become available to withdraw once they clear": the policy credits commissions "according to the applicable settlement and validation requirements" (7.2). **When pending becomes available is an open point.**
- "Withdraw to your Fiat or Crypto wallet" becomes "with the methods TENCOINX supports; limits, a minimum and fees may apply". The policy (7.3) does not say fiat or crypto. **Which currency the wallet is held in, and the minimum, are open.**
- The reference's green check circles on the last three rules say nothing the text does not, so they are dropped. The policy line that taking part does not guarantee income, which the reference lacks, is added.

**Departures from the reference:** sentence case; no logo, 3D art, coin or shield artwork; no purple or glow; the steps are a vertical list; the five-step track is drawn at 393 with the sixth step set apart by a hairline and a lock.

**Behaviour:** static and scrollable. It opens from the Rules segment, and from "Referral terms" if the terms link is shown elsewhere. Nothing on it is a control except the back and support buttons.

**States:** the content is static, so loading is the page's text with the three facts as skeleton blocks until the server returns the rate and limit; if it cannot, the screen falls back to rule text without figures ("A share of the trading fee", "A limited number of commissions per friend") and an ErrorBanner with Retry, rather than showing a number it does not know. **Offline:** the last loaded rules stay. **Empty:** not applicable.

**Accessibility:** one `h2` per card in order; the steps and the track are ordered lists; the value chips are text, not controls; the gold values pass 4.5:1 in both themes; all rule text is 13 pt.

**Data the screen needs** (none exists today): the commission rate and the per-friend limit from the server; the programme wording, versioned, with the terms link (policy 11 says any amendment is announced through official channels).
