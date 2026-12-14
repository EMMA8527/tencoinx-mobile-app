import React from 'react';
import { Button } from '@/components/ui/Button';
import { DetailRows } from '@/components/ui/DetailRows';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FormScreen } from '@/components/ui/FormScreen';
import { InfoLine } from '@/components/ui/InfoLine';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SummaryCard } from '@/components/ui/SummaryCard';
import type { PayoutAccount } from '@/components/pay/methods/payoutAccount';
import { formatCoinAmount } from '../transfer/transferMath';
import { addDecimals } from './sellMath';
import type { SellOption } from './sellOptions';
import { useFiatText } from './useFiatText';
import type { NetworkFee, SellQuoteState } from './useSellData';

export interface SellReviewProps {
  option: SellOption;
  amount: string;
  fee: NetworkFee;
  price: SellQuoteState;
  priceProblem: string | null;
  account: PayoutAccount;
  accountLabel: string;
  /** The server refused the last price: said above the new one. */
  notice: string | null;
  checking: boolean;
  onBack: () => void;
  onConfirm: () => void;
}

/** The last look before the PIN: what leaves, what the bank gets, and where it goes. */
export function SellReview({
  option,
  amount,
  fee,
  price,
  priceProblem,
  account,
  accountLabel,
  notice,
  checking,
  onBack,
  onConfirm,
}: SellReviewProps) {
  const fiatText = useFiatText();
  const { quote } = price;
  const selling = `${formatCoinAmount(amount)} ${option.symbol}`;
  const total = fee.kind === 'known' ? addDecimals(amount, fee.fee) : null;
  const about = (value: string | null) => (value === null ? null : `About ${formatCoinAmount(value)} ${option.symbol}`);
  return (
    <FormScreen
      testID="sell-review"
      header={<ScreenBar title="Review sale" onBack={onBack} />}
      footer={
        <Button
          label={`Sell ${selling}`}
          onPress={onConfirm}
          disabled={!quote}
          loading={checking || (price.loading && !quote)}
          testID="sell-confirm"
        />
      }
    >
      {notice ? <InfoLine tone="warning" text={notice} /> : null}
      <SummaryCard
        lines={[
          { label: 'You sell', value: selling },
          { label: 'The least you can get', value: quote ? fiatText(quote.minFiatAmount, quote.fiatCurrency) : null },
        ]}
        totalLabel="You get about"
        total={quote ? fiatText(quote.fiatAmount, quote.fiatCurrency) : null}
        note="Live estimate. The price is set when you confirm."
        loading={price.loading && !quote}
      />
      {priceProblem ? <ErrorBanner message={priceProblem} onRetry={() => void price.refresh()} /> : null}
      <DetailRows
        rows={[
          { label: 'Network', value: option.networkName },
          { label: 'Network fee', value: fee.kind === 'known' ? about(fee.fee) : null },
          { label: 'Total from your wallet', value: about(total) },
          { label: 'Paid to', value: accountLabel },
          { label: 'Account name', value: account.holderName },
        ]}
      />
      <InfoLine text="Our payout partner pays this bank account directly. The money doesn't go to your TENCOINX wallet." />
      <InfoLine text="How long it takes depends on the network and your bank. We'll notify you when your crypto is received and when you're paid." />
      {quote ? (
        <InfoLine
          text={`If the price falls${quote.tolerancePercent ? ` more than ${quote.tolerancePercent}%` : ' too far'} before the sale is placed, nothing is sold.`}
        />
      ) : null}
    </FormScreen>
  );
}
