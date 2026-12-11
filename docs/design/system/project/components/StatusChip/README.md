# StatusChip

The state of a transaction, verification or request, in one word.

**Provide:** a status from the API's enum. Map it with an exhaustive switch, so a new status fails to compile instead of showing blank.

- Completed: `success` on `successSoft`.
- Pending, In process and Under review: `warning` on `primarySoft`. "In process" is the customer-facing word for the API's processing status (D-013).
- Failed and Cancelled: `danger` on `dangerSoft`.
- The text is the status word in `captionStrong`, sentence case. All three pairs pass 4.5:1 in both themes **on `surface`**; on `background` in light mode they drop to about 4.2:1, so chips live inside cards and list groups.
