import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type ScrollView, type TextInput } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AtSign, Check, ChevronDown, Lock, Mail, Phone, Ticket, User } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useApi } from '@/contexts/ApiContext';
import { layout, radii, spacing } from '@/constants/layout';
import { SUPPORT_LINKS } from '@/constants/links';
import { openExternalLink } from '@/utils/openLink';
import {
  EMPTY_SIGNUP_FORM,
  describeMissing,
  fieldFromServerMessage,
  firstErrorField,
  missingRequiredFields,
  toSignupPayload,
  validateSignup,
  type SignupErrors,
  type SignupField,
  type SignupFormValues,
} from '@/utils/signupForm';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { CountrySheet } from '@/components/auth/CountrySheet';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { PinPad } from '@/components/ui/PinPad';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import type { FiatCurrenciesInfo } from '@/types/general';

type SignupStep = 'form' | 'pin' | 'confirmPin' | 'done';

const PIN_LENGTH = 4;
const LOGIN: Href = '/auth/login';
const ONBOARDING: Href = '/auth/onboarding';

/** The home market is the default country; otherwise the first the API lists. */
function defaultCountry(countries: readonly FiatCurrenciesInfo[]): FiatCurrenciesInfo | null {
  return countries.find((country) => country.countryCode === 'NG') ?? countries[0] ?? null;
}

export default function SignupScreen() {
  const { colors, setCurrency, setLanguage } = useTheme();
  const { signup, clearLocalAppData } = useAuth();
  const { fiatCurrencies, fiatCurrenciesLoading, fiatCurrenciesError, refetchFiatCurrencies } = useApi();
  const router = useRouter();
  const { invitationCode: invitationParam } = useLocalSearchParams<{ invitationCode?: string }>();

  const [step, setStep] = useState<SignupStep>('form');
  const [values, setValues] = useState<SignupFormValues>(() => ({
    ...EMPTY_SIGNUP_FORM,
    invitationCode: typeof invitationParam === 'string' ? invitationParam.toUpperCase() : '',
  }));
  const [touched, setTouched] = useState<Partial<Record<SignupField, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState<SignupErrors>({});
  const [banner, setBanner] = useState('');
  const [missingNote, setMissingNote] = useState('');
  const [country, setCountry] = useState<FiatCurrenciesInfo | null>(null);
  const [countryOpen, setCountryOpen] = useState(false);

  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [shakeSignal, setShakeSignal] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const scrollRef = useRef<ScrollView | null>(null);
  const formY = useRef(0);
  const fieldY = useRef<Partial<Record<SignupField, number>>>({});
  const inputs = useRef<Partial<Record<SignupField, TextInput | null>>>({});

  // The country list loads asynchronously; pick the default once it arrives
  useEffect(() => {
    if (!country && fiatCurrencies.length > 0) setCountry(defaultCountry(fiatCurrencies));
  }, [country, fiatCurrencies]);

  const phonePrefix = country?.phonePrefix ?? '';
  const missing = useMemo(() => missingRequiredFields(values), [values]);
  const errors = useMemo(() => validateSignup(values, phonePrefix), [values, phonePrefix]);

  // Errors appear on blur and on Continue, never while the user is still typing the first time
  const errorFor = (field: SignupField): string | undefined => {
    if (serverErrors[field]) return serverErrors[field];
    if (field === 'phone' && !country && (touched.phone || submitted)) return 'Choose your country code.';
    return touched[field] || submitted ? errors[field] : undefined;
  };

  const setField = <K extends keyof SignupFormValues>(field: K, value: SignupFormValues[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setMissingNote('');
    if (serverErrors[field as SignupField]) setServerErrors((current) => ({ ...current, [field]: undefined }));
  };
  const blur = (field: SignupField) => setTouched((current) => ({ ...current, [field]: true }));
  const focusNext = (field: SignupField) => () => inputs.current[field]?.focus();

  const measureField = (field: SignupField) => (event: LayoutChangeEvent) => {
    fieldY.current[field] = event.nativeEvent.layout.y;
  };
  const scrollToField = (field: SignupField | undefined) => {
    const y = field ? formY.current + (fieldY.current[field] ?? 0) : 0;
    scrollRef.current?.scrollTo({ y: Math.max(0, y - 72), animated: true });
  };

  const handleCountrySelect = useCallback(
    (selected: FiatCurrenciesInfo) => {
      setCountry(selected);
      // The country also sets the app's currency and language, as the old picker did
      setCurrency({
        code: selected.currencyCode,
        name: selected.currencyName,
        symbol: selected.symbol,
        flag: selected.flag,
      });
      setLanguage(selected.lang);
      setCountryOpen(false);
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    },
    [setCurrency, setLanguage],
  );

  const handleBack = useCallback(() => {
    if (step === 'pin') {
      setPin('');
      setPinError('');
      setStep('form');
    } else if (step === 'confirmPin') {
      setConfirmPin('');
      setPinError('');
      setStep('pin');
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(ONBOARDING);
    }
  }, [router, step]);

  const handleContinue = useCallback(async () => {
    setSubmitted(true);
    setBanner('');
    if (missing.length > 0) {
      // A dimmed Continue still answers: it says what is missing
      setMissingNote(describeMissing(missing));
      scrollToField(missing[0]);
      return;
    }
    const firstError = firstErrorField(errors);
    if (firstError || !country) {
      scrollToField(firstError ?? 'phone');
      return;
    }
    await clearLocalAppData();
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setStep('pin');
  }, [clearLocalAppData, country, errors, missing]);

  const handlePinContinue = useCallback(() => {
    setPinError('');
    setStep('confirmPin');
  }, []);

  const handleCreateAccount = useCallback(async () => {
    if (isSubmitting || !country) return;
    if (pin !== confirmPin) {
      setPinError("PINs don't match. Enter the same PIN again.");
      setConfirmPin('');
      setShakeSignal((signal) => signal + 1);
      return;
    }
    setPinError('');
    setIsSubmitting(true);
    try {
      const result = await signup(toSignupPayload(values, { phonePrefix, countryId: country.id, pin, confirmPin }));
      if (result.success) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setStep('done');
        return;
      }
      failBackToForm(result.message);
    } catch (error: unknown) {
      failBackToForm(error instanceof Error ? error.message : '');
    } finally {
      setIsSubmitting(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirmPin, country, isSubmitting, phonePrefix, pin, signup, values]);

  /** The server rejects at the last step, so the user lands back on the form with everything still typed. */
  function failBackToForm(message: string | undefined) {
    const text = message?.trim() || "We couldn't create your account. Check your connection and try again.";
    const field = fieldFromServerMessage(text);
    setBanner(text);
    setServerErrors(field ? { [field]: text } : {});
    setPin('');
    setConfirmPin('');
    setStep('form');
    setTimeout(() => scrollToField(field ?? undefined), 0);
  }

  if (step === 'done') {
    return (
      <AuthScreen title="Account created" subtitle="Welcome to TENCOINX. Your account is ready: log in to get started.">
        <View style={styles.doneMark}>
          <View style={[styles.doneRing, { borderColor: colors.success, backgroundColor: colors.successSoft }]}>
            <Check size={32} color={colors.success} strokeWidth={2.25} />
          </View>
        </View>
        <Button label="Go to log in" onPress={() => router.replace(LOGIN)} icon={undefined} />
      </AuthScreen>
    );
  }

  if (step === 'pin' || step === 'confirmPin') {
    const confirming = step === 'confirmPin';
    const value = confirming ? confirmPin : pin;
    return (
      <AuthScreen
        onBack={handleBack}
        title={confirming ? 'Confirm your PIN' : 'Create your PIN'}
        subtitle={
          confirming
            ? 'Enter the same 4 digits again.'
            : "Choose 4 digits to confirm transactions and sign in quickly. Don't share them."
        }
      >
        <PinPad
          value={value}
          onChange={(next) => {
            setPinError('');
            if (confirming) setConfirmPin(next);
            else setPin(next);
          }}
          length={PIN_LENGTH}
          disabled={isSubmitting}
          error={pinError}
          shakeSignal={shakeSignal}
        />
        <Button
          label={confirming ? 'Create account' : 'Continue'}
          icon={undefined}
          loading={isSubmitting}
          disabled={value.length < PIN_LENGTH}
          onPress={confirming ? () => void handleCreateAccount() : handlePinContinue}
        />
      </AuthScreen>
    );
  }

  const openDocument = (url: string) => () => void openExternalLink(url);
  const agreementLink = (label: string, url: string) => (
    <Text
      variant="bodyStrong"
      color="primaryLight"
      accessibilityRole="link"
      accessibilityLabel={`Read the ${label}`}
      onPress={openDocument(url)}
      style={styles.link}
    >
      {label}
    </Text>
  );

  return (
    <AuthScreen
      onBack={handleBack}
      title="Create your account"
      subtitle="Join TENCOINX and enjoy secure crypto and fiat services across Africa."
      scrollRef={scrollRef}
    >
      {banner ? <ErrorBanner message={banner} /> : null}

      <View style={styles.form} onLayout={(event) => (formY.current = event.nativeEvent.layout.y)}>
        <View onLayout={measureField('fullName')}>
          <TextField
            ref={(node) => {
              inputs.current.fullName = node;
            }}
            label="Full name"
            required
            icon={User}
            placeholder="Enter your full name"
            hint="As it appears on your ID. You need it to verify your identity."
            value={values.fullName}
            onChangeText={(text) => setField('fullName', text)}
            onBlur={() => blur('fullName')}
            error={errorFor('fullName')}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            onSubmitEditing={focusNext('phone')}
          />
        </View>

        <View onLayout={measureField('phone')}>
          <TextField
            ref={(node) => {
              inputs.current.phone = node;
            }}
            label="Phone number"
            required
            icon={Phone}
            leading={
              <PressableScale
                accessibilityLabel={
                  country
                    ? `Country code, ${country.country}, ${country.phonePrefix.replace('+', 'plus ')}. Change country`
                    : 'Choose your country code'
                }
                onPress={() => setCountryOpen(true)}
                style={styles.countryHit}
                contentStyle={[styles.country, { borderRightColor: colors.border }]}
                testID="country-button"
              >
                {country ? (
                  <>
                    <Text style={styles.flag} importantForAccessibility="no">
                      {country.flag}
                    </Text>
                    <Text variant="bodyStrong" tabular>
                      {country.phonePrefix}
                    </Text>
                  </>
                ) : (
                  <Text variant="bodyStrong" color="textSecondary">
                    {fiatCurrenciesLoading ? 'Loading' : 'Country'}
                  </Text>
                )}
                <ChevronDown size={14} color={colors.textSecondary} strokeWidth={1.75} />
              </PressableScale>
            }
            placeholder="Enter phone number"
            value={values.phone}
            onChangeText={(text) => setField('phone', text)}
            onBlur={() => blur('phone')}
            error={errorFor('phone')}
            keyboardType="phone-pad"
            autoComplete="tel-national"
            textContentType="telephoneNumber"
          />
        </View>

        <View onLayout={measureField('email')}>
          <TextField
            ref={(node) => {
              inputs.current.email = node;
            }}
            label="Email address"
            required
            icon={Mail}
            placeholder="Enter your email address"
            value={values.email}
            onChangeText={(text) => setField('email', text)}
            onBlur={() => blur('email')}
            error={errorFor('email')}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            onSubmitEditing={focusNext('username')}
          />
        </View>

        {/* TODO(D-013): remove this field when the server generates the username. */}
        <View onLayout={measureField('username')}>
          <TextField
            ref={(node) => {
              inputs.current.username = node;
            }}
            label="Username"
            required
            icon={AtSign}
            placeholder="Choose a username"
            hint="Letters, numbers and underscores. It can't be changed later."
            value={values.username}
            onChangeText={(text) => setField('username', text.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase())}
            onBlur={() => blur('username')}
            error={errorFor('username')}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={20}
            returnKeyType="next"
            onSubmitEditing={focusNext('invitationCode')}
          />
        </View>

        <View onLayout={measureField('invitationCode')}>
          <TextField
            ref={(node) => {
              inputs.current.invitationCode = node;
            }}
            label="Invitation code"
            optional
            icon={Ticket}
            placeholder="Enter invitation code"
            value={values.invitationCode}
            onChangeText={(text) => setField('invitationCode', text.toUpperCase())}
            onBlur={() => blur('invitationCode')}
            error={errorFor('invitationCode')}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={32}
            returnKeyType="next"
            onSubmitEditing={focusNext('password')}
          />
        </View>

        <View onLayout={measureField('password')}>
          <TextField
            ref={(node) => {
              inputs.current.password = node;
            }}
            label="Password"
            required
            icon={Lock}
            secure
            placeholder="Create a password"
            hint="8 or more characters, with a letter and a number."
            value={values.password}
            onChangeText={(text) => setField('password', text)}
            onBlur={() => blur('password')}
            error={errorFor('password')}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="next"
            onSubmitEditing={focusNext('confirmPassword')}
          />
        </View>

        <View onLayout={measureField('confirmPassword')}>
          <TextField
            ref={(node) => {
              inputs.current.confirmPassword = node;
            }}
            label="Confirm password"
            required
            icon={Lock}
            secure
            placeholder="Confirm your password"
            value={values.confirmPassword}
            onChangeText={(text) => setField('confirmPassword', text)}
            onBlur={() => blur('confirmPassword')}
            error={errorFor('confirmPassword')}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
          />
        </View>
      </View>

      <View style={styles.checks}>
        <View onLayout={measureField('terms')}>
          <Checkbox
            checked={values.acceptTerms}
            onChange={(next) => setField('acceptTerms', next)}
            accessibilityLabel="I agree to the TENCOINX Terms and Conditions"
            error={submitted ? errors.terms : undefined}
            testID="agree-terms"
          >
            I agree to the TENCOINX {agreementLink('Terms and Conditions', SUPPORT_LINKS.terms)}
            <Text variant="body" color="danger">
              {' *'}
            </Text>
          </Checkbox>
        </View>
        <View onLayout={measureField('privacy')}>
          <Checkbox
            checked={values.acceptPrivacy}
            onChange={(next) => setField('acceptPrivacy', next)}
            accessibilityLabel="I agree to the TENCOINX Privacy Policy"
            error={submitted ? errors.privacy : undefined}
            testID="agree-privacy"
          >
            I agree to the TENCOINX {agreementLink('Privacy Policy', SUPPORT_LINKS.privacy)}
            <Text variant="body" color="danger">
              {' *'}
            </Text>
          </Checkbox>
        </View>
      </View>

      <View style={styles.actions}>
        {missingNote ? (
          <Text variant="caption" color="danger" align="center" accessibilityRole="alert" accessibilityLiveRegion="polite">
            {missingNote}
          </Text>
        ) : null}
        <Button
          label="Continue"
          icon={undefined}
          dimmed={missing.length > 0}
          onPress={() => void handleContinue()}
          testID="signup-continue"
        />
        <View style={styles.loginRow}>
          <Text variant="body" color="textSecondary">
            Already have an account?
          </Text>
          <PressableScale accessibilityRole="link" accessibilityLabel="Log in" onPress={() => router.replace(LOGIN)} style={styles.loginHit}>
            <Text variant="bodyStrong" color="primaryLight">
              Log in
            </Text>
          </PressableScale>
        </View>
      </View>

      <CountrySheet
        visible={countryOpen}
        onClose={() => setCountryOpen(false)}
        countries={fiatCurrencies}
        selectedId={country?.id}
        onSelect={handleCountrySelect}
        loading={fiatCurrenciesLoading}
        failed={fiatCurrenciesError}
        onRetry={() => void refetchFiatCurrencies()}
      />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
  checks: { marginTop: -spacing.xs },
  actions: { gap: spacing.md },
  link: { textDecorationLine: 'underline' },
  countryHit: { height: '100%' },
  country: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    height: '100%',
    paddingLeft: layout.cardPadding,
    paddingRight: 10,
    borderRightWidth: layout.hairline,
  },
  flag: { fontSize: 16, lineHeight: 20 },
  loginRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  loginHit: { minHeight: layout.touchTarget, justifyContent: 'center', paddingHorizontal: spacing.xs },
  doneMark: { alignItems: 'center', paddingVertical: spacing.lg },
  doneRing: {
    width: 72,
    height: 72,
    borderRadius: radii.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
