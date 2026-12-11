/**
 * Colour tokens. Source of truth: docs/design/DESIGN.md section 2.
 * Read them through `useTheme()`; never hardcode a hex in a screen or component.
 */
export interface ThemeColors {
  primary: string;
  primaryLight: string;
  /** The hero card's gold border. */
  primaryBorder: string;
  /** Gold icon wells and the selected-chip fill. */
  primarySoft: string;
  /** Text and icons on gold fills (the AA override, 9.5:1). */
  onPrimary: string;
  background: string;
  surface: string;
  surfaceLight: string;
  /** Card and tile hairlines (decorative). */
  border: string;
  /** Input borders and outlines that must read as controls (3:1). */
  borderStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  info: string;
  overlay: string;
  inputBg: string;
  tint: string;
  tabIconDefault: string;
  tabIconSelected: string;
  headerBg: string;
}

export type ThemeColorKey = keyof ThemeColors;

const dark: ThemeColors = {
  primary: '#F5A623',
  primaryLight: '#FFC247',
  primaryBorder: 'rgba(245,166,35,0.38)',
  primarySoft: 'rgba(245,166,35,0.12)',
  onPrimary: '#140D00',
  background: '#000000',
  surface: '#0B0C0E',
  surfaceLight: '#141518',
  border: '#232428',
  borderStrong: '#616268',
  text: '#FFFFFF',
  textSecondary: '#A3A4A8',
  textMuted: '#7C7D82',
  success: '#16C784',
  successSoft: 'rgba(22,199,132,0.14)',
  danger: '#F6465D',
  dangerSoft: 'rgba(246,70,93,0.14)',
  warning: '#FFB100',
  info: '#4A90D9',
  overlay: 'rgba(0,0,0,0.72)',
  inputBg: '#0B0C0E',
  tint: '#F5A623',
  tabIconDefault: '#8E8F94',
  tabIconSelected: '#F5A623',
  headerBg: '#000000',
};

const light: ThemeColors = {
  // Gold is a fill colour in light mode; gold *text* uses primaryLight (AA 5.0 on white).
  primary: '#F5A623',
  primaryLight: '#9A6400',
  primaryBorder: 'rgba(176,116,0,0.45)',
  primarySoft: 'rgba(245,166,35,0.14)',
  onPrimary: '#140D00',
  background: '#F4F4F5',
  surface: '#FFFFFF',
  surfaceLight: '#F0F0F2',
  border: '#E4E4E7',
  borderStrong: '#8A8B91',
  text: '#0B0B0C',
  textSecondary: '#55565B',
  textMuted: '#6E6F75',
  success: '#077A42',
  successSoft: 'rgba(7,122,66,0.10)',
  danger: '#D1242F',
  dangerSoft: 'rgba(209,36,47,0.08)',
  warning: '#9A6400',
  info: '#2979D9',
  overlay: 'rgba(0,0,0,0.40)',
  inputBg: '#FFFFFF',
  // Active tab icons and labels are text-sized, so they take the AA gold, not the fill gold.
  tint: '#9A6400',
  tabIconDefault: '#6E6F75',
  tabIconSelected: '#9A6400',
  headerBg: '#F4F4F5',
};

export const Colors: Record<'dark' | 'light', ThemeColors> = { dark, light };

export default {
  light: {
    text: light.text,
    background: light.background,
    tint: light.tint,
    tabIconDefault: light.tabIconDefault,
    tabIconSelected: light.tabIconSelected,
  },
};
