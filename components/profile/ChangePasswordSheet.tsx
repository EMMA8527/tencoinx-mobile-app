import React, { useRef, useState } from 'react';
import type { TextInput } from 'react-native';
import { InfoLine } from '@/components/ui/InfoLine';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/hooks/useToast';
import { FormSheet } from './FormSheet';
import { wrongSecret } from './profileErrors';
import { passwordProblem } from './profileModel';
import type { ProfileActions } from './useProfileActions';
import { useSheetForm } from './useSheetForm';

type PasswordField = 'current' | 'next' | 'again';

const EMPTY: Record<PasswordField, string> = { current: '', next: '', again: '' };

const RULES = [
  wrongSecret('current', "That isn't your current password."),
  { field: 'again', match: /do not match/i },
  { field: 'next', match: /password/i },
] as const;

interface ChangePasswordSheetProps {
  visible: boolean;
  onClose: () => void;
  actions: ProfileActions;
}

export function ChangePasswordSheet({ visible, onClose, actions }: ChangePasswordSheetProps) {
  const toast = useToast();
  const [draft, setDraft] = useState(EMPTY);
  const { errors, busy, clearError, submit } = useSheetForm<PasswordField>(visible, () => setDraft(EMPTY));
  const nextRef = useRef<TextInput>(null);
  const againRef = useRef<TextInput>(null);

  const edit = (field: PasswordField) => (text: string) => {
    setDraft((now) => ({ ...now, [field]: text }));
    clearError(field);
  };

  const save = () =>
    submit(
      {
        current: draft.current === '' ? 'Enter your current password.' : null,
        next:
          passwordProblem(draft.next) ??
          (draft.next === draft.current ? 'Choose a password that is different from your current one.' : null),
        again: draft.again !== draft.next ? "The two new passwords don't match." : null,
      },
      async () => {
        await actions.changePassword(draft.current, draft.next);
        onClose();
        toast('Password changed. Your other devices were logged out.', { tone: 'success' });
      },
      {
        rules: RULES,
        unknown: "We didn't get an answer, so your password may already have changed. Check your connection, then try again.",
      },
    );

  return (
    <FormSheet
      visible={visible}
      onClose={onClose}
      title="Change password"
      submitLabel="Change password"
      onSubmit={() => void save()}
      busy={busy}
      error={errors.form}
      testID="password-sheet"
    >
      <TextField
        secure
        label="Current password"
        value={draft.current}
        onChangeText={edit('current')}
        error={errors.fields.current}
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="next"
        onSubmitEditing={() => nextRef.current?.focus()}
      />
      <TextField
        ref={nextRef}
        secure
        label="New password"
        value={draft.next}
        onChangeText={edit('next')}
        error={errors.fields.next}
        helper="At least 8 characters, with a letter and a number."
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        onSubmitEditing={() => againRef.current?.focus()}
      />
      <TextField
        ref={againRef}
        secure
        label="New password again"
        value={draft.again}
        onChangeText={edit('again')}
        error={errors.fields.again}
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="done"
        onSubmitEditing={() => void save()}
      />
      <InfoLine text="You stay logged in here. Every other device is logged out." />
    </FormSheet>
  );
}
