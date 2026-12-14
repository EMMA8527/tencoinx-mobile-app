import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Globe, WifiOff } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { Skeleton } from '@/components/ui/Skeleton';
import { layout, radii, spacing } from '@/constants/layout';
import { Wave } from './SignupBrand';
import { SignupTop } from './SignupTop';

export type SignupWaitingState = 'loading' | 'error' | 'closed';

export interface SignupWaitingProps {
  state: SignupWaitingState;
  onBack: () => void;
  onRetry: () => void;
  onLogin: () => void;
}

const FIELD_COUNT = 6;

/** What shows before the form can: no country list yet, no answer, or no open country. */
export function SignupWaiting({ state, onBack, onRetry, onLogin }: SignupWaitingProps) {
  return (
    <Screen header={<Wave corner="top" />} bottomInset={0} contentStyle={styles.body}>
      <Wave corner="bottom" />
      <SignupTop onBack={onBack} />
      {state === 'loading' ? (
        <View accessible accessibilityLabel="Loading the sign-up form" style={styles.form}>
          {Array.from({ length: FIELD_COUNT }, (_unused, index) => (
            <View key={index} style={styles.field}>
              <Skeleton width={110} height={14} />
              <Skeleton height={layout.inputHeight} radius={radii.input} />
            </View>
          ))}
        </View>
      ) : null}
      {state === 'error' ? (
        <View style={styles.message}>
          <EmptyState
            icon={WifiOff}
            title="We could not load the sign-up form"
            body="Check your connection and try again."
            actionLabel="Try again"
            onAction={onRetry}
          />
        </View>
      ) : null}
      {state === 'closed' ? (
        <View style={styles.message}>
          <EmptyState
            icon={Globe}
            title="Sign-up is not open yet"
            body="No country is open for new accounts right now. If you already have an account, you can log in."
            actionLabel="Log in"
            onAction={onLogin}
          />
          <Button label="Check again" variant="text" onPress={onRetry} style={styles.again} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flexGrow: 1, gap: spacing.md },
  form: { gap: spacing.lg },
  field: { gap: spacing.sm },
  message: { flexGrow: 1, justifyContent: 'center', paddingBottom: spacing.xxxl },
  again: { alignSelf: 'center' },
});
