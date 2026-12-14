import React, { useRef, useState } from 'react';
import type { TextInput } from 'react-native';
import { InfoLine } from '@/components/ui/InfoLine';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/hooks/useToast';
import { FormSheet } from './FormSheet';
import { fullNameProblem, usernameProblem, type SavedAddress } from './profileModel';
import type { ProfileActions } from './useProfileActions';
import { useSheetForm } from './useSheetForm';

const NO_ANSWER = "We didn't get an answer, so this may not be saved. Check your connection, then try again.";

interface SheetProps {
  visible: boolean;
  onClose: () => void;
  actions: ProfileActions;
}

interface NameSheetProps extends SheetProps {
  current: string;
  /** A verification is open and the server lets the name change: changing it ends that verification. */
  endsVerification: boolean;
}

export function NameSheet({ visible, onClose, actions, current, endsVerification }: NameSheetProps) {
  const toast = useToast();
  const [name, setName] = useState(current);
  const { errors, busy, clearError, submit } = useSheetForm<'name'>(visible, () => setName(current));
  const clean = name.trim().replace(/\s+/g, ' ');

  const save = () =>
    submit(
      { name: fullNameProblem(name) },
      async () => {
        await actions.saveName(clean);
        onClose();
        toast('Full name updated', { tone: 'success' });
      },
      { onlyField: 'name', unknown: NO_ANSWER },
    );

  return (
    <FormSheet
      visible={visible}
      onClose={onClose}
      title="Edit your full name"
      body="You can correct it until your identity is verified. After that it stays as it is."
      submitLabel="Save name"
      submitDisabled={clean === current}
      onSubmit={() => void save()}
      busy={busy}
      error={errors.form}
      testID="name-sheet"
    >
      <TextField
        label="Full name"
        value={name}
        onChangeText={(text) => {
          setName(text);
          clearError('name');
        }}
        error={errors.fields.name}
        helper="Use your names as they are on your ID."
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        returnKeyType="done"
      />
      {endsVerification ? (
        <InfoLine tone="warning" text="Changing your name ends the verification in progress. You'll need to verify again." />
      ) : null}
    </FormSheet>
  );
}

export function UsernameSheet({ visible, onClose, actions, current }: SheetProps & { current: string | null }) {
  const toast = useToast();
  const [username, setUsername] = useState('');
  const { errors, busy, clearError, submit } = useSheetForm<'username'>(visible, () => setUsername(''));
  const clean = username.trim().toLowerCase();

  const save = () =>
    submit(
      { username: clean === current ? 'This is already your username.' : usernameProblem(username) },
      async () => {
        await actions.saveUsername(clean);
        onClose();
        toast(`Your username is now @${clean}`, { tone: 'success' });
      },
      { onlyField: 'username', unknown: NO_ANSWER },
    );

  return (
    <FormSheet
      visible={visible}
      onClose={onClose}
      title="Change your username"
      body="You can do this once, so choose a name you'll keep. People use it to send you money."
      submitLabel={clean ? `Change to @${clean}` : 'Change username'}
      submitDisabled={clean === ''}
      onSubmit={() => void save()}
      busy={busy}
      error={errors.form}
      testID="username-sheet"
    >
      <TextField
        label="New username"
        prefix="@"
        value={username}
        onChangeText={(text) => {
          setUsername(text);
          clearError('username');
        }}
        error={errors.fields.username}
        helper="3 to 20 letters, numbers or underscores."
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        autoComplete="off"
        maxLength={20}
        returnKeyType="done"
      />
      {current ? <InfoLine text={`@${current} is then held for 30 days, so nobody else can take it.`} /> : null}
    </FormSheet>
  );
}

const NO_ADDRESS: SavedAddress = { address: '', city: '', state: '' };
type AddressField = keyof SavedAddress;

const ADDRESS_RULES = [
  { field: 'address', match: /^address/i },
  { field: 'city', match: /^city/i },
  { field: 'state', match: /^state/i },
] as const;

interface AddressSheetProps extends SheetProps {
  current: SavedAddress | null;
  country: string | null;
}

export function AddressSheet({ visible, onClose, actions, current, country }: AddressSheetProps) {
  const toast = useToast();
  const saved = current ?? NO_ADDRESS;
  const [draft, setDraft] = useState(saved);
  const { errors, busy, clearError, submit } = useSheetForm<AddressField>(visible, () => setDraft(saved));
  const cityRef = useRef<TextInput>(null);
  const stateRef = useRef<TextInput>(null);

  const edit = (field: AddressField) => (text: string) => {
    setDraft((now) => ({ ...now, [field]: text }));
    clearError(field);
  };

  const save = () =>
    submit(
      {
        address: draft.address.trim().length < 5 ? 'Enter your house number and street.' : null,
        city: draft.city.trim() === '' ? 'Enter your city or town.' : null,
        state: draft.state.trim() === '' ? 'Enter your state or region.' : null,
      },
      async () => {
        await actions.saveAddress({
          address: draft.address.trim(),
          city: draft.city.trim(),
          state: draft.state.trim(),
        });
        onClose();
        toast('Home address saved', { tone: 'success' });
      },
      { rules: ADDRESS_RULES, unknown: NO_ANSWER },
    );

  return (
    <FormSheet
      visible={visible}
      onClose={onClose}
      title="Home address"
      body="Optional. You can change it here at any time."
      submitLabel="Save address"
      onSubmit={() => void save()}
      busy={busy}
      error={errors.form}
      testID="address-sheet"
    >
      <TextField
        label="Street address"
        value={draft.address}
        onChangeText={edit('address')}
        error={errors.fields.address}
        autoComplete="street-address"
        textContentType="fullStreetAddress"
        maxLength={200}
        returnKeyType="next"
        onSubmitEditing={() => cityRef.current?.focus()}
      />
      <TextField
        ref={cityRef}
        label="City or town"
        value={draft.city}
        onChangeText={edit('city')}
        error={errors.fields.city}
        textContentType="addressCity"
        maxLength={80}
        returnKeyType="next"
        onSubmitEditing={() => stateRef.current?.focus()}
      />
      <TextField
        ref={stateRef}
        label="State or region"
        value={draft.state}
        onChangeText={edit('state')}
        error={errors.fields.state}
        textContentType="addressState"
        maxLength={80}
        returnKeyType="done"
      />
      {country ? <InfoLine text={`Country: ${country}, from your account.`} /> : null}
    </FormSheet>
  );
}
