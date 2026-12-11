# AmountInput

The amount being sent, bought, sold or withdrawn: the hero of every money flow.

**Provide:** the currency (with a switcher if more than one is allowed), the amount as a decimal string, the balance, and the limits from the server.

- The amount is `display`, centred and tabular, with the currency switcher pill above it.
- The balance and a Max chip (`primarySoft` with `primaryLight` text) sit below. Limits show in `caption`.
- Parse and format with decimal strings in minor-unit precision: fiat to 2 places, crypto to the coin's precision. Never use floats.
- Validate against the server's rules and show the server's message inline. Never trust a client-side total.
