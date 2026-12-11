# ReferEarnScreen

Invite friends and earn a share of their trading fees. **Designed only: Refer & Earn has no backend yet (D-013).** Commission, a referral wallet and payouts move money, so it needs a product spec (rate, eligibility, payout rules, abuse limits) before it is built. The CTO has accepted the screen as a design, not as work to build.

**Primary action:** "Share invitation", the one gold-filled button on the screen.

**Components:** ScreenBar (back, title, an info button for the programme terms), a one-sentence intro, ReferralCodeCard, StatStrip, StepFlow, ReferralWalletCard (the gold-bordered one figure, pinned at the end), and the TabBar. This is a pushed screen reached from Profile and a Home banner, so no tab is active.

**Behaviour**
- Copy a code or link: the icon becomes a check and "Copied" is announced.
- Share opens the system share sheet with a message naming TenCoinX and the link. The QR button opens a sheet with the code as a QR image.
- The wallet card opens the withdrawal flow (not built).

**States**
- **No referrals yet** (second phone): real zeros and "Nothing to withdraw yet". The code is still there, so the first invite is one tap away.
- **Loading:** skeleton fields and strip; Share disabled. **Error:** an ErrorBanner replaces the code card with Retry; the rest stays.
- **Offline:** the code and link still copy from cache; Share works; stats show the cached numbers.
- **Programme paused or the user not eligible (KYC):** a NoticeCard above the code says why, and Share is disabled with that reason.

**Data each screen needs** (none of this exists today)
- A referral code per user, a link, and the commission rate for that user.
- Referral counts: friends invited (sign-ups from the code), active referrals (those who have traded), total earned, and pending (earned, not yet released).
- A referral wallet: a balance, the withdrawal flow, and the ledger entries behind it (**money: needs a CTO and product decision, and a ledger design**).
- Attribution at sign-up (the code is captured), and fraud and self-referral rules.
- Programme terms content.
