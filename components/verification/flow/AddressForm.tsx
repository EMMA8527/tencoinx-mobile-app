import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FormScreen } from '@/components/ui/FormScreen';
import { requestErrorText } from '@/components/ui/requestError';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/services/api';
import { addressErrors, singleSpaced, type DeclaredAddress } from './verificationState';

export interface AddressFormProps {
  saved: DeclaredAddress | null;
  country: string;
  onBack: () => void;
  onSaved: () => void;
}

/** The address the customer lives at (PUT /profile/address). The country is the account's and is not sent. */
export function AddressForm({ saved, country, onBack, onSaved }: AddressFormProps) {
  const { getToken, refreshUserProfile } = useAuth();
  const [draft, setDraft] = useState<DeclaredAddress>(saved ?? { address: '', city: '', state: '' });
  const [submits, setSubmits] = useState(0);
  const [failure, setFailure] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);
  const errors = submits > 0 ? addressErrors(draft) : {};

  const change = (field: keyof DeclaredAddress) => (text: string) => setDraft((current) => ({ ...current, [field]: text }));

  const save = async () => {
    if (inFlight.current) return;
    setSubmits((count) => count + 1);
    setFailure(null);
    if (Object.keys(addressErrors(draft)).length > 0) return;
    inFlight.current = true;
    setSaving(true);
    try {
      await api.profile.saveAddress((await getToken()) ?? '', {
        address: singleSpaced(draft.address),
        city: singleSpaced(draft.city),
        state: singleSpaced(draft.state),
      });
      await refreshUserProfile();
      onSaved();
    } catch (error) {
      setFailure(requestErrorText(error, 'Your address may not have been saved. Check your connection, then try again.'));
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  };

  return (
    <FormScreen
      testID="address-form"
      header={<ScreenBar title="Home address" onBack={saving ? undefined : onBack} />}
      errorFocusSignal={submits}
      footer={
        <>
          {failure ? <ErrorBanner message={failure} /> : null}
          <Button label="Save address" onPress={() => void save()} loading={saving} testID="save-address" />
        </>
      }
    >
      <Text color="textSecondary">The address you live at now. You can change it at any time.</Text>
      <TextField
        label="Street address"
        required
        value={draft.address}
        onChangeText={change('address')}
        error={errors.address}
        placeholder="12 Allen Avenue"
        autoComplete="street-address"
        textContentType="fullStreetAddress"
        autoCapitalize="words"
        testID="address-street"
      />
      <TextField
        label="City or town"
        required
        value={draft.city}
        onChangeText={change('city')}
        error={errors.city}
        textContentType="addressCity"
        autoCapitalize="words"
        testID="address-city"
      />
      <TextField
        label="State or region"
        required
        value={draft.state}
        onChangeText={change('state')}
        error={errors.state}
        textContentType="addressState"
        autoCapitalize="words"
        testID="address-state"
      />
      {country ? (
        <TextField
          label="Country"
          value={country}
          onChangeText={() => undefined}
          readOnly
          readOnlyReason="This is the country of your account."
        />
      ) : null}
    </FormScreen>
  );
}
