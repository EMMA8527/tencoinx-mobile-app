# NoticeCard

A single message the user should read and can tap through: security advice, a KYC prompt, or a feature restriction.

**Provide:** an icon, a title, one or two sentences of body text, and an optional route.

- `surface`, 1px `border`, `radius-card`.
- A 36 `surfaceLight` well holds the `tint` outline icon. Padding is `pad-card` (12). The title is `headline`; the body is `caption` in `textSecondary`.
- A chevron appears only when the card navigates.
- At most one per screen. Don't use it for errors: use ErrorBanner.
