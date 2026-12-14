import React, { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { CodeInput } from '@/components/ui/CodeInput';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FormScreen } from '@/components/ui/FormScreen';
import { InfoLine } from '@/components/ui/InfoLine';
import { PhoneField } from '@/components/ui/PhoneField';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { requestErrorText, requestOutcome } from '@/components/ui/requestError';
import { ResultState } from '@/components/ui/ResultState';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { Text } from '@/components/ui/Text';
import {
  internationalDigits,
  maskPhone,
  OTHER_COUNTRY,
  phoneCountries,
  phoneError,
  splitPhone,
} from '@/components/verification/flow/phoneNumber';
import { StepBack } from '@/components/verification/flow/StepBack';
import { spacing } from '@/constants/layout';
import { useApi } from '@/contexts/ApiContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/useToast';

type Step = 'number' | 'code' | 'done';

const CODE_LENGTH = 6;
const RESEND_MS = 60_000;

/** Confirms a phone number with a code sent by SMS. Opened from Verification and from Profile, and goes back to either. */
export default function VerifyPhoneScreen() {
  const { userProfile, refreshUserProfile } = useAuth();
  const {
    sendPhoneOtp,
    sendPhoneOtpPending,
    verifyPhoneOtp,
    fiatCurrencies,
    fiatCurrenciesLoading,
    fiatCurrenciesError,
    refetchFiatCurrencies,
  } = useApi();
  const router = useRouter();
  const toast = useToast();

  const [step, setStep] = useState<Step>('number');
  const [pickedCountry, setPickedCountry] = useState<string | null>(null);
  const [typed, setTyped] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [numberError, setNumberError] = useState<string | null>(null);
  const [errorSignal, setErrorSignal] = useState(0);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState('');
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [checking, setChecking] = useState(false);
  const inFlight = useRef(false);

  const countries = useMemo(() => phoneCountries(fiatCurrencies), [fiatCurrencies]);
  const stored = useMemo(
    () => splitPhone(userProfile?.phone?.replace(/\D/g, '') || null, countries, userProfile?.profile.countryCode ?? ''),
    [countries, userProfile],
  );
  const country = countries.find((entry) => entry.code === pickedCountry) ?? stored.country;
  const national = typed ?? stored.national;

  // The code never outlives the screen being looked at
  useFocusEffect(useCallback(() => () => setCode(''), []));

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const failNumber = (message: string) => {
    setNumberError(message);
    setErrorSignal((count) => count + 1);
  };

  const sendCode = async () => {
    if (inFlight.current) return;
    const invalid = phoneError(country, national);
    if (invalid) {
      failNumber(invalid);
      return;
    }
    inFlight.current = true;
    setNumberError(null);
    try {
      const phoneNumber = internationalDigits(country, national);
      await sendPhoneOtp({ phoneNumber });
      setSentTo(phoneNumber);
      setResendAt(Date.now() + RESEND_MS);
      setCode('');
      setCodeError(null);
      setSendError(null);
      setStep('code');
    } catch (error) {
      failNumber(requestErrorText(error, 'We could not send the code. Check your connection, then try again.'));
    } finally {
      inFlight.current = false;
    }
  };

  const resend = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setSendError(null);
    try {
      await sendPhoneOtp({ phoneNumber: sentTo });
      setResendAt(Date.now() + RESEND_MS);
      setCode('');
      setCodeError(null);
      toast('New code sent');
    } catch (error) {
      setSendError(requestErrorText(error, 'We could not send a new code. Check your connection, then try again.'));
    } finally {
      inFlight.current = false;
    }
  };

  const verify = async (entered: string) => {
    if (inFlight.current || entered.length !== CODE_LENGTH) return;
    inFlight.current = true;
    setChecking(true);
    setCodeError(null);
    try {
      await verifyPhoneOtp({ code: entered });
      await refreshUserProfile();
      setCode('');
      setStep('done');
    } catch (error) {
      // No answer does not mean no change: the server is asked whether this number is now the verified one
      const fresh = requestOutcome(error) === 'unknown' ? await refreshUserProfile() : null;
      setCode('');
      if (fresh?.profile.phoneVerified && fresh.phone?.replace(/\D/g, '') === sentTo) {
        setStep('done');
      } else {
        setCodeError(requestErrorText(error, 'We could not check the code. Check your connection, then try again.'));
      }
    } finally {
      inFlight.current = false;
      setChecking(false);
    }
  };

  const changeNumber = () => {
    if (inFlight.current) return;
    setCode('');
    setCodeError(null);
    setSendError(null);
    setStep('number');
  };

  if (step === 'done') {
    return (
      <>
        <StepBack active={false} onBack={leave} />
        <ResultState
          status="success"
          title="Phone number verified"
          body={`${maskPhone(sentTo)} is now linked to your account.`}
          primary={{ label: 'Done', onPress: leave }}
          testID="phone-verified"
        />
      </>
    );
  }

  if (step === 'code') {
    return (
      <>
        <StepBack active onBack={changeNumber} />
        <FormScreen
          key="code"
          testID="phone-code"
          header={<ScreenBar title="Enter the code" onBack={checking ? undefined : changeNumber} />}
          footer={
            <Button
              label="Verify phone number"
              onPress={() => void verify(code)}
              loading={checking}
              disabled={code.length !== CODE_LENGTH}
              testID="verify-otp-btn"
            />
          }
        >
          <Text color="textSecondary" tabular>
            We sent a 6-digit code by SMS to {maskPhone(sentTo)}.
          </Text>
          <CodeInput
            value={code}
            onChange={(next) => {
              setCode(next);
              if (codeError) setCodeError(null);
            }}
            onComplete={(entered) => void verify(entered)}
            label="Code"
            error={codeError}
            disabled={checking}
            autoFocus
            resend={{ availableAt: resendAt, onResend: () => void resend(), sending: sendPhoneOtpPending }}
            testID="phone-otp"
          />
          {sendError ? <ErrorBanner message={sendError} /> : null}
          <Button variant="text" label="Change phone number" onPress={changeNumber} disabled={checking} style={styles.change} testID="change-number" />
        </FormScreen>
      </>
    );
  }

  return (
    <>
      <StepBack active={false} onBack={leave} />
      <FormScreen
        key="number"
        testID="phone-number"
        header={<ScreenBar title="Verify phone number" onBack={leave} />}
        errorFocusSignal={errorSignal}
        footer={
          <Button label="Send code" onPress={() => void sendCode()} loading={sendPhoneOtpPending} testID="send-otp-btn" />
        }
      >
        <Text color="textSecondary">We text you a 6-digit code to confirm the number is yours.</Text>
        <PhoneField
          label="Phone number"
          required
          country={country}
          onPressCountry={() => setPickerOpen(true)}
          value={national}
          onChangeText={(text) => {
            setTyped(text.replace(/[^\d+ ]/g, ''));
            if (numberError) setNumberError(null);
          }}
          helper={country.code === OTHER_COUNTRY.code ? 'Type the country code first, for example 44 for the UK.' : undefined}
          error={numberError ?? undefined}
          maxLength={20}
          returnKeyType="done"
          testID="phone-number-input"
        />
        <InfoLine text="A number can be linked to one TENCOINX account only." />
      </FormScreen>
      <PickerSheet
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Choose a country"
        items={countries}
        keyOf={(item) => item.code}
        titleOf={(item) => item.name}
        subtitleOf={(item) => (item.code === OTHER_COUNTRY.code ? 'Type the country code yourself' : item.dialCode)}
        leadingOf={(item) => (item.flag ? <Text>{item.flag}</Text> : null)}
        keywordsOf={(item) => item.dialCode}
        selectedKey={country.code}
        onSelect={(item) => {
          setTyped(national);
          setPickedCountry(item.code);
          setNumberError(null);
        }}
        searchLabel="Search countries"
        loading={fiatCurrenciesLoading}
        error={fiatCurrenciesError ? 'We could not load the country list. Check your connection, then try again.' : null}
        onRetry={() => void refetchFiatCurrencies()}
        testID="phone-country-picker"
      />
    </>
  );
}

// The text button's own side padding is pulled back so its label lines up with the fields
const styles = StyleSheet.create({ change: { marginLeft: -spacing.sm } });
