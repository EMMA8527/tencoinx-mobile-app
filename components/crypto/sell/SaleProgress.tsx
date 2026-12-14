import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { OVERVIEW_QUERY_KEY } from '@/contexts/ApiContext';
import { spacing } from '@/constants/layout';
import { Card } from '@/components/ui/Card';
import { DetailRows } from '@/components/ui/DetailRows';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { InfoLine } from '@/components/ui/InfoLine';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import { ResultState } from '@/components/ui/ResultState';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { StepFlow } from '@/components/ui/StepFlow';
import { requestErrorText } from '@/components/ui/requestError';
import { formatCoinAmount } from '../transfer/transferMath';
import { describeSale, type Sale } from './sale';
import { useFiatText } from './useFiatText';
import { useSale } from './useSalePolling';

export interface SaleProgressProps {
  reference: string;
  onDone: () => void;
  onSeeTransactions: () => void;
}

/** One sale, followed until the server calls it finished. */
export function SaleProgress({ reference, onDone, onSeeTransactions }: SaleProgressProps) {
  const query = useSale(reference);
  const queryClient = useQueryClient();
  const sale = query.data;

  // Balances and lists change when the sale moves
  const state = sale?.state;
  const lastState = useRef(state);
  useEffect(() => {
    if (state === lastState.current) return;
    const moved = lastState.current !== undefined;
    lastState.current = state;
    if (!moved) return;
    for (const queryKey of [['api', 'trade-transactions'], ['api', 'withdrawable-assets-query'], OVERVIEW_QUERY_KEY]) {
      void queryClient.invalidateQueries({ queryKey });
    }
  }, [state, queryClient]);

  if (!sale) {
    return (
      <Screen testID="sale-loading" header={<ScreenBar title="Your sale" onBack={onDone} />} contentStyle={styles.gap}>
        {query.isError ? (
          <>
            <ErrorBanner
              message={requestErrorText(query.error, "We couldn't load this sale. It is still saved in your transactions.")}
              onRetry={() => void query.refetch()}
            />
            <DetailRows rows={[{ label: 'Reference', value: reference, copyLabel: 'Copy reference', overflow: 'middle' }]} />
          </>
        ) : (
          <ListSkeleton variant="list" rows={4} />
        )}
      </Screen>
    );
  }
  return <SaleDetails sale={sale} stale={query.isError} onDone={onDone} onSeeTransactions={onSeeTransactions} />;
}

interface SaleDetailsProps extends Omit<SaleProgressProps, 'reference'> {
  sale: Sale;
  /** The last check got no answer: what is shown may be behind. */
  stale: boolean;
}

function SaleDetails({ sale, stale, onDone, onSeeTransactions }: SaleDetailsProps) {
  const fiatText = useFiatText();
  const view = describeSale(sale);
  const failed = view.status === 'failed';
  const fiat = fiatText(sale.fiatAmount, sale.fiatCurrency);
  // Until the bank is paid, the figure is what the sale was priced at
  const payout = fiat !== null && view.status === 'pending' ? `About ${fiat}` : fiat;
  const coins = (amount: string | null) => (amount === null ? null : `${formatCoinAmount(amount)} ${sale.symbol}`);
  return (
    <ResultState
      testID="sale-progress"
      status={view.status}
      title={view.title}
      amount={failed ? (coins(sale.cryptoAmount) ?? undefined) : (payout ?? undefined)}
      body={view.body}
      primary={{ label: 'Done', onPress: onDone }}
      secondary={{ label: 'See in transactions', onPress: onSeeTransactions }}
    >
      <View style={styles.gap}>
        {stale && !view.settled ? (
          <InfoLine tone="warning" text="We couldn't check for an update just now. We'll keep trying while this is open." />
        ) : null}
        {view.steps ? (
          <Card style={styles.steps}>
            <StepFlow steps={view.steps} accessibilityLabel="Sale progress" testID="sale-steps" />
          </Card>
        ) : null}
        <DetailRows
          rows={[
            { label: failed ? 'Sale amount' : 'You sold', value: coins(sale.cryptoAmount) },
            // A failed sale may have ended before anything left the wallet
            ...(failed
              ? []
              : [
                  { label: 'Network fee', value: coins(sale.networkFee) },
                  { label: 'Total from your wallet', value: coins(sale.sendAmount) },
                ]),
            { label: 'Bank account', value: sale.paidTo },
            { label: 'Reference', value: sale.reference, copyLabel: 'Copy reference', overflow: 'middle' },
          ]}
        />
      </View>
    </ResultState>
  );
}

const styles = StyleSheet.create({ gap: { gap: spacing.md }, steps: { padding: spacing.lg } });
