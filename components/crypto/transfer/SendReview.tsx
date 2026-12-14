import React from 'react';
import { StyleSheet } from 'react-native';
import { TriangleAlert } from 'lucide-react-native';
import { layout, spacing } from '@/constants/layout';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DetailRows } from '@/components/ui/DetailRows';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FormScreen } from '@/components/ui/FormScreen';
import { InfoLine } from '@/components/ui/InfoLine';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SummaryCard } from '@/components/ui/SummaryCard';
import { Text } from '@/components/ui/Text';
import { AddressGroups } from './AddressGroups';
import { formatCoinAmount, type SendQuote } from './transferMath';

export interface SendReviewProps {
  symbol: string;
  coinName: string;
  networkName: string;
  address: string;
  /** Plain decimal string. */
  amount: string;
  /** The dollar value of what arrives, or null when the coin has no price. */
  receivesUsd: string | null;
  quote: SendQuote | null;
  isQuoting: boolean;
  /** Blocks the send: no estimate, or one that leaves nothing to arrive. */
  quoteProblem: string | null;
  /** Only when asking again could help. */
  onRetryQuote?: () => void;
  onBack: () => void;
  onConfirm: () => void;
}

/** The last look before the PIN: what leaves, what arrives, and the whole address in groups to compare. */
export function SendReview({
  symbol,
  coinName,
  networkName,
  address,
  amount,
  receivesUsd,
  quote,
  isQuoting,
  quoteProblem,
  onRetryQuote,
  onBack,
  onConfirm,
}: SendReviewProps) {
  const sending = `${formatCoinAmount(amount)} ${symbol}`;
  return (
    <FormScreen
      testID="send-review"
      header={<ScreenBar title="Review send" onBack={onBack} />}
      footer={
        <Button
          label={`Send ${sending}`}
          onPress={onConfirm}
          disabled={!quote || quoteProblem !== null}
          loading={isQuoting}
          testID="send-confirm"
        />
      }
    >
      <SummaryCard
        lines={[
          { label: 'You send', value: sending },
          { label: 'Network fee (estimate)', value: quote ? `${formatCoinAmount(quote.fee)} ${quote.feeToken}` : null },
        ]}
        totalLabel="They get about"
        total={quote ? `${formatCoinAmount(quote.receives)} ${symbol}` : null}
        note={receivesUsd ? `≈ $${receivesUsd}` : undefined}
        loading={isQuoting && !quote}
      />
      {quoteProblem ? <ErrorBanner message={quoteProblem} onRetry={onRetryQuote} /> : null}

      <Card style={styles.address}>
        <Text variant="bodyStrong" accessibilityRole="header">
          {`To this ${networkName} address`}
        </Text>
        <AddressGroups address={address} label="Recipient's address" />
        <InfoLine text="Compare every group with the address you were given." />
      </Card>

      <DetailRows
        rows={[
          { label: 'Coin', value: coinName === symbol ? symbol : `${coinName} (${symbol})` },
          { label: 'Network', value: networkName },
        ]}
      />
      <InfoLine
        icon={TriangleAlert}
        tone="warning"
        text={`Crypto sends can't be reversed. Make sure this address takes ${symbol} on ${networkName}.`}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  address: { padding: layout.cardPadding, gap: spacing.md },
});
