# StepFlow

"How it works": an ordered sequence the user follows, so numbering is the right device here (it is a real sequence, not a list of features).

**Provide:** the steps in order, each with a short title and one line of explanation, and the route for the terms. Step 4 states the rate and the limit as the programme does ("You earn 20% of the trading fee, up to 5 times per friend."); both come from the server.

**Anatomy**
- A `surface` card with a `headline` title and, optionally, a "Referral terms" link in `primaryLight` on the right. On the Referral rules screen the link is left out, because that screen is the terms.
- A vertical list. Each step is a 24 numbered circle (a `primarySoft` wash over `surface`, a `primaryBorder` edge, the digit in `primaryLight`, tabular) joined to the next by a 1px `borderStrong` line, then the title in `bodyStrong` and the explanation in `caption`.
- Vertical rather than the reference's four across: at 393 a horizontal row leaves each step 70 wide, which forces the text under 11 pt or into four lines. Vertical keeps the step title at 13.

**States**
- Static. It does not animate. If the rate or limit is unknown, step 4 reads "You earn a share of the trading fee".

**Accessibility**
- It is an ordered list (`ol`), so a screen reader says "list, 4 items" and "1 of 4". The digit circles are decorative and hidden from it, so the number is not read twice.

**Do**
- Keep each title to two or three words, a verb or a short noun phrase.
- Show the rate and any limits ("on eligible trades") exactly as the programme terms define them.

**Don't**
- Don't number things that aren't a sequence, and don't use arrows between steps: the order is the numbering.
