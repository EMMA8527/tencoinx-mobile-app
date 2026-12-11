# CoinCard

One coin in a row of three: a market price (Home, Markets) or a top mover (Markets, "Top gainers").

**Provide:** the coin's logo image, name and ticker, and either the price, 24h change and a short price series (market variant), or the change as the headline figure and a series (mover variant).

- `surface`, 1px `border`, `radius-card`, `pad-card` (12) inside. Three cards share the row equally with an 8 gap (`gap-row`); there is no horizontal scroll, "View all" opens the full list.
- The logo is the coin's real image at 24 (`size-coin-logo`, was 28). The lettered disc in this preview is only a stand-in. Coin brand colours appear only through the logo, never as UI colour.
- **Market variant:** name (`bodyStrong`) and ticker (`caption`), the price (`figure`, 15 tabular), the change (`captionStrong` with ▲ or ▼), and a 1.5px sparkline in `success` or `danger`.
- **Mover variant:** ticker (`bodyStrong`) and name (`caption`), then the change as the `figure` in `success` with ▲, and the sparkline. No price: the table below carries it.
- The accessible label reads the whole card: "Bitcoin, $67,234.00, up 1.41%".
- Names that don't fit truncate with an ellipsis; the figure never wraps and never truncates.

**Don't:** use a coin's brand colour for the card, or draw a sparkline from fewer than two points. With no series, omit the sparkline.
