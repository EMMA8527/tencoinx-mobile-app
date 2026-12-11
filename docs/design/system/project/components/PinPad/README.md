# PinPad

The custom keypad for the transaction PIN and PIN sign-in.

**Provide:** the number of digits (4), a submit handler, the attempts left and the lockout time from the server, and whether biometrics are available.

- Four dots: 14 rings in `borderStrong`, filled `primary` as digits are entered.
- A 3×4 grid of 64 circular keys in `surfaceLight`, with digits in `title` weight. Biometrics sit bottom left and delete bottom right, each with a label.
- A wrong PIN shakes the dots with an error haptic and shows the attempts left in `danger` `caption`. A lockout states when it ends ("Try again at 14:30").
- Never log, store or echo the digits. Clear them after each submit.
