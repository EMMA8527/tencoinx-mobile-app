# Toast

One line confirming an action or explaining a blocked one.

**Provide:** the message and its tone (success, info or error).

- Shown at the top: `surfaceLight`, 1px `border`, `radius-tile`, with the icon in its status colour and one line of `body`.
- It auto-dismisses after 4 s, stays while touched, and is announced as a status.
- Use the same verb as the action ("Sent", "Saved"). Errors that need a fix go inline or in an ErrorBanner, not in a toast.
