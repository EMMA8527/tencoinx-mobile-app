import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Coins, Network, PauseCircle, Receipt, type LucideIcon } from 'lucide-react-native';
import { AmountField } from '@/components/ui/AmountField';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FormScreen } from '@/components/ui/FormScreen';
import { InfoLine } from '@/components/ui/InfoLine';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SelectField } from '@/components/ui/SelectField';
import { Skeleton } from '@/components/ui/Skeleton';
import { SummaryCard } from '@/components/ui/SummaryCard';
import { layout, radii, spacing } from '@/constants/layout';
import type { TradeAsset, TradeAssetBlockchain } from '@/types/crypto';
import { CoinLogo } from './CoinLogo';
import { formatCountdown, formatCrypto, formatFiat } from './order';
import type { QuoteState } from './useBuyQuote';

export interface BuyNotice {
  key: string;
  icon: LucideIcon;
  title: string;
  body: string;
  onPress?: () => void;
}

export interface BuyFormProps {
  onBack: () => void;
  currencySymbol: string;
  /** Orders to go back to, above the form. */
  notices: readonly BuyNotice[];
  /** Why nobody can buy right now. The form stays readable; nothing can be priced or placed. */
  paused: string | null;
  offline: boolean;
  /** The last request that failed, for the offline banner. */
  error: unknown;
  assets: readonly TradeAsset[] | undefined;
  assetsError: string | null;
  onRetryAssets: () => void;
  asset: TradeAsset | null;
  chain: TradeAssetBlockchain | null;
  onPickAsset: (asset: TradeAsset) => void;
  onPickChain: (chain: TradeAssetBlockchain) => void;
  amount: string;
  onChangeAmount: (amount: string) => void;
  limits: string | undefined;
  amountError: string | undefined;
  quote: QuoteState;
  /** Seconds the price can still be used; 0 once it is too old. Null without a price. */
  quoteSecondsLeft: number | null;
  onRefreshQuote: () => void;
  onContinue: () => void;
}

type Picker = 'coin' | 'network' | null;

export function BuyForm(props: BuyFormProps) {
  const { onBack, assets, assetsError, asset, notices, paused, offline, error } = props;
  const [picker, setPicker] = useState<Picker>(null);
  const expired = props.quoteSecondsLeft === 0;
  const ready = props.quote.kind === 'ready' && !props.amountError && !paused && !offline;

  const footer = !asset ? null : expired ? (
    <Button label="Get a new price" onPress={props.onRefreshQuote} disabled={offline || paused !== null} testID="buy-requote" />
  ) : (
    <Button label="Continue" onPress={props.onContinue} disabled={!ready} testID="buy-continue" />
  );

  return (
    <FormScreen
      testID="buy-form"
      header={
        <>
          <ScreenBar title="Buy crypto" onBack={onBack} />
          <OfflineBanner error={error} message="You're offline. Connect to get a price and buy." style={styles.banner} />
        </>
      }
      footer={footer}
      contentStyle={styles.content}
    >
      {notices.map((notice) => (
        <NoticeCard
          key={notice.key}
          icon={notice.icon}
          title={notice.title}
          body={notice.body}
          onPress={notice.onPress}
          testID={`buy-notice-${notice.key}`}
        />
      ))}
      {paused ? <NoticeCard icon={PauseCircle} title="Buying is paused" body={paused} testID="buy-paused" /> : null}
      {assetsError ? <ErrorBanner message={assetsError} onRetry={props.onRetryAssets} /> : null}
      {assets === undefined ? (
        assetsError ? null : <FormSkeleton />
      ) : asset === null ? (
        <EmptyState icon={Coins} title="Nothing to buy right now" body="No coin is open for buying. Check again later." />
      ) : (
        <FormFields {...props} asset={asset} expired={expired} onOpen={setPicker} />
      )}

      <PickerSheet
        visible={picker === 'coin'}
        onClose={() => setPicker(null)}
        title="Choose a coin"
        items={assets ?? []}
        keyOf={(item) => item.symbol}
        titleOf={(item) => item.name}
        subtitleOf={(item) => item.symbol}
        leadingOf={(item) => <CoinLogo asset={item} size="row" />}
        selectedKey={asset?.symbol}
        onSelect={props.onPickAsset}
        searchable={(assets?.length ?? 0) > 8}
        searchLabel="Search coins"
        testID="buy-coin"
      />
      <PickerSheet
        visible={picker === 'network'}
        onClose={() => setPicker(null)}
        title="Choose a network"
        items={asset?.blockchains ?? []}
        keyOf={(item) => item.blockchain}
        titleOf={(item) => item.displayName}
        selectedKey={props.chain?.blockchain}
        onSelect={props.onPickChain}
        searchable={false}
        testID="buy-network"
      />
    </FormScreen>
  );
}

interface FormFieldsProps extends Omit<BuyFormProps, 'asset'> {
  asset: TradeAsset;
  expired: boolean;
  onOpen: (picker: Picker) => void;
}

function FormFields({ asset, chain, expired, onOpen, quote, ...props }: FormFieldsProps) {
  return (
    <>
      <AmountField
        value={props.amount}
        onChangeValue={props.onChangeAmount}
        maxDecimals={2}
        maxIntegerDigits={12}
        currencySymbol={props.currencySymbol}
        label="Amount to spend"
        detail={props.limits}
        error={props.amountError}
        containerStyle={styles.amount}
        testID="buy-amount"
      />
      <SelectField
        label="Coin"
        value={`${asset.name} (${asset.symbol})`}
        leading={<CoinLogo asset={asset} size="field" />}
        onPress={() => onOpen('coin')}
        testID="buy-coin-field"
      />
      <SelectField
        label="Network"
        value={chain?.displayName}
        placeholder="Choose a network"
        icon={Network}
        onPress={() => onOpen('network')}
        helper={`Your ${asset.symbol} goes to your own TENCOINX wallet on this network.`}
        testID="buy-network-field"
      />
      {quote.kind === 'failed' ? (
        <ErrorBanner message={quote.message} onRetry={quote.canRetry ? props.onRefreshQuote : undefined} />
      ) : quote.kind === 'idle' ? (
        props.amountError ? null : (
          <InfoLine icon={Receipt} text="Enter an amount to see what you get. You pay by bank transfer." />
        )
      ) : (
        <QuoteCard quote={quote} symbol={props.currencySymbol} secondsLeft={props.quoteSecondsLeft} expired={expired} />
      )}
    </>
  );
}

interface QuoteCardProps {
  quote: Extract<QuoteState, { kind: 'loading' | 'ready' }>;
  symbol: string;
  secondsLeft: number | null;
  expired: boolean;
}

function QuoteCard({ quote, symbol, secondsLeft, expired }: QuoteCardProps) {
  const price = quote.kind === 'ready' ? quote.quote : null;
  return (
    <View style={styles.quote}>
      <SummaryCard
        testID="buy-quote"
        loading={price === null}
        lines={[
          { label: 'Amount', value: price ? formatFiat(price.fiatAmount, symbol) : null },
          { label: 'Fee and VAT', value: 'Added next' },
        ]}
        totalLabel="You get"
        total={price ? formatCrypto(price.cryptoAmount, price.token) : null}
        note={
          expired
            ? 'This price has expired.'
            : secondsLeft === null
              ? undefined
              : `Price expires in ${formatCountdown(secondsLeft)} or less`
        }
      />
      <InfoLine text="The fee and VAT are set when you place the order. You see the exact total before you pay." />
    </View>
  );
}

function FormSkeleton() {
  return (
    <View accessible accessibilityLabel="Loading coins" accessibilityState={{ busy: true }} style={styles.skeleton}>
      <Skeleton width={140} height={32} style={styles.centred} />
      <Skeleton width={200} height={12} style={styles.centred} />
      <Skeleton height={layout.inputHeight} radius={radii.input} />
      <Skeleton height={layout.inputHeight} radius={radii.input} />
      <Skeleton height={120} radius={radii.hero} />
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { paddingHorizontal: layout.screenPadding, paddingBottom: spacing.sm },
  content: { paddingTop: spacing.sm },
  amount: { paddingVertical: spacing.xl },
  quote: { gap: spacing.sm, paddingTop: spacing.sm },
  skeleton: { gap: spacing.lg, paddingTop: spacing.xl },
  centred: { alignSelf: 'center' },
});
