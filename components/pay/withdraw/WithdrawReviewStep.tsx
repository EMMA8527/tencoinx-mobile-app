import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button } from '@/components/ui/Button';
import { DetailRows } from '@/components/ui/DetailRows';
import { FormScreen } from '@/components/ui/FormScreen';
import { InfoLine } from '@/components/ui/InfoLine';
import { PinSheet } from '@/components/ui/PinSheet';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SummaryCard } from '@/components/ui/SummaryCard';
import { Text } from '@/components/ui/Text';
import { layout } from '@/constants/layout';
import type { WithdrawReview } from './useWithdrawal';
import { accountTitle, type Money } from './WithdrawForm';

interface WithdrawReviewStepProps {
  review: WithdrawReview;
  money: Money;
  /** Opens the PIN pad straight away: confirming again after an unclear answer. */
  startWithPin: boolean;
  onBack: () => void;
  onSubmit: (pin: string) => Promise<void>;
  /** The PIN sheet has gone after a request that ended: show its outcome. */
  onSettled: () => void;
}

/** The last look before money moves, then the PIN. */
export function WithdrawReviewStep({ review, money, startWithPin, onBack, onSubmit, onSettled }: WithdrawReviewStepProps) {
  const { account, quote, feePercent } = review;
  const [pinOpen, setPinOpen] = useState(startWithPin);
  const [settled, setSettled] = useState(false);
  const isBank = account.kind === 'bank';

  const settle = () => {
    setSettled(true);
    setPinOpen(false);
  };

  return (
    <>
      <FormScreen
        header={<ScreenBar title="Review withdrawal" onBack={settled ? undefined : onBack} />}
        contentStyle={styles.body}
        footer={
          <Button
            label={`Withdraw ${money(quote.amount)}`}
            onPress={() => setPinOpen(true)}
            disabled={pinOpen || settled}
            testID="withdraw"
          />
        }
      >
        <SummaryCard
          lines={[
            { label: 'Arrives in your account', value: money(quote.amount) },
            { label: `Fee (${feePercent}%)`, value: money(quote.fee) },
          ]}
          totalLabel="Leaves your wallet"
          total={money(quote.total)}
        />
        <DetailRows
          rows={[
            { label: isBank ? 'Bank' : 'Network', value: account.providerName },
            { label: isBank ? 'Account number' : 'Phone number', value: account.maskedNumber },
            { label: 'Account name', value: account.holderName || null },
          ]}
        />
        <InfoLine tone="warning" text="Check the account. A withdrawal can't be reversed once it's sent." />
      </FormScreen>
      <PinSheet
        visible={pinOpen}
        onClose={() => setPinOpen(false)}
        onClosed={() => {
          if (settled) onSettled();
        }}
        title="Confirm withdrawal"
        amount={money(quote.amount)}
        recipient={`To ${accountTitle(account)}`}
        onSubmit={async (pin) => {
          await onSubmit(pin);
          settle();
        }}
        onUnknownOutcome={settle}
      >
        <Text variant="caption" color="textSecondary" align="center" tabular>
          {`${money(quote.total)} leaves your wallet, with the fee`}
        </Text>
      </PinSheet>
    </>
  );
}

const styles = StyleSheet.create({ body: { gap: layout.sectionGap } });
