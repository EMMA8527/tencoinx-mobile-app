# ChangePill

A price or balance movement over a period.

**Provide:** a signed change as a decimal string (never a float), and the period it covers.

- The pill form sits beside a hero figure: `successSoft` with `success` text, or `dangerSoft` with `danger` text, in `captionStrong` with tabular numerals.
- The bare form (text only) goes in cards and split rows.
- Always show ▲ or ▼. Colour is never the only signal, and the accessible label says "up" or "down".
- Zero shows as "0.00%" in `textSecondary`, with no arrow.
- **Put the pill on `surface`.** In light mode `success` on `successSoft` over `background` is 4.3:1 and `danger` on `dangerSoft` is 4.2:1, both under AA at 11pt; over `surface` they are 4.7 and 4.6.
- **In a table row** (CoinTable) the pill carries a signed figure instead of an arrow, "+1.41%" or "−0.02%" with a true minus: the sign is the non-colour cue and a ▲ would cost 10pt of width per row.
