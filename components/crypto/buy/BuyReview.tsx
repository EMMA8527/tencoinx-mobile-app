import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DetailRows } from '@/components/ui/DetailRows';
import { FormScreen } from '@/components/ui/FormScreen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { StepFlow } from '@/components/ui/StepFlow';
import { SummaryCard } from '@/components/ui/SummaryCard';
import { layout, spacing } from '@/constants/layout';
import { formatCountdown, formatCrypto, formatFiat, type BuyAttempt } from './order';

export interface BuyReviewProps {
  attempt: BuyAttempt;
  coinName: string;
  currencySymbol: string;
  /** 0 once the price is too old to use. */
  secondsLeft: number;
  onBack: () => void;
  onRequote: () => void;
  onConfirm: () => void;
}

/** The last look before the PIN. Placing the order takes no money, and the screen says so. */
export function BuyReview({ attempt, coinName, currencySymbol, secondsLeft, onBack, onRequote, onConfirm }: BuyReviewProps) {
  const expired = secondsLeft === 0;
  return (
    <FormScreen
      testID="buy-review"
      header={<ScreenBar title="Review your order" onBack={onBack} />}
      footer={
        expired ? (
          <Button label="Get a new price" onPress={onRequote} testID="buy-requote" />
        ) : (
          <Button label="Place order" onPress={onConfirm} testID="buy-place" />
        )
      }
      contentStyle={styles.content}
    >
      <SummaryCard
        lines={[
          { label: 'Amount', value: formatFiat(attempt.amount, currencySymbol) },
          { label: 'Fee and VAT', value: 'Added next' },
        ]}
        totalLabel="You get"
        total={formatCrypto(attempt.quotedCrypto, attempt.token)}
        note={expired ? 'This price has expired.' : `Price expires in ${formatCountdown(secondsLeft)} or less`}
      />
      <DetailRows
        rows={[
          { label: 'Coin', value: `${coinName} (${attempt.token})` },
          { label: 'Network', value: attempt.networkName },
          { label: 'Goes to', value: 'Your TENCOINX wallet' },
          { label: 'Pay by', value: 'Bank transfer' },
        ]}
      />
      <View style={styles.section}>
        <SectionHeader title="What happens next" />
        <Card style={styles.card}>
          <StepFlow
            accessibilityLabel="What happens next"
            steps={[
              { title: 'Place the order', description: 'Nothing is charged now.' },
              {
                title: 'Send the bank transfer',
                description: 'We show the account and the exact total, with the fee and VAT. Use an account in your own name.',
              },
              { title: `Get your ${attempt.token}`, description: 'It is sent to your wallet once your transfer is confirmed.' },
            ]}
          />
        </Card>
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.sm },
  section: { gap: spacing.xs },
  card: { padding: layout.cardPadding },
});
