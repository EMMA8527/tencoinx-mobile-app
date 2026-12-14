import React, { useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useCameraPermissions } from 'expo-camera';
import { Camera, Check } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ChoiceGroup } from '@/components/ui/ChoiceTile';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FormScreen } from '@/components/ui/FormScreen';
import { InfoLine } from '@/components/ui/InfoLine';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { requestErrorText } from '@/components/ui/requestError';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SelectField } from '@/components/ui/SelectField';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { layout, spacing } from '@/constants/layout';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { api } from '@/services/api';
import { durationText, readKycCountries, thingsToHaveReady } from './serverData';
import type { VerificationSnapshot } from './verificationState';

export interface IdentityFormProps {
  snapshot: VerificationSnapshot;
  onBack: () => void;
  onCorrectName: () => void;
  /** The camera is allowed: open the Dojah widget. */
  onStart: () => void;
}

type CameraBlock = 'ask-again' | 'settings';

const LIST_ERROR = 'We could not load the countries and IDs. Check your connection, then try again.';

/** What to prepare before the Dojah widget opens. Country and document choices come from the server's list. */
export function IdentityForm({ snapshot, onBack, onCorrectName, onStart }: IdentityFormProps) {
  const { colors } = useTheme();
  const { getToken } = useAuth();
  const [, requestCamera] = useCameraPermissions();
  const [pickedCountry, setPickedCountry] = useState<string | null>(null);
  const [pickedDocument, setPickedDocument] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [documentMissing, setDocumentMissing] = useState(false);
  const [cameraBlock, setCameraBlock] = useState<CameraBlock | null>(null);
  const [asking, setAsking] = useState(false);
  const inFlight = useRef(false);

  const query = useQuery({
    queryKey: ['verification', 'kyc-countries'],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('Sign in again to continue.');
      return readKycCountries(await api.kyc.getCountries(token));
    },
    staleTime: 5 * 60 * 1000,
  });
  const countries = query.data ?? [];
  const country = countries.find((entry) => entry.code === (pickedCountry ?? snapshot.countryCode)) ?? null;
  const documents = country?.documents ?? [];
  const document = documents.find((entry) => entry.type === pickedDocument) ?? (documents.length === 1 ? documents[0] : null);
  const duration = document ? durationText(document.estimatedMinutes) : null;
  const notServed = query.isSuccess && countries.length === 0;

  const start = async () => {
    if (inFlight.current) return;
    if (documents.length > 0 && !document) {
      setDocumentMissing(true);
      return;
    }
    inFlight.current = true;
    setAsking(true);
    try {
      const permission = await requestCamera();
      if (permission.granted) {
        setCameraBlock(null);
        onStart();
      } else {
        setCameraBlock(permission.canAskAgain ? 'ask-again' : 'settings');
      }
    } catch {
      setCameraBlock('settings');
    } finally {
      inFlight.current = false;
      setAsking(false);
    }
  };

  return (
    <>
      <FormScreen
        testID="identity-form"
        header={<ScreenBar title="Verify identity" onBack={onBack} />}
        footer={
          <>
            {cameraBlock ? (
              <ErrorBanner
                message={
                  cameraBlock === 'settings'
                    ? 'Camera access is off. The check needs it for your selfie. Turn it on in your phone settings, then come back.'
                    : 'The check needs your camera for your selfie. Allow access to continue.'
                }
                onRetry={cameraBlock === 'settings' ? () => void Linking.openSettings().catch(() => undefined) : undefined}
                retryLabel="Open settings"
              />
            ) : null}
            <Button
              label="Start identity check"
              onPress={() => void start()}
              loading={asking}
              disabled={!country}
              testID="start-identity-check"
            />
          </>
        }
      >
        <ListGroup separatorInset={spacing.md}>
          <ListRow
            title={snapshot.fullName}
            subtitle={snapshot.nameEditable ? 'Must match the name on your ID. Tap to correct it.' : 'Must match the name on your ID.'}
            onPress={snapshot.nameEditable ? onCorrectName : undefined}
            accessibilityLabel={
              snapshot.nameEditable
                ? `Your account name is ${snapshot.fullName}. It must match your ID. Correct it`
                : undefined
            }
            testID="identity-name"
          />
        </ListGroup>

        {query.isError ? (
          <ErrorBanner message={requestErrorText(query.error, LIST_ERROR)} onRetry={() => void query.refetch()} />
        ) : null}
        {query.isPending ? (
          <View accessible accessibilityLabel="Loading countries and IDs" style={styles.stack}>
            <Skeleton height={layout.inputHeight} />
            <Skeleton height={layout.listRowHeight} />
            <Skeleton height={layout.listRowHeight} />
            <Skeleton height={layout.listRowHeight} />
          </View>
        ) : null}
        {notServed ? (
          <EmptyState
            icon={Camera}
            title="Identity checks are not open yet"
            body="No country is open for identity checks right now. Contact support to ask about yours."
          />
        ) : null}

        {countries.length > 0 ? (
          <SelectField
            label="Country that issued your ID"
            value={country?.name}
            placeholder="Choose a country"
            leading={country?.flag ? <Text>{country.flag}</Text> : undefined}
            onPress={() => setPickerOpen(true)}
            helper={
              country && snapshot.country && country.code !== snapshot.countryCode
                ? `Your account is in ${snapshot.country}. Use an ID from there if you have one: some features need it.`
                : undefined
            }
            testID="identity-country"
          />
        ) : null}

        {documents.length > 0 ? (
          <View style={styles.stack}>
            <SectionHeader title="ID you will use" />
            <ChoiceGroup
              accessibilityLabel="ID you will use"
              options={documents.map((entry) => ({
                value: entry.type,
                label: entry.label,
                description: entry.description || undefined,
              }))}
              value={document?.type ?? null}
              onChange={(type) => {
                setPickedDocument(type);
                setDocumentMissing(false);
              }}
              error={documentMissing ? 'Choose the ID you will use' : undefined}
            />
          </View>
        ) : null}

        {country ? (
          <View style={styles.stack}>
            <SectionHeader title="Have these ready" />
            <Card style={styles.ready}>
              {(document ? thingsToHaveReady(document) : ['A government ID from this country', 'Your face, for a live selfie']).map(
                (item) => (
                  <View key={item} accessible accessibilityLabel={item} style={styles.readyRow}>
                    <Check size={18} color={colors.tint} strokeWidth={1.75} />
                    <Text style={styles.readyText}>{item}</Text>
                  </View>
                ),
              )}
            </Card>
            <InfoLine
              icon={Camera}
              text={`${duration ? `${duration}. ` : ''}Use good light and take off your glasses or cap. Dojah, our identity partner, runs the check and asks for your ID again.`}
            />
          </View>
        ) : null}
      </FormScreen>

      <PickerSheet
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Country that issued your ID"
        items={countries}
        keyOf={(item) => item.code}
        titleOf={(item) => item.name}
        leadingOf={(item) => (item.flag ? <Text>{item.flag}</Text> : null)}
        selectedKey={country?.code ?? null}
        onSelect={(item) => {
          setPickedCountry(item.code);
          setPickedDocument(null);
          setDocumentMissing(false);
        }}
        searchable={countries.length > 8}
        searchLabel="Search countries"
        testID="identity-country-picker"
      />
    </>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.stackGap },
  ready: { gap: spacing.md, padding: layout.cardPadding },
  readyRow: { flexDirection: 'row', gap: spacing.sm },
  readyText: { flex: 1 },
});
