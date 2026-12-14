import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowUpRight, Landmark, Plus } from 'lucide-react-native';
import { usePayoutAccounts } from '@/components/pay/methods/usePayout';
import type { PayoutAccount } from '@/components/pay/methods/payoutAccount';
import { useStepBack } from '@/components/pay/methods/useStepBack';
import { useApi } from '@/contexts/ApiContext';
import { useRemoteConfig } from '@/contexts/RemoteConfigContext';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, spacing } from '@/constants/layout';
import { AmountField } from '@/components/ui/AmountField';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FilterChip } from '@/components/ui/FilterChip';
import { FormScreen } from '@/components/ui/FormScreen';
import { InfoLine } from '@/components/ui/InfoLine';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { PinSheet } from '@/components/ui/PinSheet';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SummaryCard } from '@/components/ui/SummaryCard';
import { finalizeAmount, isPositiveAmount } from '@/components/ui/amountText';
import { requestErrorText, requestOutcome } from '@/components/ui/requestError';
import { useOffline } from '@/hooks/useOffline';
import { CryptoLogo } from '@/utils/crypto';
import { CoinMark } from '../transfer/CoinMark';
import { availableText, compareDecimals, formatCoinAmount, outgoingNote } from '../transfer/transferMath';
import { SellReview } from './SellReview';
import { COUNTRY_BLOCK, SellGate, nothingToSell } from './SellGate';
import { isCountryRefusal, type SellQuote } from './sale';
import type { SaleAttempt, SaleDetails } from './saleAttempt';
import { limitsText, maxToSell, percentOf, sellIssue } from './sellMath';
import type { SellOption } from './sellOptions';
import type { PlaceSaleResult } from './usePlaceSale';
import { useFiatText } from './useFiatText';
import { QUOTE_MAX_AGE_MS, useNetworkFee, useSellOptions, useSellQuote } from './useSellData';

export interface SellFlowProps {
  /** The coin a link asked for ("?coinId=USDT"). */
  wantedSymbol?: string;
  place: (details: SaleDetails, pin: string) => Promise<PlaceSaleResult>;
  onPlaced: (reference: string) => void;
  onUnknown: (attempt: SaleAttempt) => void;
  onLeave: () => void;
}

const PERCENTS = [25, 50, 75] as const;

const logoOf = (option: SellOption) => CryptoLogo(option.symbol, option.logoUrl ?? undefined);

/** Coin and network, amount, live price, bank account, review, PIN. */
export function SellFlow({ wantedSymbol, place, onPlaced, onUnknown, onLeave }: SellFlowProps) {
  const router = useRouter();
  const { balanceVisible } = useTheme();
  const { overview } = useApi();
  const { platformStatus } = useRemoteConfig();
  const fiatText = useFiatText();
  const coins = useSellOptions();
  const payout = usePayoutAccounts();

  const [optionId, setOptionId] = useState<string | null>(null);
  const [amountText, setAmountText] = useState('');
  const [accountId, setAccountId] = useState<string | null>(null);
  const [picker, setPicker] = useState<'coin' | 'account' | null>(null);
  const [errorSignal, setErrorSignal] = useState(0);
  /** What is under review. Fixed while it is, so a balance or account refresh cannot swap what the customer is approving. */
  const [review, setReview] = useState<{ option: SellOption; account: PayoutAccount } | null>(null);
  const [checkingPrice, setCheckingPrice] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  /** What the PIN approves: fixed when the sheet opens, whatever the live price does behind it. */
  const [approval, setApproval] = useState<{ quote: SellQuote; details: SaleDetails } | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [forgotPin, setForgotPin] = useState(false);
  const [result, setResult] = useState<PlaceSaleResult | null>(null);

  const wanted = wantedSymbol?.toUpperCase();
  const option =
    review?.option ??
    coins.options.find(({ id }) => id === optionId) ??
    coins.options.find(({ symbol }) => symbol.toUpperCase() === wanted) ??
    coins.options[0] ??
    null;

  const fee = useNetworkFee(option);
  const amount = finalizeAmount(amountText);
  const worth = overview?.crypto?.assets?.find(({ tokenSymbol }) => tokenSymbol.toUpperCase() === option?.symbol.toUpperCase());
  const limits = { min: platformStatus.cryptoSellMin, max: platformStatus.cryptoSellMax };
  const knownFee = fee.kind === 'known' ? fee.fee : null;
  const issue = option
    ? sellIssue(amount, {
        symbol: option.symbol,
        networkName: option.networkName,
        available: option.available,
        fee: knownFee,
        worth: worth ?? null,
        limits,
        balanceHidden: !balanceVisible,
      })
    : null;
  const sellable = isPositiveAmount(amount) && issue === null && fee.kind !== 'other-coin';
  const price = useSellQuote(option, sellable ? amount : '');

  // A sale is paid by bank transfer only (salePayoutAccount)
  const accounts = payout.accounts?.filter(({ kind }) => kind === 'bank');
  const account =
    review?.account ??
    accounts?.find(({ id }) => id === accountId) ??
    accounts?.find(({ isDefault }) => isDefault) ??
    accounts?.[0];
  const accountLabel = account ? `${account.providerName} ${account.maskedNumber}` : '';

  const requestError = coins.error ?? price.error;
  const offline = useOffline(requestError);
  const priceProblem = price.error
    ? requestErrorText(price.error, "We couldn't get a price. Check your connection and try again.")
    : null;

  const backToForm = useCallback(() => {
    setReview(null);
    setNotice(null);
  }, []);
  useStepBack(review && !pinOpen ? backToForm : null);

  const changeAmount = (next: string) => {
    // The coin is now the customer's choice: a balance refresh must not put another one first
    if (option) setOptionId(option.id);
    setAmountText(next);
  };
  const chooseAmount = (next: string | null) => {
    if (next !== null) changeAmount(next);
  };

  const confirm = async () => {
    if (!option || !account || checkingPrice) return;
    setCheckingPrice(true);
    try {
      const old = Date.now() - price.quotedAt > QUOTE_MAX_AGE_MS;
      const quote = old ? await price.refresh() : price.quote;
      // No new price: the review shows why
      if (!quote) return;
      setNotice(null);
      setResult(null);
      setApproval({
        quote,
        details: {
          token: option.symbol,
          network: option.slug,
          networkName: option.networkName,
          amount,
          minFiatAmount: quote.minFiatAmount,
          payoutAccountId: account.id,
          payoutLabel: accountLabel,
        },
      });
      setPinOpen(true);
    } finally {
      setCheckingPrice(false);
    }
  };

  const submit = async (pin: string) => {
    if (!approval) return;
    const placed = await place(approval.details, pin);
    if (placed.kind === 'price-moved') {
      setNotice(placed.message);
      // Before the review is seen again, so it cannot offer the price that was just refused
      await price.refresh();
    }
    setResult(placed);
    setPinOpen(false);
  };

  // Navigation waits until the sheet has left the screen
  const afterPin = () => {
    if (forgotPin) {
      setForgotPin(false);
      router.push('/profile/reset-pin');
    } else if (result?.kind === 'placed') onPlaced(result.reference);
    else if (result?.kind === 'unknown') onUnknown(result.attempt);
  };

  const bar = <ScreenBar title="Sell crypto" onBack={onLeave} />;

  if (review) {
    return (
      <>
        <SellReview
          option={review.option}
          amount={amount}
          fee={fee}
          price={price}
          priceProblem={issue ?? priceProblem}
          account={review.account}
          accountLabel={accountLabel}
          notice={notice}
          checking={checkingPrice}
          onBack={backToForm}
          onConfirm={() => void confirm()}
        />
        <PinSheet
          testID="sell-pin"
          visible={pinOpen}
          onClose={() => setPinOpen(false)}
          onClosed={afterPin}
          title="Confirm sale"
          amount={`${formatCoinAmount(amount)} ${review.option.symbol}`}
          recipient={
            approval
              ? `About ${fiatText(approval.quote.fiatAmount, approval.quote.fiatCurrency)} to ${approval.details.payoutLabel}`
              : undefined
          }
          onSubmit={submit}
          onForgotPin={() => {
            setForgotPin(true);
            setPinOpen(false);
          }}
        />
      </>
    );
  }

  if (price.error && isCountryRefusal(price.error)) {
    return (
      <FormScreen header={bar} testID="sell-country">
        <SellGate block={COUNTRY_BLOCK} />
      </FormScreen>
    );
  }

  if (!option) {
    return (
      <FormScreen header={bar} testID="sell-empty">
        <OfflineBanner error={coins.error} message="You're offline. Connect to sell." />
        {coins.loading ? (
          <ListSkeleton variant="list" rows={3} />
        ) : coins.error ? (
          <ErrorBanner
            message={requestErrorText(coins.error, "We couldn't load your coins. Check your connection and try again.")}
            onRetry={coins.retry}
          />
        ) : (
          <SellGate block={nothingToSell(coins.listed)} />
        )}
      </FormScreen>
    );
  }

  const sellableText = balanceVisible ? `${formatCoinAmount(option.available)} ${option.symbol}` : '••••••';
  const hasAvailable = compareDecimals(option.available, '0') === 1;
  const outgoing = outgoingNote(option, {
    symbol: option.symbol,
    networkName: option.networkName,
    balanceHidden: !balanceVisible,
  });

  const typed = isPositiveAmount(amount);
  const missing = errorSignal > 0 && !typed ? 'Enter how much you want to sell.' : undefined;
  const unavailable = wanted !== undefined && optionId === null && option.symbol.toUpperCase() !== wanted;

  return (
    <>
      <FormScreen
        testID="sell-form"
        errorFocusSignal={errorSignal}
        header={bar}
        footer={
          <Button
            label="Review sale"
            testID="sell-continue"
            onPress={() => {
              if (!typed) setErrorSignal((count) => count + 1);
              else if (price.quote && account) setReview({ option, account });
            }}
            loading={typed && sellable && price.loading}
            disabled={typed && (!price.quote || !account || offline)}
          />
        }
      >
        <OfflineBanner error={requestError} message="You're offline. Connect to sell." />
        {coins.error && !offline ? (
          <ErrorBanner message="We couldn't refresh your balances, so they may be out of date." onRetry={coins.retry} />
        ) : null}
        {unavailable ? <InfoLine text={`You have no ${wanted} that can be sold here. Choose from the coins you can sell.`} /> : null}

        <ListGroup header="You sell">
          <ListRow
            testID="sell-coin"
            leading={<CoinMark uri={logoOf(option)} name={option.symbol} />}
            title={option.symbol}
            subtitle={`On ${option.networkName}`}
            value={sellableText}
            subValue="Available"
            onPress={() => setPicker('coin')}
            accessibilityLabel={`Selling ${option.name} on ${option.networkName}. ${balanceVisible ? `${sellableText} available` : 'Balance hidden'}. Change coin or network`}
          />
        </ListGroup>
        {outgoing ? <InfoLine icon={ArrowUpRight} text={outgoing} testID="sell-outgoing" /> : null}

        <Card style={styles.amount}>
          <AmountField
            testID="sell-amount"
            label={`Amount to sell, in ${option.symbol}`}
            value={amountText}
            onChangeValue={changeAmount}
            maxDecimals={option.decimals}
            currencySymbol={option.symbol}
            balance={knownFee ? `Network fee about ${formatCoinAmount(knownFee)} ${option.symbol}` : undefined}
            onMax={knownFee && hasAvailable ? () => chooseAmount(maxToSell(option.available, knownFee, option.decimals)) : undefined}
            maxAccessibilityLabel="Sell the most you can, after the network fee"
            detail={limitsText(limits)}
            error={issue ?? missing}
          />
          {hasAvailable ? (
            <View style={styles.percents}>
              {PERCENTS.map((percent) => {
                const part = percentOf(option.available, percent, option.decimals);
                return (
                  <FilterChip
                    key={percent}
                    label={`${percent}%`}
                    role="button"
                    selected={part !== null && part === amount}
                    onPress={() => chooseAmount(part)}
                    accessibilityLabel={`Sell ${percent} percent of what's available`}
                  />
                );
              })}
            </View>
          ) : null}
        </Card>
        {fee.kind === 'unknown' ? (
          <InfoLine text="We can't estimate the network fee right now. It is added on top of the amount, so leave some of your balance for it." />
        ) : null}
        {fee.kind === 'other-coin' ? (
          <InfoLine
            tone="warning"
            text={`${option.networkName} charges its fee in ${fee.feeToken}, so ${option.symbol} can't be sold on it yet. Choose another network.`}
          />
        ) : null}

        {payout.accounts === undefined ? (
          payout.error ? (
            <ErrorBanner
              message={requestErrorText(payout.error, "We couldn't load your bank accounts. Check your connection and try again.")}
              onRetry={() => void payout.refetch()}
            />
          ) : (
            <ListSkeleton variant="list" rows={1} />
          )
        ) : (
          <ListGroup header="Paid to your bank" footer="Paid straight to this account, not to your TENCOINX wallet.">
            {account ? (
              <ListRow
                testID="sell-account"
                icon={Landmark}
                title={accountLabel}
                subtitle={account.holderName}
                onPress={() => setPicker('account')}
                accessibilityLabel={`Paid to ${accountLabel}, ${account.holderName}. Change account`}
              />
            ) : null}
            <ListRow
              testID="sell-add-account"
              icon={Plus}
              title="Add a bank account"
              subtitle="It must be in your verified name"
              onPress={() => router.push('/pay/payment-methods')}
            />
          </ListGroup>
        )}

        {typed && payout.accounts !== undefined && !account ? (
          <InfoLine tone="warning" text="Add a bank account to be paid into before you can sell." />
        ) : null}

        {sellable ? (
          priceProblem ? (
            <ErrorBanner
              message={priceProblem}
              onRetry={requestOutcome(price.error) === 'unknown' ? () => void price.refresh() : undefined}
            />
          ) : (
            <SummaryCard
              testID="sell-price"
              lines={[
                {
                  label: 'The least you can get',
                  value: price.quote ? fiatText(price.quote.minFiatAmount, price.quote.fiatCurrency) : null,
                },
              ]}
              totalLabel="You get about"
              total={price.quote ? fiatText(price.quote.fiatAmount, price.quote.fiatCurrency) : null}
              note="Live estimate, updated every 30 seconds"
              loading={price.loading && !price.quote}
            />
          )
        ) : null}
      </FormScreen>

      <PickerSheet
        testID="sell-coin-picker"
        visible={picker === 'coin'}
        onClose={() => setPicker(null)}
        title="Choose a coin to sell"
        items={coins.options}
        keyOf={({ id }) => id}
        titleOf={({ symbol, networkName }) => `${symbol} on ${networkName}`}
        subtitleOf={(item) => availableText(item, item.symbol, !balanceVisible)}
        leadingOf={(item) => <CoinMark uri={logoOf(item)} name={item.symbol} />}
        keywordsOf={({ name }) => name}
        selectedKey={option.id}
        searchable={coins.options.length > 6}
        searchLabel="Search your coins"
        onSelect={({ id }) => {
          if (id !== option.id) setAmountText('');
          setOptionId(id);
        }}
      />
      <PickerSheet
        testID="sell-account-picker"
        visible={picker === 'account'}
        onClose={() => setPicker(null)}
        title="Choose where you're paid"
        items={accounts ?? []}
        keyOf={({ id }) => id}
        titleOf={({ providerName, maskedNumber }) => `${providerName} ${maskedNumber}`}
        subtitleOf={({ holderName }) => holderName}
        selectedKey={account?.id}
        searchable={false}
        onSelect={({ id }) => setAccountId(id)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  amount: { paddingVertical: spacing.lg, gap: spacing.md },
  percents: { flexDirection: 'row', justifyContent: 'center', gap: layout.rowGap },
});
