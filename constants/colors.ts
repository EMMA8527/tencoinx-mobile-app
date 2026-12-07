export interface ThemeColors {
  primary: string;
  primaryLight: string;
  background: string;
  surface: string;
  surfaceLight: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  success: string;
  danger: string;
  warning: string;
  info: string;
  overlay: string;
  inputBg: string;
  tint: string;
  tabIconDefault: string;
  tabIconSelected: string;
  headerBg: string;
}

const dark: ThemeColors = {
  primary: '#F5A623',
  primaryLight: '#FFB84D',
  background: '#0B0F1A',
  surface: '#131829',
  surfaceLight: '#1A2038',
  border: '#2A3050',
  text: '#FFFFFF',
  textSecondary: '#8892B0',
  textMuted: '#5A6380',
  success: '#00D084',
  danger: '#FF3B30',
  warning: '#F1C40F',
  info: '#4A90D9',
  overlay: 'rgba(0,0,0,0.7)',
  inputBg: '#1A2038',
  tint: '#F5A623',
  tabIconDefault: '#5A6380',
  tabIconSelected: '#F5A623',
  headerBg: '#0B0F1A',
};

const light: ThemeColors = {
  primary: '#D4880E',
  primaryLight: '#F5A623',
  background: '#F8F9FC',
  surface: '#FFFFFF',
  surfaceLight: '#F0F2F8',
  border: '#E2E6F0',
  text: '#1A1A2E',
  textSecondary: '#5A6380',
  textMuted: '#8892B0',
  success: '#00A868',
  danger: '#E53935',
  warning: '#D4A017',
  info: '#2979D9',
  overlay: 'rgba(0,0,0,0.4)',
  inputBg: '#F0F2F8',
  tint: '#D4880E',
  tabIconDefault: '#8892B0',
  tabIconSelected: '#D4880E',
  headerBg: '#F8F9FC',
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
