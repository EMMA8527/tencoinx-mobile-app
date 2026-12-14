import React from 'react';
import { StyleSheet } from 'react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Text } from '@/components/ui/Text';
import { spacing } from '@/constants/layout';

interface FormSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  body?: string;
  submitLabel: string;
  onSubmit: () => void;
  submitDisabled?: boolean;
  busy: boolean;
  /** A problem no field owns. */
  error: string | null;
  children: React.ReactNode;
  testID: string;
}

/** A short form over the Profile screen: fields, then the one gold button. It cannot be closed while saving. */
export function FormSheet({
  visible,
  onClose,
  title,
  body,
  submitLabel,
  onSubmit,
  submitDisabled,
  busy,
  error,
  children,
  testID,
}: FormSheetProps) {
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={title}
      dismissible={!busy}
      contentStyle={styles.content}
      testID={testID}
      footer={
        <>
          {error ? <ErrorBanner message={error} /> : null}
          <Button label={submitLabel} onPress={onSubmit} loading={busy} disabled={submitDisabled} testID={`${testID}-submit`} />
        </>
      }
    >
      {body ? <Text color="textSecondary">{body}</Text> : null}
      {children}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({ content: { gap: spacing.lg } });
