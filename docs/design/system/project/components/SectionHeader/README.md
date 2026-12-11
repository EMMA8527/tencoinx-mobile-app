# SectionHeader

The title over a row or list of content, with an optional LIVE badge and a View all link.

**Provide:** the title, whether the data is real-time, and the View all route.

- Title: `section` (16, 600) in `text`.
- LIVE badge: a `success` fill with `background`-coloured text (9.5:1 in dark mode, 4.9:1 in light; white fails at 2.2:1), 10pt bold uppercase. Only for data that updates in real time. LIVE and NEW are the only uppercase labels besides the tab bar.
- View all: `bodyStrong` in `primaryLight` with a chevron. Sentence case, not "View All" (D-013). The link is drawn at text height and hit at 44.
- 20 above (`gap-section`), 8 below.
