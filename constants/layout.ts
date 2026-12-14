/**
 * Space, shape and layout. Source of truth: docs/design/DESIGN.md section 4 (D-012, tightened by D-013).
 * 4 pt grid.
 */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  sheet: 24,
  hero: 16,
  card: 12,
  tile: 12,
  headerButton: 10,
  input: 12,
  button: 12,
  full: 999,
} as const;

export const layout = {
  /** Horizontal screen padding. */
  screenPadding: 16,
  /** Between sibling cards in a row. */
  rowGap: 8,
  /** Between stacked cards. */
  stackGap: 10,
  /** Above a section header. */
  sectionGap: 20,
  /** Padding inside every card. */
  cardPadding: 12,
  /** Padding inside the hero card. */
  heroPadding: 16,
  hairline: 1,
  /** Minimum touch target (AGENTS.md section 5). Smaller visuals extend their hit area to this. */
  touchTarget: 44,
  /** Header icon buttons are drawn at 36 and hit at 44. */
  headerButton: 36,
  avatar: 36,
  tileHeight: 64,
  tileIconRing: 32,
  /** Gap between the three coin cards sharing a row on Home. */
  coinCardGap: 8,
  /** Coin logo in cards and table rows. */
  coinLogo: 24,
  /** Coin logo in list rows and the watchlist. */
  coinLogoRow: 32,
  /** A ranked coin row in a table. */
  tableRowHeight: 52,
  /** A list row (transactions, settings). */
  listRowHeight: 56,
  /** Filter chips and segmented controls: drawn at 32, hit at 44. */
  chipHeight: 32,
  /** The 7-day sparkline in a table row (20 tall). */
  sparklineWidth: 28,
  inputHeight: 48,
  buttonHeight: 48,
  payButton: 60,
  payButtonRaise: 18,
} as const;

/** Press feedback shared by every touchable. */
export const press = {
  scale: 0.97,
  scaleMs: 90,
} as const;
