import React, { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { ErrorBanner } from './ErrorBanner';
import { PressableScale } from './PressableScale';
import { requestErrorText } from './requestError';
import { Text } from './Text';

export interface ConfirmSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Runs after the sheet has left the screen: open the PinSheet or navigate here. */
  onClosed?: () => void;
  /** The question: "Delete this bank account?". */
  title: string;
  /** What happens if they go on. */
  body?: string;
  /** Says exactly what happens: "Delete account", "Send ₦5,010.00". */
  confirmLabel: string;
  /**
   * Return the promise of the request: the button shows its spinner, the sheet cannot be closed, and a rejection is
   * shown in the sheet. Close the sheet (`visible` to false) when it succeeds.
   */
  onConfirm: () => void | Promise<void>;
  cancelLabel?: string;
  /** Deleting, freezing, signing out: the action is red instead of gold. */
  destructive?: boolean;
  /** When the request is tracked elsewhere (a mutation's `isPending`). */
  loading?: boolean;
  confirmDisabled?: boolean;
  /** Details between the body and the buttons: what will move, the fee, the total. */
  children?: React.ReactNode;
  testID?: string;
}

/** A yes or no over the current screen. Use it in place of `Alert.alert`. */
export function ConfirmSheet({
  visible,
  onClose,
  onClosed,
  title,
  body,
  confirmLabel,
  onConfirm,
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  confirmDisabled = false,
  children,
  testID,
}: ConfirmSheetProps) {
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // State lags a fast double tap by a render; the ref does not
  const lock = useRef(false);
  const busy = loading || running;

  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setError(null);
  }

  const confirm = async () => {
    if (lock.current || busy) return;
    lock.current = true;
    setError(null);
    try {
      const result = onConfirm();
      if (result) {
        setRunning(true);
        await result;
      }
    } catch (failure) {
      setError(requestErrorText(failure, "We couldn't confirm this went through. Check your connection, then try again."));
    } finally {
      lock.current = false;
      setRunning(false);
    }
  };

  const actionTestID = testID ? `${testID}-confirm` : undefined;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      onClosed={onClosed}
      title={title}
      dismissible={!busy}
      testID={testID}
      contentStyle={styles.content}
      footer={
        <>
          {destructive ? (
            <DestructiveButton
              label={confirmLabel}
              onPress={() => void confirm()}
              loading={busy}
              disabled={confirmDisabled}
              testID={actionTestID}
            />
          ) : (
            <Button
              label={confirmLabel}
              onPress={() => void confirm()}
              loading={busy}
              disabled={confirmDisabled}
              testID={actionTestID}
            />
          )}
          <Button
            label={cancelLabel}
            variant="secondary"
            onPress={onClose}
            disabled={busy}
            testID={testID ? `${testID}-cancel` : undefined}
          />
        </>
      }
    >
      {body ? <Text color="textSecondary">{body}</Text> : null}
      {children}
      {error ? <ErrorBanner message={error} /> : null}
    </BottomSheet>
  );
}

interface DestructiveButtonProps {
  label: string;
  onPress: () => void;
  loading: boolean;
  disabled: boolean;
  testID?: string;
}

/** `danger` on `dangerSoft` over the sheet's `surface`: 4.6:1 or better in both themes (DESIGN.md 3.1). */
function DestructiveButton({ label, onPress, loading, disabled, testID }: DestructiveButtonProps) {
  const { colors } = useTheme();
  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={label}
      accessibilityState={{ busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={disabled ? styles.disabled : null}
      contentStyle={[styles.destructive, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}
    >
      {loading ? (
        <ActivityIndicator color={colors.danger} />
      ) : (
        <Text variant="bodyStrong" color="danger" numberOfLines={1}>
          {label}
        </Text>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md },
  destructive: {
    minHeight: layout.buttonHeight,
    borderRadius: radii.button,
    borderWidth: layout.hairline,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.4 },
});
