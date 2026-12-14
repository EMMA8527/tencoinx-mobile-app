import React, { useCallback, useRef, useState } from 'react';
import { StyleSheet, View, type TextInput } from 'react-native';
import { ArrowRight, Lock, Mail, Ticket, User } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Checkbox, CheckboxLink } from '@/components/ui/Checkbox';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FormScreen } from '@/components/ui/FormScreen';
import { useFormFieldTarget } from '@/components/ui/formFocus';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { PhoneField } from '@/components/ui/PhoneField';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { SUPPORT_LINKS } from '@/constants/links';
import { layout, spacing } from '@/constants/layout';
import { useToast } from '@/hooks/useToast';
import type { FiatCurrenciesInfo } from '@/types/general';
import { openExternalLink } from '@/utils/openLink';
import { PasswordChecklist } from './PasswordChecklist';
import { Wave } from './SignupBrand';
import { EMAIL_MAX, FULL_NAME_MAX, INVITATION_CODE_MAX, PASSWORD_MAX } from './signupForm';
import { SignupTop } from './SignupTop';
import type { Signup } from './useSignup';

export interface SignupFormStepProps {
  signup: Signup;
  country: FiatCurrenciesInfo;
  countries: readonly FiatCurrenciesInfo[];
  onBack: () => void;
  onLogin: () => void;
}

/** iOS builds its suggested password from this, so a suggestion always passes the server's rule. */
const PASSWORD_RULES = `minlength: 8; maxlength: ${PASSWORD_MAX}; required: lower; required: digit;`;
const PHONE_TYPED_MAX = 24;

const countryKey = (item: FiatCurrenciesInfo) => item.id;
const countryName = (item: FiatCurrenciesInfo) => item.country;
const countryDialCode = (item: FiatCurrenciesInfo) => item.phonePrefix;
const countryWords = (item: FiatCurrenciesInfo) => `${item.countryCode} ${item.currencyCode}`;
const countryFlag = (item: FiatCurrenciesInfo) => <Text variant="title">{item.flag}</Text>;

export function SignupFormStep({ signup, country, countries, onBack, onLogin }: SignupFormStepProps) {
  const { values, errors, change, checkField, busy } = signup;
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [choosingCountry, setChoosingCountry] = useState(false);
  const phoneRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const invitationRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

  const open = useCallback(
    (url: string) => {
      openExternalLink(url).catch(() => toast('We could not open the page. Check your connection and try again.'));
    },
    [toast],
  );
  const openTerms = () => open(SUPPORT_LINKS.terms);
  const openPrivacy = () => open(SUPPORT_LINKS.privacy);

  return (
    <>
      <FormScreen
        errorFocusSignal={signup.errorFocusSignal}
        contentStyle={styles.form}
        // Behind the form and the status bar, so it is not cut off at the safe area
        header={<Wave corner="top" />}
        testID="signup-form"
      >
        <View style={[styles.column, { paddingBottom: insets.bottom + spacing.lg }, busy ? styles.locked : null]}>
          <Wave corner="bottom" />
          <SignupTop onBack={onBack} />
          <SignupBanner message={signup.banner} />
          <OfflineBanner
            error={undefined}
            message="You're offline. You can fill in the form now and continue when you're back online."
          />

          <TextField
            label="Full name"
            required
            icon={User}
            placeholder="Enter your full name"
            helper="As it appears on your ID. You need it to verify your identity."
            value={values.fullName}
            onChangeText={(text) => change('fullName', text)}
            onBlur={() => checkField('fullName')}
            error={errors.fullName}
            autoCapitalize="words"
            autoCorrect={false}
            autoComplete="name"
            textContentType="name"
            maxLength={FULL_NAME_MAX}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => phoneRef.current?.focus()}
            testID="signup-name"
          />
          <PhoneField
            ref={phoneRef}
            label="Phone number"
            required
            country={{ code: country.countryCode, name: country.country, dialCode: country.phonePrefix, flag: country.flag }}
            onPressCountry={() => setChoosingCountry(true)}
            placeholder="Enter phone number"
            value={values.phone}
            onChangeText={(text) => change('phone', text)}
            onBlur={() => checkField('phone')}
            error={errors.phone}
            maxLength={PHONE_TYPED_MAX}
            testID="signup-phone"
          />
          <TextField
            ref={emailRef}
            label="Email address"
            required
            icon={Mail}
            placeholder="Enter your email address"
            value={values.email}
            onChangeText={(text) => change('email', text)}
            onBlur={() => checkField('email')}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            maxLength={EMAIL_MAX}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => invitationRef.current?.focus()}
            testID="signup-email"
          />
          <TextField
            ref={invitationRef}
            label="Invitation code"
            optional
            icon={Ticket}
            placeholder="Enter invitation code"
            value={values.invitationCode}
            onChangeText={(text) => change('invitationCode', text)}
            onBlur={() => checkField('invitationCode')}
            error={errors.invitationCode}
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
            maxLength={INVITATION_CODE_MAX}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()}
            testID="signup-invitation"
          />
          <View style={styles.password}>
            <TextField
              ref={passwordRef}
              label="Password"
              required
              secure
              icon={Lock}
              placeholder="Create a password"
              value={values.password}
              onChangeText={(text) => change('password', text)}
              onBlur={() => checkField('password')}
              error={errors.password}
              helper={values.password === '' ? '8 or more characters, with a letter and a number.' : undefined}
              autoComplete="new-password"
              textContentType="newPassword"
              passwordRules={PASSWORD_RULES}
              maxLength={PASSWORD_MAX}
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => confirmRef.current?.focus()}
              testID="signup-password"
            />
            {values.password === '' ? null : <PasswordChecklist password={values.password} />}
          </View>
          <TextField
            ref={confirmRef}
            label="Confirm password"
            required
            secure
            icon={Lock}
            placeholder="Confirm your password"
            value={values.confirmPassword}
            onChangeText={(text) => change('confirmPassword', text)}
            onBlur={() => checkField('confirmPassword')}
            error={errors.confirmPassword}
            autoComplete="new-password"
            textContentType="newPassword"
            passwordRules={PASSWORD_RULES}
            maxLength={PASSWORD_MAX}
            returnKeyType="done"
            testID="signup-confirm"
          />

          <View>
            <Checkbox
              checked={values.acceptedTerms}
              onChange={(checked) => change('acceptedTerms', checked)}
              error={errors.acceptedTerms}
              accessibilityLabel="I agree to the TENCOINX Terms and Conditions, required"
              linkActions={[{ name: 'terms', label: 'Open Terms and Conditions', onPress: openTerms }]}
              label={
                <>
                  I agree to the TENCOINX <CheckboxLink onPress={openTerms}>Terms and Conditions</CheckboxLink>
                  <Text color="danger"> *</Text>
                </>
              }
              testID="signup-terms"
            />
            <Checkbox
              checked={values.acceptedPrivacy}
              onChange={(checked) => change('acceptedPrivacy', checked)}
              error={errors.acceptedPrivacy}
              accessibilityLabel="I agree to the TENCOINX Privacy Policy, required"
              linkActions={[{ name: 'privacy', label: 'Open Privacy Policy', onPress: openPrivacy }]}
              label={
                <>
                  I agree to the TENCOINX <CheckboxLink onPress={openPrivacy}>Privacy Policy</CheckboxLink>
                  <Text color="danger"> *</Text>
                </>
              }
              testID="signup-privacy"
            />
          </View>

          <Button
            label={signup.hasPin ? 'Create account' : 'Continue'}
            trailingIcon={ArrowRight}
            onPress={signup.continueForm}
            loading={busy}
            // Dimmed, not disabled: pressing it early lists what is missing
            style={signup.ready || busy ? undefined : styles.dimmed}
            testID="signup-continue"
          />
          <View style={styles.login}>
            <Text color="textSecondary">Already have an account?</Text>
            <Button label="Log in" variant="text" onPress={onLogin} style={styles.loginLink} testID="signup-login" />
          </View>
        </View>
      </FormScreen>
      <PickerSheet
        visible={choosingCountry}
        onClose={() => setChoosingCountry(false)}
        title="Choose your country"
        items={countries}
        keyOf={countryKey}
        titleOf={countryName}
        subtitleOf={countryDialCode}
        keywordsOf={countryWords}
        leadingOf={countryFlag}
        selectedKey={country.id}
        onSelect={signup.chooseCountry}
        searchLabel="Search countries"
        testID="signup-countries"
      />
    </>
  );
}

/** What no single field explains. It counts as a field with an error, so the form scrolls up to it. */
function SignupBanner({ message }: { message: string | null }) {
  const targetRef = useFormFieldTarget(message !== null);
  if (message === null) return null;
  return (
    <View ref={targetRef}>
      <ErrorBanner message={message} />
    </View>
  );
}

const styles = StyleSheet.create({
  // The bottom wave reaches the screen edge, so the padding sits on the column inside instead
  form: { paddingHorizontal: 0, paddingBottom: 0 },
  column: { flexGrow: 1, gap: spacing.md, paddingHorizontal: layout.screenPadding },
  // Nothing can change while the request that carries it is on its way
  locked: { pointerEvents: 'none' },
  password: { gap: spacing.sm },
  // The link is 44 tall, so it brings its own space; the design has one word space before it
  login: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: -spacing.md },
  loginLink: { marginLeft: -spacing.xs },
  dimmed: { opacity: 0.4 },
});
