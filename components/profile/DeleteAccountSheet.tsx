import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Checkbox } from '@/components/ui/Checkbox';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { InfoLine } from '@/components/ui/InfoLine';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { formatAmountDisplay } from '@/components/ui/amountText';
import { requestOutcome } from '@/components/ui/requestError';
import { useToast } from '@/hooks/useToast';
import { radii, spacing } from '@/constants/layout';
import { sortErrors, wrongSecret } from './profileErrors';
import type { HeldBalance } from './profileModel';
import type { ProfileActions } from './useProfileActions';

/** Whether any money is left in the account. `unknown` blocks too: closing must never strand a balance. */
export type MoneyCheck =
  | { state: 'checking' }
  | { state: 'unknown' }
  | { state: 'held'; balances: readonly HeldBalance[] }
  | { state: 'empty' };

interface DeleteAccountSheetProps {
  visible: boolean;
  onClose: () => void;
  money: MoneyCheck;
  onCheckMoney: () => void;
  actions: ProfileActions;
}

const RULES = [wrongSecret('password', "That isn't your password.")] as const;

const WHAT_HAPPENS = [
  "You're logged out on every device and can't log in to this account again.",
  "You can't open a new account with the same email address.",
  'We keep a record of your account and its transactions.',
];

/** "0.15650000" reads "0.1565"; text work only, so no digit is ever rounded. */
const trimZeros = (amount: string) => (amount.includes('.') ? amount.replace(/\.?0+$/, '') : amount);

const heldAmount = ({ amount, code, symbol }: HeldBalance) =>
  symbol ? `${symbol}${formatAmountDisplay(amount)}` : `${formatAmountDisplay(trimZeros(amount))} ${code}`;

export function DeleteAccountSheet({ visible, onClose, money, onCheckMoney, actions }: DeleteAccountSheetProps) {
  const router = useRouter();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [understood, setUnderstood] = useState(false);
  const [wrongPassword, setWrongPassword] = useState<string | undefined>();
  const next = useRef<(() => void) | null>(null);

  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    setPassword('');
    setUnderstood(false);
    setWrongPassword(undefined);
  }

  const leaveFor = (go: () => void) => {
    next.current = go;
    onClose();
  };

  const remove = async () => {
    setWrongPassword(undefined);
    try {
      await actions.deleteAccount(password);
    } catch (error) {
      const problem = sortErrors(error, { rules: RULES, unknown: '' }).fields.password;
      // Anything but a wrong password is the sheet's to show; with no answer it says so, never "failed"
      if (requestOutcome(error) === 'unknown' || !problem) throw error;
      setWrongPassword(problem);
      return;
    }
    toast('Your account was deleted', { tone: 'success' });
  };

  return (
    <ConfirmSheet
      visible={visible}
      onClose={onClose}
      onClosed={() => {
        const go = next.current;
        next.current = null;
        go?.();
      }}
      title="Delete your account?"
      confirmLabel="Delete account"
      cancelLabel="Keep my account"
      destructive
      confirmDisabled={money.state !== 'empty' || !understood || password === ''}
      onConfirm={remove}
      testID="delete-sheet"
    >
      {money.state === 'held' ? (
        <>
          <Text color="textSecondary">
            There is still money in your account. Move it out first, because you can&apos;t reach it after deleting.
          </Text>
          <ListGroup separatorInset={spacing.md}>
            {money.balances.map((balance) => (
              <ListRow
                key={`${balance.kind}-${balance.code}`}
                title={balance.name}
                subtitle={balance.kind === 'fiat' ? 'Withdraw it' : 'Send or sell it'}
                value={heldAmount(balance)}
                onPress={() =>
                  leaveFor(() => router.push(balance.kind === 'fiat' ? '/pay/withdraw-fiat' : '/(tabs)/assets'))
                }
              />
            ))}
          </ListGroup>
          <ListGroup>
            <ListRow
              title="Too little to move?"
              subtitle="Contact support"
              onPress={() => leaveFor(() => router.push('/support/contact-support'))}
            />
          </ListGroup>
        </>
      ) : (
        <>
          <View style={styles.list}>
            {WHAT_HAPPENS.map((line) => (
              <View key={line} style={styles.line}>
                <Text color="textSecondary" importantForAccessibility="no">
                  {'•'}
                </Text>
                <Text color="textSecondary" style={styles.lineText}>
                  {line}
                </Text>
              </View>
            ))}
          </View>
          {money.state === 'unknown' ? (
            <ErrorBanner
              message="We couldn't check your balances, and an account with money in it can't be deleted."
              onRetry={onCheckMoney}
            />
          ) : money.state === 'checking' ? (
            <View accessible accessibilityLabel="Checking your balances" style={styles.loading}>
              <Skeleton width="40%" height={13} radius={radii.headerButton} />
              <Skeleton width="100%" height={48} radius={radii.input} />
            </View>
          ) : (
            <>
              <InfoLine tone="warning" text="Let any deposit, withdrawal or trade in progress finish first." />
              <TextField
                secure
                label="Your password"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setWrongPassword(undefined);
                }}
                error={wrongPassword}
                autoComplete="current-password"
                textContentType="password"
                returnKeyType="done"
              />
              <Checkbox
                checked={understood}
                onChange={setUnderstood}
                label="I understand that this can't be undone."
              />
            </>
          )}
        </>
      )}
    </ConfirmSheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  line: { flexDirection: 'row', gap: spacing.sm },
  lineText: { flex: 1 },
  loading: { gap: spacing.sm },
});
