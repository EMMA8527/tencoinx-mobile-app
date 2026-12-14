import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { Brand, Wave } from '@/components/auth/signup/SignupBrand';
import { FormScreen } from '@/components/ui/FormScreen';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { layout, spacing } from '@/constants/layout';

export interface AuthScreenProps {
  title: string;
  /** Under the title. */
  body?: React.ReactNode;
  /** Adds the round back button. */
  onBack?: () => void;
  /**
   * A request is running: touches are ignored and the back button is hidden. Links still need their own
   * `disabled`, because a keyboard or screen reader can press what a finger cannot.
   */
  busy: boolean;
  /** Leaves the logo out, for a step that has to fit a short phone without scrolling. */
  compact?: boolean;
  errorFocusSignal?: number;
  /** The fields, then the primary button right under them, then the links. */
  children: React.ReactNode;
  testID?: string;
}

/** The frame of Create account (DESIGN.md 12.7) for logging in and resetting a password: waves, brand, title, one column. */
export function AuthScreen({
  title,
  body,
  onBack,
  busy,
  compact = false,
  errorFocusSignal,
  children,
  testID,
}: AuthScreenProps) {
  return (
    <FormScreen testID={testID} errorFocusSignal={errorFocusSignal} contentStyle={styles.screen}>
      <View style={[styles.column, busy ? styles.locked : null]}>
        <Wave corner="top" />
        <Wave corner="bottom" />
        {onBack && !busy ? (
          <IconButton
            icon={ArrowLeft}
            shape="round"
            accessibilityLabel="Go back"
            onPress={onBack}
            style={styles.back}
            testID="auth-back"
          />
        ) : null}
        {compact ? null : <Brand />}
        <View style={styles.head}>
          <Text variant="display" align="center" accessibilityRole="header">
            {title}
          </Text>
          {body ? (
            <Text color="textSecondary" align="center">
              {body}
            </Text>
          ) : null}
        </View>
        {children}
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  // The waves reach the screen edges, so the padding sits on the column inside instead
  screen: { paddingHorizontal: 0, paddingBottom: 0 },
  column: {
    flexGrow: 1,
    gap: spacing.md,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  locked: { pointerEvents: 'none' },
  back: { position: 'absolute', left: layout.screenPadding, top: spacing.xs, zIndex: 1 },
  head: { gap: spacing.xs, paddingHorizontal: spacing.sm, paddingBottom: spacing.xs },
});
