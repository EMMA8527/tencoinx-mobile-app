import { useCallback, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { api } from '@/services/api';
import type { FiatCurrenciesInfo } from '@/types/general';
import { createAccount } from './createAccount';
import {
  EMPTY_SIGNUP,
  fieldError,
  internationalPhone,
  isFilledIn,
  normalizeFullName,
  signupErrors,
  type SignupErrors,
  type SignupField,
  type SignupValues,
} from './signupForm';
import { readAgreementVersions } from './signupReply';

export type SignupStep = 'form' | 'pin' | 'done';

const AGREEMENTS_UNAVAILABLE =
  'We could not load the current Terms and Privacy Policy. Check your connection and try again.';
const NO_ANSWER =
  'We did not get an answer, so your account may already exist. Check your connection and try again, or log in.';
/** Added to the server's "email already registered", which is also what a retry gets after an answer was lost. */
const EMAIL_TAKEN_HELP = 'Log in, or use a different email address.';

/** Nigeria first (DESIGN.md 12.7) when it is open, else the first country the server lists. */
function defaultCountry(countries: readonly FiatCurrenciesInfo[]): FiatCurrenciesInfo | undefined {
  return countries.find((country) => country.countryCode === 'NG') ?? countries[0];
}

/**
 * Everything the sign-up screen does: the form, the PIN, the request and where each answer lands. The password and PIN
 * live in component state only and are dropped as soon as the account exists.
 */
export function useSignup(countries: readonly FiatCurrenciesInfo[], invitationCode: string) {
  const { clearLocalAppData } = useAuth();
  const { setCurrency, language, setLanguage } = useTheme();

  const [step, setStep] = useState<SignupStep>('form');
  const [values, setValues] = useState<SignupValues>(() => ({ ...EMPTY_SIGNUP, invitationCode }));
  const [errors, setErrors] = useState<SignupErrors>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [errorFocusSignal, setErrorFocusSignal] = useState(0);
  const [chosenCountryId, setChosenCountryId] = useState<string | null>(null);
  /** Kept after a refused sign-up, so fixing an email does not mean choosing a PIN again. */
  const [pin, setPin] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // State updates land a render later; the ref stops a second tap in the same frame
  const inFlight = useRef(false);

  // Its own key: RemoteConfigContext clears the shared settings query while nobody is signed in.
  // Never refreshed behind the form: the versions sent must be the ones in force when the boxes were ticked.
  const { data: agreements, refetch: refetchAgreements } = useQuery({
    queryKey: ['signup', 'agreement-versions'],
    queryFn: async () => readAgreementVersions((await api.platform.getSettings()).data),
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
  });

  const country = useMemo(
    () => countries.find((item) => item.id === chosenCountryId) ?? defaultCountry(countries),
    [countries, chosenCountryId],
  );
  const callingCode = country?.phonePrefix ?? '';

  const change = useCallback(<F extends SignupField>(field: F, value: SignupValues[F]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({
      ...current,
      [field]: undefined,
      // "Passwords don't match" may be fixed from either field
      ...(field === 'password' ? { confirmPassword: undefined } : null),
    }));
  }, []);

  /** On leaving a field: only what was typed is judged, an empty field is left alone until Continue. */
  const checkField = useCallback(
    (field: SignupField) => {
      if (values[field] === '') return;
      const error = fieldError(field, values, callingCode);
      setErrors((current) => (current[field] === error ? current : { ...current, [field]: error ?? current[field] }));
    },
    [values, callingCode],
  );

  const chooseCountry = useCallback((next: FiatCurrenciesInfo) => {
    setChosenCountryId(next.id);
    setErrors((current) => ({ ...current, phone: undefined }));
  }, []);

  const showErrors = useCallback((next: SignupErrors) => {
    setErrors(next);
    setErrorFocusSignal((signal) => signal + 1);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  }, []);

  const showBanner = useCallback((message: string) => {
    setBanner(message);
    setErrorFocusSignal((signal) => signal + 1);
  }, []);

  const submit = useCallback(
    async (chosenPin: string) => {
      if (inFlight.current || !country) return;
      inFlight.current = true;
      setBusy(true);
      setBanner(null);
      try {
        const versions = agreements ?? (await refetchAgreements()).data;
        if (!versions) {
          showBanner(AGREEMENTS_UNAVAILABLE);
          setStep('form');
          return;
        }
        const code = values.invitationCode.trim();
        const outcome = await createAccount({
          fullName: normalizeFullName(values.fullName),
          email: values.email.trim(),
          phone: internationalPhone(callingCode, values.phone),
          country_id: country.id,
          ...(code === '' ? null : { invitationCode: code }),
          password: values.password,
          confirmPassword: values.confirmPassword,
          pin: chosenPin,
          confirmPin: chosenPin,
          ...versions,
        });

        if (outcome.kind === 'created') {
          setStep('done');
          setValues(EMPTY_SIGNUP);
          setPin(null);
          // The phone may hold another customer's data; the new account starts clean, keeping the language just used
          await clearLocalAppData();
          setCurrency({
            code: country.currencyCode,
            name: country.currencyName,
            symbol: country.symbol,
            flag: country.flag,
          });
          setLanguage(language);
          return;
        }

        setStep('form');
        switch (outcome.kind) {
          case 'fields': {
            const emailTaken = /already registered/i.test(outcome.errors.email ?? '');
            setBanner(outcome.message ?? null);
            showErrors(emailTaken ? { ...outcome.errors, email: `${outcome.errors.email} ${EMAIL_TAKEN_HELP}` } : outcome.errors);
            return;
          }
          case 'agreements':
            setValues((current) => ({ ...current, acceptedTerms: false, acceptedPrivacy: false }));
            showBanner(outcome.message);
            await refetchAgreements();
            return;
          case 'refused':
            showBanner(outcome.message);
            return;
          case 'unknown':
            showBanner(NO_ANSWER);
        }
      } finally {
        inFlight.current = false;
        setBusy(false);
      }
    },
    [agreements, callingCode, clearLocalAppData, country, language, refetchAgreements, setCurrency, setLanguage, showBanner, showErrors, values],
  );

  /** The form's one button: checks everything, then asks for a PIN, or sends again when one is already chosen. */
  const continueForm = useCallback(() => {
    if (inFlight.current) return;
    const next = signupErrors(values, callingCode);
    if (Object.keys(next).length > 0) {
      showErrors(next);
      return;
    }
    setErrors({});
    if (pin !== null) {
      void submit(pin);
      return;
    }
    setBanner(null);
    setStep('pin');
  }, [callingCode, pin, showErrors, submit, values]);

  const confirmPin = useCallback(
    (chosen: string) => {
      setPin(chosen);
      void submit(chosen);
    },
    [submit],
  );

  const backToForm = useCallback(() => {
    if (!inFlight.current) setStep('form');
  }, []);

  return {
    step,
    values,
    errors,
    banner,
    busy,
    country,
    errorFocusSignal,
    ready: isFilledIn(values),
    hasPin: pin !== null,
    change,
    checkField,
    chooseCountry,
    continueForm,
    confirmPin,
    backToForm,
  };
}

export type Signup = ReturnType<typeof useSignup>;
