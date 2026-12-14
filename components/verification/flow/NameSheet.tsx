import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { requestErrorText } from '@/components/ui/requestError';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { spacing } from '@/constants/layout';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/services/api';
import { singleSpaced } from './verificationState';

export interface NameSheetProps {
  visible: boolean;
  fullName: string;
  onClose: () => void;
  /** Saved on the server; refresh the profile here. */
  onSaved: () => Promise<unknown>;
}

/** Corrects the account name before the identity is verified (PATCH /user/me/name). The server owns the name rules. */
export function NameSheet({ visible, fullName, onClose, onSaved }: NameSheetProps) {
  const { getToken } = useAuth();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);
  const value = draft ?? fullName;
  const unchanged = singleSpaced(value) === singleSpaced(fullName);

  const reset = () => {
    setDraft(null);
    setError(null);
  };

  const save = async () => {
    if (inFlight.current) return;
    if (!singleSpaced(value)) {
      setError('Enter your full name');
      return;
    }
    inFlight.current = true;
    setSaving(true);
    setError(null);
    try {
      await api.user.updateName((await getToken()) ?? '', singleSpaced(value));
      await onSaved();
      onClose();
    } catch (failure) {
      setError(requestErrorText(failure, 'Your name may not have been saved. Check your connection, then try again.'));
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      onClosed={reset}
      title="Correct your full name"
      dismissible={!saving}
      footer={<Button label="Save name" onPress={() => void save()} loading={saving} disabled={unchanged} testID="save-name" />}
    >
      <View style={styles.body}>
        <Text color="textSecondary">
          Write every name in full, as on your ID. Initials are not enough. You cannot change it after your identity is
          verified.
        </Text>
        <TextField
          label="Full name"
          value={value}
          onChangeText={(text) => {
            setDraft(text);
            setError(null);
          }}
          error={error ?? undefined}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          returnKeyType="done"
          onSubmitEditing={() => (unchanged ? undefined : void save())}
          testID="full-name"
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({ body: { gap: spacing.lg } });
