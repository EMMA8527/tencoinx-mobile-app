import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/contexts/ThemeContext';
import { layout } from '@/constants/layout';

/**
 * A single line of chips that scrolls sideways, with the last chip peeking and a fade at the right edge.
 * Bleeds past the screen padding so the chips scroll edge to edge; never wraps.
 */
export function ChipRow({ children, accessibilityLabel }: { children: React.ReactNode; accessibilityLabel: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityLabel={accessibilityLabel}
        contentContainerStyle={styles.content}
      >
        {children}
      </ScrollView>
      <LinearGradient
        colors={['transparent', colors.background]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.fade}
        pointerEvents="none"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: -layout.screenPadding },
  content: { paddingHorizontal: layout.screenPadding, paddingVertical: 6, gap: layout.rowGap, alignItems: 'center' },
  fade: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 28 },
});
