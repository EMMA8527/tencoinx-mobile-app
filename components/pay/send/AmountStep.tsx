import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AmountField } from '@/components/ui/AmountField';
import { Button } from '@/components/ui/Button';
import { FormScreen } from '@/components/ui/FormScreen';
import { HeroCard } from '@/components/ui/HeroCard';
import { InfoLine } from '@/components/ui/InfoLine';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { TextField } from '@/components/ui/TextField';
import { layout, spacing } from '@/constants/layout';
import { RecipientCard } from './RecipientCard';
import type { Recipient } from './sendData';

/** SendMoneyDto.note. */
const NOTE_MAX_LENGTH = 200;

export interface AmountStepProps {
  recipient: Recipient;
  onChangeRecipient: () => void;
  amount: string;
  onChangeAmount: (amount: string) => void;
  currencySymbol: string;
  currencyName: string;
  balanceText: string | null;
  balanceLoading: boolean;
  limitsText: string | undefined;
  error: string | undefined;
  onMax: (() => void) | undefined;
  note: string;
  onChangeNote: (note: string) => void;
  errorFocusSignal: number;
  onReview: () => void;
  offline: boolean;
  offlineError: unknown;
  onReconnect: () => void;
  reconnecting: boolean;
}

/** Step 2: how much, and an optional note. The amount is the screen's one gold-edged card. */
export function AmountStep({
  recipient,
  onChangeRecipient,
  amount,
  onChangeAmount,
  currencySymbol,
  currencyName,
  balanceText,
  balanceLoading,
  limitsText,
  error,
  onMax,
  note,
  onChangeNote,
  errorFocusSignal,
  onReview,
  offline,
  offlineError,
  onReconnect,
  reconnecting,
}: AmountStepProps) {
  return (
    <FormScreen
      testID="send-amount-screen"
      header={<ScreenBar title="Send money" onBack={onChangeRecipient} />}
      errorFocusSignal={errorFocusSignal}
      contentStyle={styles.content}
      footer={
        offline ? (
          <Button label="Try to reconnect" onPress={onReconnect} loading={reconnecting} />
        ) : (
          <Button label="Review" onPress={onReview} testID="send-button" />
        )
      }
    >
      <OfflineBanner error={offlineError} message="You're offline. You can send once you're connected." />
      <RecipientCard recipient={recipient} onChange={onChangeRecipient} />
      <HeroCard style={styles.hero}>
        <AmountField
          label={`Amount to send, in ${currencyName}`}
          value={amount}
          onChangeValue={onChangeAmount}
          maxDecimals={2}
          currencySymbol={currencySymbol}
          placeholder="0.00"
          balance={balanceText ?? undefined}
          onMax={onMax}
          maxAccessibilityLabel="Send the most you can"
          detail={limitsText}
          error={error}
          autoFocus
          returnKeyType="done"
          testID="send-amount-input"
        />
        {balanceLoading ? (
          <View accessibilityLabel="Loading your balance">
            <Skeleton width="40%" height={14} style={styles.balance} />
          </View>
        ) : null}
      </HeroCard>
      <TextField
        label="Note"
        containerStyle={styles.note}
        optional
        value={note}
        onChangeText={onChangeNote}
        placeholder="What it's for"
        helper="Saved with the transfer."
        maxLength={NOTE_MAX_LENGTH}
        returnKeyType="done"
        testID="send-note-input"
      />
      <InfoLine text="Check the name first. You can't cancel a transfer once it's sent." />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.sm },
  hero: { padding: layout.heroPadding },
  note: { marginTop: spacing.sm },
  balance: { alignSelf: 'center' },
});
