import type { TextStyle } from 'react-native';

/**
 * Type scale. Source of truth: docs/design/DESIGN.md section 3 (D-012, tightened one step by D-013).
 * System face only (SF Pro on iOS, Roboto on Android). Every figure role carries
 * tabular numerals so columns of money do not jitter as they update.
 */
export type TextVariant =
  | 'display'
  | 'title'
  | 'section'
  | 'headline'
  | 'figure'
  | 'body'
  | 'bodyStrong'
  | 'caption'
  | 'captionStrong'
  | 'tab';

export const TABULAR_NUMS: NonNullable<TextStyle['fontVariant']> = ['tabular-nums'];

export const typography: Record<TextVariant, TextStyle> = {
  display: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    letterSpacing: -0.4,
    fontVariant: TABULAR_NUMS,
  },
  title: { fontSize: 18, lineHeight: 24, fontWeight: '700' },
  section: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  headline: { fontSize: 14, lineHeight: 18, fontWeight: '600' },
  figure: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    fontVariant: TABULAR_NUMS,
  },
  body: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  bodyStrong: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  /** 11 pt is for secondary metadata only: tickers, table headers, timestamps (D-013). */
  caption: { fontSize: 11, lineHeight: 14, fontWeight: '400' },
  captionStrong: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600',
    fontVariant: TABULAR_NUMS,
  },
  tab: { fontSize: 10, lineHeight: 12, fontWeight: '600' },
};

/** Dynamic Type ceilings: display holds its layout at 1.15, everything else at 1.3. */
export const maxFontSizeMultiplier: Record<TextVariant, number> = {
  display: 1.15,
  title: 1.3,
  section: 1.3,
  headline: 1.3,
  figure: 1.3,
  body: 1.3,
  bodyStrong: 1.3,
  caption: 1.3,
  captionStrong: 1.3,
  // Tab labels sit in a fixed-height bar
  tab: 1.15,
};
