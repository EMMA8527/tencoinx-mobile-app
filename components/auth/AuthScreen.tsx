import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { AuthWaves } from './AuthWaves';

export interface AuthScreenProps {
  /** Shows the round back button top left. Leave it out on a screen the user cannot leave backwards. */
  onBack?: () => void;
  backLabel?: string;
  /** `display` title, centred. */
  title: string;
  /** One `body` line under it in `textSecondary`. */
  subtitle?: string;
  children: React.ReactNode;
  /** Ref for scrolling to a field with an error. */
  scrollRef?: React.RefObject<ScrollView | null>;
  testID?: string;
}

/**
 * The shell every signed-out screen shares (D-015, DESIGN.md section 12.7): the gold waves, an optional round back
 * button, the app icon with the TENCOINX wordmark, the title and one line under it, then the screen's own content.
 * No tab bar: the user is not signed in.
 */
export function AuthScreen({ onBack, backLabel = 'Go back', title, subtitle, children, scrollRef, testID }: AuthScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View testID={testID} style={[styles.root, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + spacing.xs, paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.sm },
          ]}
        >
          <AuthWaves topOffset={insets.top} />

          <View style={styles.top}>
            {onBack ? (
              <PressableScale
                accessibilityLabel={backLabel}
                onPress={onBack}
                style={styles.back}
                contentStyle={[styles.backDrawn, { backgroundColor: colors.surface, borderColor: colors.border }]}
                testID="auth-back"
              >
                <ArrowLeft size={20} color={colors.text} strokeWidth={1.75} />
              </PressableScale>
            ) : null}
            <Brand />
          </View>

          <View style={styles.head}>
            <Text variant="display" align="center" accessibilityRole="header">
              {title}
            </Text>
            {subtitle ? (
              <Text variant="body" color="textSecondary" align="center">
                {subtitle}
              </Text>
            ) : null}
          </View>

          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

/** The app icon (56 pt, radius 14) with the wordmark under it: "TENCOIN" in `text`, the "X" in `tint`. */
function Brand() {
  return (
    <View style={styles.brand} accessible accessibilityLabel="TENCOINX" accessibilityRole="image">
      <Image
        source={require('@/assets/images/icon.png')}
        style={styles.appIcon}
        contentFit="cover"
        accessibilityElementsHidden
      />
      <Text variant="title" style={styles.wordmark} importantForAccessibility="no">
        TENCOIN
        <Text variant="title" color="tint" style={styles.wordmark}>
          X
        </Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: layout.screenPadding, gap: spacing.lg },
  top: { alignItems: 'center', justifyContent: 'center', paddingTop: spacing.xs },
  // 40 pt circle inside a 44 pt hit area
  back: { position: 'absolute', left: -2, top: 0, width: layout.touchTarget, height: layout.touchTarget },
  backDrawn: {
    width: 40,
    height: 40,
    marginTop: 2,
    marginLeft: 2,
    borderRadius: radii.full,
    borderWidth: layout.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { alignItems: 'center', gap: 6 },
  appIcon: { width: 56, height: 56, borderRadius: 14 },
  wordmark: { fontSize: 18, lineHeight: 22, fontWeight: '800', letterSpacing: 1.1 },
  head: { gap: spacing.xs, paddingHorizontal: spacing.sm },
});
