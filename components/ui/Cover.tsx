import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useAppLock, useIsCovered } from '@/hooks/useAppLock';

const logo = require('../../assets/images/tcx-logo-transparent.png');

/**
 * Hides everything before it in the same window while the app is locked or in the app switcher. What is under it stays
 * mounted and keeps its state. It appears at once: a fade would show what it hides.
 */
export function Cover() {
  const { colors } = useTheme();
  const covered = useIsCovered();
  const { inFront } = useAppLock();
  // A support-only sign-in has no lock, but its conversations do not belong in the app switcher either
  const supportBehind = useAuth().session.kind === 'support' && !inFront;
  if (!covered && !supportBehind) return null;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.cover, { backgroundColor: colors.background }]}
      testID="app-cover"
    >
      <Image source={logo} resizeMode="contain" style={styles.logo} accessible={false} />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', zIndex: 10000 },
  // Half the launch screen's logo
  logo: { width: 133, height: 101 },
});
