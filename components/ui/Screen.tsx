import React from 'react';
import { ScrollView, StyleSheet, View, type RefreshControlProps, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, spacing } from '@/constants/layout';

export interface ScreenProps {
  children: React.ReactNode;
  /** Fixed content above the scrolling body (a header). Sits below the status bar. */
  header?: React.ReactNode;
  /** Wraps the body in a vertical ScrollView with the 16 pt screen padding. Default true. */
  scroll?: boolean;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  /** Space the body leaves at the bottom (e.g. above a tab bar). */
  bottomInset?: number;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

/** The canvas: `background` fill, safe areas respected, 16 pt horizontal padding. */
export function Screen({
  children,
  header,
  scroll = true,
  refreshControl,
  bottomInset = spacing.xxl,
  contentStyle,
  testID,
}: ScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View testID={testID} style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {header}
      {scroll ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={refreshControl}
          contentContainerStyle={[styles.body, { paddingBottom: bottomInset }, contentStyle]}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.body, styles.fill, { paddingBottom: bottomInset }, contentStyle]}>{children}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1 },
  body: { paddingHorizontal: layout.screenPadding },
});
