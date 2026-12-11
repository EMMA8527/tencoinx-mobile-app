# Button

The action a person takes on a screen, in three weights.

**Provide:** a label that says exactly what happens ("Send ₦5,000", "Confirm sale"), a handler, and the loading and disabled flags.

- **Primary:** a `primary` fill with an `onPrimary` label (`bodyStrong`), 48 tall (`size-control`), `radius-tile` (12), full width at the bottom of the screen. Pressed, it uses `primaryLight` in dark mode. One per screen.
- **Secondary:** transparent, with a 1px `borderStrong` edge and a `text` label.
- **Text:** a `primaryLight` label only, for small inline actions.
- **Loading:** an inline spinner replaces the label at the same width, with `aria-busy` set. The button can't be pressed again while loading, because money actions must not double-submit.
- **Disabled:** 40% opacity. Say why nearby: "Enter an amount".
- The success screen echoes the same verb: Send becomes "Sent".
