import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Building2, Check, CircleHelp, Clock, Globe, House, Lock, MapPin, Pencil, Truck, User } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { useOffline } from '@/hooks/useOffline';
import { layout, radii, spacing } from '@/constants/layout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FormScreen } from '@/components/ui/FormScreen';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { PhoneField, type PhoneCountry } from '@/components/ui/PhoneField';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { requestErrorText } from '@/components/ui/requestError';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SelectField } from '@/components/ui/SelectField';
import { Skeleton } from '@/components/ui/Skeleton';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { showToast } from '@/components/ui/Toast';
import { CardPurchase } from './CardPurchase';
import {
  MAX_STREET_LENGTH,
  OFFLINE_REASON,
  firstInvalid,
  nationalDigits,
  nationalNumberOf,
  readHolderName,
  readPhone,
  readSavedAddress,
  validateDeliveryForm,
  type DeliveryErrors,
  type DeliveryField,
} from './cardRules';
import { useCardQuote, useDeliveryOptions, useSaveAddress } from './useCards';
import { useRequestOutcome } from './useRequestOutcome';
import type { CardQuote, CardRequestDraft, DeliveryAddress, DeliveryCountry } from './types';

const OPTIONS_FAILED = "The delivery options didn't load. Check your connection, then try again.";
const SAVE_FAILED = "We couldn't save your address. Check your connection, then try again.";
const NAME_REASON = "This is the name on your verified ID, so it can't be changed here.";
const MAX_NOTE_LENGTH = 200;

type Sheet = 'phone' | 'country' | 'state' | 'city' | null;

const first = (value: string | string[] | undefined): string | undefined => (Array.isArray(value) ? value[0] : value);

const phoneCountry = (country: DeliveryCountry): PhoneCountry => ({
  code: country.code,
  name: country.name,
  dialCode: country.dialCode,
  flag: country.flag,
});

/**
 * Where to send a physical card. It starts from what the account already knows: the verified name (read-only), the
 * phone, and an address the user saved before. Every field keeps its text after an error; focus goes to the first one
 * that needs attention. A valid address is saved to the profile, then the total and the PIN follow.
 */
export function DeliveryAddressScreen() {
  const router = useRouter();
  const { userProfile } = useAuth();
  const { getRestriction } = useFeatureAccess();
  const params = useLocalSearchParams<{ country?: string; currency?: string; network?: string; amount?: string; terms?: string }>();
  const outcome = useRequestOutcome();

  // The request this address belongs to arrives from the previous step
  const request = useMemo<{ draft: CardRequestDraft; termsVersion: string } | null>(() => {
    const country = first(params.country);
    const currency = first(params.currency);
    const network = first(params.network);
    const amount = first(params.amount);
    const terms = first(params.terms);
    if (!country || !currency || !network || !amount || !terms) return null;
    return { draft: { country, currency, network, kind: 'physical', fundingAmount: amount }, termsVersion: terms };
  }, [params.country, params.currency, params.network, params.amount, params.terms]);

  const optionsQuery = useDeliveryOptions();
  const countries = useMemo(() => optionsQuery.data?.countries ?? [], [optionsQuery.data]);
  const save = useSaveAddress();
  const signature = request ? Object.values(request.draft).join('|') : '';
  const quote = useCardQuote(request?.draft ?? null, signature);

  const [phone, setPhone] = useState('');
  const [countryCode, setCountryCode] = useState<string | null>(null);
  const [state, setState] = useState<string | null>(null);
  const [city, setCity] = useState<string | null>(null);
  const [street, setStreet] = useState('');
  const [note, setNote] = useState('');
  const [help, setHelp] = useState(false);
  const [errors, setErrors] = useState<DeliveryErrors>({});
  const [focusSignal, setFocusSignal] = useState(0);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [purchase, setPurchase] = useState<{ address: DeliveryAddress; quote: CardQuote } | null>(null);

  // The country starts as the first the server lists; the account's saved address and phone fill what is still empty
  // once the profile has loaded (it can arrive after the list), never over what the user has already typed.
  const countryReady = useRef(false);
  const accountReady = useRef(false);
  useEffect(() => {
    if (countryReady.current || countries.length === 0) return;
    countryReady.current = true;
    const saved = readSavedAddress(userProfile);
    const first = countries.find((entry) => entry.name.toLowerCase() === saved?.country?.toLowerCase()) ?? countries[0];
    if (first) setCountryCode(first.code);
  }, [countries, userProfile]);
  useEffect(() => {
    if (accountReady.current || countries.length === 0 || !userProfile) return;
    accountReady.current = true;
    const saved = readSavedAddress(userProfile);
    const entry = countries.find((candidate) => candidate.name.toLowerCase() === saved?.country?.toLowerCase()) ?? countries[0];
    if (!entry) return;
    setCountryCode((current) => current ?? entry.code);
    const savedState = entry.states.find((candidate) => candidate.name.toLowerCase() === saved?.state.toLowerCase());
    if (saved && savedState) {
      setState((current) => current ?? savedState.name);
      setCity((current) => current ?? savedState.cities.find((candidate) => candidate.toLowerCase() === saved.city.toLowerCase()) ?? null);
      setStreet((current) => (current === '' ? saved.street : current));
    }
    const account = readPhone(userProfile);
    const national = account ? nationalNumberOf(account, entry.dialCode, entry.nationalNumberLength) : null;
    if (national) setPhone((current) => (current === '' ? national : current));
  }, [countries, userProfile]);

  const country = countries.find((entry) => entry.code === countryCode) ?? null;
  const stateOption = country?.states.find((entry) => entry.name === state) ?? null;
  const offline = useOffline(optionsQuery.error ?? save.error ?? quote.error);
  const restriction = getRestriction('cardsEnabled');

  const clearError = (field: DeliveryField) => setErrors((current) => ({ ...current, [field]: undefined }));
  const chooseCountry = (entry: DeliveryCountry) => {
    setCountryCode(entry.code);
    // States and cities belong to a country, cities to a state: a new parent clears what hung from it
    setState(null);
    setCity(null);
    setErrors((current) => ({ ...current, country: undefined, state: undefined, city: undefined, phone: undefined }));
  };

  const confirm = async () => {
    const found = validateDeliveryForm({ phone, countryCode, state, city, street }, country);
    setErrors(found);
    if (firstInvalid(found) !== null || !country || !state || !city || !request) {
      setFocusSignal((signal) => signal + 1);
      return;
    }
    const address: DeliveryAddress = {
      phone: nationalDigits(phone) ?? '',
      country: country.code,
      state,
      city,
      street: street.trim(),
      note: note.trim(),
      activationHelp: help,
    };
    try {
      await save.mutateAsync(address);
    } catch {
      // The banner above the button shows `save.error`; every field keeps its text
      return;
    }
    if (!quote.data || quote.isPlaceholderData) {
      showToast('Checking the total. Try again in a moment.');
      return;
    }
    setPurchase({ address, quote: quote.data });
    setPurchaseOpen(true);
  };

  const invalidCount = Object.values(errors).filter((message) => message !== undefined).length;
  const helpAction = { icon: CircleHelp, accessibilityLabel: 'Get help', onPress: () => router.push('/support/contact-support' as never) };
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/cards/request' as never));

  if (outcome.pendingView) return outcome.pendingView;

  const footer = (
    <>
      {invalidCount > 0 ? (
        // Heard, not seen: each field already shows its own message in red
        <Text accessibilityLiveRegion="polite" style={styles.announce}>
          {invalidCount === 1 ? '1 field needs attention.' : `${invalidCount} fields need attention.`}
        </Text>
      ) : null}
      {save.isError ? (
        <ErrorBanner message={requestErrorText(save.error, SAVE_FAILED)} onRetry={() => void confirm()} />
      ) : null}
      {offline ? (
        <Text variant="caption" color="textSecondary" align="center">
          {OFFLINE_REASON}
        </Text>
      ) : null}
      <Button
        label="Confirm address"
        icon={Check}
        onPress={() => void confirm()}
        loading={save.isPending}
        disabled={offline || !request || countries.length === 0}
        testID="delivery-confirm"
      />
    </>
  );

  return (
    <FormScreen
      testID="delivery-address-screen"
      header={<ScreenBar title="Delivery address" onBack={goBack} action={helpAction} />}
      footer={restriction || !request ? undefined : footer}
      errorFocusSignal={focusSignal}
    >
      <View style={styles.stack}>
        <Text color="textSecondary">Tell us where to deliver your physical card.</Text>
        <OfflineBanner error={optionsQuery.error} message="You're offline. Delivery options may be out of date." />

        {restriction ? (
          <NoticeCard icon={Lock} title="Cards are unavailable right now" body={restriction.message} />
        ) : !request ? (
          <EmptyState
            icon={Truck}
            title="Start from your card request"
            body="Choose your card first, then we'll ask where to send it."
            actionLabel="Request a card"
            onAction={() => router.replace('/cards/request' as never)}
          />
        ) : optionsQuery.isLoading ? (
          <DeliverySkeleton />
        ) : !country ? (
          <ErrorBanner message={OPTIONS_FAILED} onRetry={() => void optionsQuery.refetch()} />
        ) : (
          <>
            <NoticeCard icon={Truck} title="Physical card delivery" body="We deliver your card to the address below." />
            <View style={styles.fields}>
              <TextField
                label="Full name"
                icon={User}
                value={readHolderName(userProfile)}
                onChangeText={() => undefined}
                readOnly
                readOnlyReason={NAME_REASON}
                testID="delivery-name"
              />
              <PhoneField
                label="Phone number"
                required
                country={phoneCountry(country)}
                onPressCountry={() => setSheet('phone')}
                value={phone}
                onChangeText={(text) => {
                  setPhone(text);
                  clearError('phone');
                }}
                placeholder="812 345 6789"
                error={errors.phone}
                testID="delivery-phone"
              />
              <SelectField
                label="Country"
                required
                icon={Globe}
                value={country.name}
                helper={country.unavailableReason ?? undefined}
                error={errors.country}
                onPress={() => setSheet('country')}
                testID="delivery-country"
              />
              <SelectField
                label="State"
                required
                icon={MapPin}
                value={state ?? undefined}
                placeholder="Choose a state"
                error={errors.state}
                onPress={() => setSheet('state')}
                testID="delivery-state"
              />
              <SelectField
                label="City or LGA"
                required
                icon={Building2}
                value={city ?? undefined}
                placeholder="Choose a city or LGA"
                disabled={stateOption === null}
                disabledReason="Choose a state first."
                error={errors.city}
                onPress={() => setSheet('city')}
                testID="delivery-city"
              />
              <TextField
                label="Street address"
                required
                icon={House}
                value={street}
                onChangeText={(text) => {
                  setStreet(text);
                  clearError('street');
                }}
                clearable
                maxLength={MAX_STREET_LENGTH}
                autoComplete="street-address"
                textContentType="fullStreetAddress"
                error={errors.street}
                testID="delivery-street"
              />
              <TextField
                label="Delivery note"
                optional
                icon={Pencil}
                value={note}
                onChangeText={setNote}
                maxLength={MAX_NOTE_LENGTH}
                helper="Landmarks help the courier find you."
                testID="delivery-note"
              />
            </View>
            <Card style={styles.switchCard}>
              <SwitchRow
                icon={CircleHelp}
                title="Activation help (Optional)"
                description="Get help activating and setting up your card when it arrives."
                value={help}
                onValueChange={setHelp}
                testID="delivery-help"
              />
            </Card>
            <NoticeCard icon={Clock} title="Delivery time" body={country.deliveryTime} />
          </>
        )}
      </View>

      <PickerSheet
        visible={sheet === 'phone' || sheet === 'country'}
        onClose={() => setSheet(null)}
        title={sheet === 'phone' ? 'Country code' : 'Country'}
        items={countries}
        keyOf={(entry) => entry.code}
        titleOf={(entry) => entry.name}
        subtitleOf={(entry) => entry.unavailableReason ?? (sheet === 'phone' ? entry.dialCode : undefined)}
        keywordsOf={(entry) => entry.dialCode}
        leadingOf={(entry) => <Text>{entry.flag}</Text>}
        selectedKey={countryCode}
        onSelect={chooseCountry}
        searchLabel="Search countries"
        searchable={countries.length > 8}
      />
      <PickerSheet
        visible={sheet === 'state'}
        onClose={() => setSheet(null)}
        title="State"
        items={country?.states ?? []}
        keyOf={(entry) => entry.name}
        titleOf={(entry) => entry.name}
        selectedKey={state}
        onSelect={(entry) => {
          setState(entry.name);
          setCity(null);
          setErrors((current) => ({ ...current, state: undefined, city: undefined }));
        }}
        searchLabel="Search states"
      />
      <PickerSheet
        visible={sheet === 'city'}
        onClose={() => setSheet(null)}
        title="City or LGA"
        items={stateOption?.cities ?? []}
        keyOf={(entry) => entry}
        titleOf={(entry) => entry}
        selectedKey={city}
        onSelect={(entry) => {
          setCity(entry);
          clearError('city');
        }}
        searchLabel="Search cities and LGAs"
      />

      {purchase && request ? (
        <CardPurchase
          visible={purchaseOpen}
          onClose={() => setPurchaseOpen(false)}
          draft={request.draft}
          termsVersion={request.termsVersion}
          address={purchase.address}
          quote={purchase.quote}
          onSubmitted={outcome.onSubmitted}
          onUnknownOutcome={outcome.onUnknownOutcome}
        />
      ) : null}
    </FormScreen>
  );
}

/** The form's own layout while the countries load. */
function DeliverySkeleton() {
  return (
    <View style={styles.fields} accessible accessibilityLabel="Loading delivery options" accessibilityState={{ busy: true }}>
      <Skeleton height={64} radius={radii.card} />
      {[0, 1, 2, 3, 4].map((row) => (
        <Skeleton key={row} height={layout.inputHeight} radius={radii.input} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.stackGap, paddingTop: spacing.xs },
  fields: { gap: spacing.md },
  // The kit's SwitchRow has no side padding of its own: it is made for a screen's edge
  switchCard: { paddingHorizontal: layout.cardPadding },
  announce: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
