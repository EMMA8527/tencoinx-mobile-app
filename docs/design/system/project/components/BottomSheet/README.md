# BottomSheet

A short task layered over the current screen: a picker, a confirmation, or PIN entry.

**Provide:** a title, the content, and one primary action. Dismissal is a swipe down, the scrim, or a Cancel text button.

- `surface` with `radius-sheet` top corners and a 36×4 grabber in `border`, over an `overlay` scrim.
- It slides up in 250 ms; with reduce motion it fades in.
- A money confirmation shows exactly what will move: recipient, amount, fee and total. The button names the total.
- Focus moves into the sheet when it opens and returns to the trigger when it closes.
