# Input

A labelled single-line field.

**Provide:** a visible label, the value, the right keyboard (`numeric`, `decimal`, `email-address`, `phone-pad`), and an error message from validation.

- 48 tall (`size-control`), `inputBg`, a 1px `borderStrong` edge and `radius-tile`.
- Focus: a 1.5px `tint` edge.
- Error: a `danger` edge, with the message below in `caption` `danger`. It names the cause and the fix.
- The label sits above in `bodyStrong` (13). Text is `body` (13). A placeholder is an example, never the label.
- It keeps what was typed after an error. It never clears money or account fields on failure.
