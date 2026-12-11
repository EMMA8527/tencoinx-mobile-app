import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';

/**
 * The `primarySoft` wash for "on" states (selected chip, selected segment, NEW badge). It is layered over the parent's
 * `surface` fill on purpose: over `background` in light mode `primaryLight` text falls to 4.2:1; over `surface` it is 4.6:1.
 * Fills its parent, so the parent supplies the radius and `overflow: 'hidden'`.
 */
export function GoldWash() {
  const { colors } = useTheme();
  return <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.primarySoft, pointerEvents: 'none' }]} />;
}
