# ErrorBanner

A failure or offline state shown above content that is still useful.

**Provide:** what happened, what to do, and a Retry handler. Also the time of the cached data, if any.

- **Error:** `dangerSoft` fill, a `danger` icon, a `bodyStrong` title and a `caption` explanation, plus a Retry text button.
- **Offline:** a `surfaceLight` fill under the header. Money actions are disabled, with that as the reason.
- Keep the cached data on screen below the banner. Never apologise; never say just "Something went wrong".
- A partial failure (one provider down) gets an inline note in that section only, not a page banner.
