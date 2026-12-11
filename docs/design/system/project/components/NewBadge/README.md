# NewBadge

Marks a coin listed recently. In the CEO's references it is a blue pill; here it is gold-toned, because blue is not in our palette and gold is the colour of things worth looking at.

**Provide:** nothing but the coin's listing time: show the badge while the coin is under 7 days old (the threshold is a product call, see the data list in DESIGN.md).

**Anatomy**
- 14 tall, `radius-full`, a `primarySoft` wash layered over `surface`, a 1px `primaryBorder` edge, and the word NEW in `primaryLight`, 10pt bold, uppercase, 0.4 tracking. 4.6:1 in light mode and 10:1 in dark.
- It sits after the ticker on the coin's second line, never in its own column, so it costs no row width. On a screen title it sits after the title.
- LIVE (green fill) and NEW are the only uppercase labels besides the tab bar.

**States**
- Static. It does not pulse, and it disappears when the coin ages out.

**Accessibility**
- The badge is read as part of the row: "Echelon Prime, new, listed 2 hours ago". It is not a separate focus stop.
- It never carries meaning alone: the "Listed" column says when.

**Do**
- Put it on a `surface`, so the contrast numbers above hold.

**Don't**
- Don't use blue or purple, and don't use a solid gold fill: ten solid gold chips in a table would out-shout the single gold fill the screen is allowed.
