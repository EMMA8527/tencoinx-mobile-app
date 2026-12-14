import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, BackHandler, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { CircleAlert, Clock, Landmark, ShieldCheck } from 'lucide-react-native';
import uuid from 'react-native-uuid';
import { BuyForm, type BuyNotice } from '@/components/crypto/buy/BuyForm';
import { BuyReview } from '@/components/crypto/buy/BuyReview';
import { OrderView } from '@/components/crypto/buy/OrderView';
import {
  amountIssue,
  formatCrypto,
  formatFiat,
  isFinalStatus,
  limitText,
  orderPhase,
  type BuyAttempt,
  type SavedOrder,
} from '@/components/crypto/buy/order';
import { isRefusal, useBuyFlow } from '@/components/crypto/buy/useBuyFlow';
import { useBuyOrder, usePendingOrders } from '@/components/crypto/buy/useBuyOrders';
import { useBuyQuote } from '@/components/crypto/buy/useBuyQuote';
import { useNow } from '@/components/crypto/buy/useNow';
import { finalizeAmount, isPositiveAmount } from '@/components/ui/amountText';
import { EmptyState } from '@/components/ui/EmptyState';
import { InfoLine } from '@/components/ui/InfoLine';
import { PinSheet } from '@/components/ui/PinSheet';
import { requestErrorText } from '@/components/ui/requestError';
import { ResultState } from '@/components/ui/ResultState';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { layout, radii, spacing } from '@/constants/layout';
import { useAuth } from '@/contexts/AuthContext';
import { useCryptoApi } from '@/contexts/app/CryptoApiContext';
import { useRemoteConfig } from '@/contexts/RemoteConfigContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { isLocked } from '@/services/lockDevice';
import { useOffline } from '@/hooks/useOffline';

const TRADES_ROUTE = '/transaction/transactions?category=trade';
const DEFAULT_COIN = 'USDT';
/** The platform's maximum is 0, so the server refuses every amount (B333). */
const BUYS_CLOSED = "Buying crypto isn't open right now. Try again later.";

/**
 * Buy crypto. The customer places an order, then pays it by bank transfer to the account the server returns; the fiat
 * wallet is not involved (B159). The crypto always goes to the customer's own wallet, so no address is sent (B97).
 */
export default function BuyScreen() {
  const router = useRouter();
  const { coinId, reference } = useLocalSearchParams<{ coinId?: string; reference?: string }>();
  const { currency } = useTheme();
  const { user, userProfile } = useAuth();
  const { platformStatus } = useRemoteConfig();
  const { getRestriction } = useFeatureAccess();
  const { getBuyTradeAssets } = useCryptoApi();
  const userId = user?.id ?? null;

  const { view, memory, show, place, dropAttempt, applyStatus, markSent } = useBuyFlow(userId, reference);
  const [pinAttempt, setPinAttempt] = useState<BuyAttempt | null>(null);
  const [symbol, setSymbol] = useState<string | null>(null);
  const [chainId, setChainId] = useState<string | null>(null);
  const [amount, setAmount] = useState('');

  const profile = userProfile?.profile;
  // The server's own rule for a buy: a verified identity and a verified phone
  const verified = profile?.identityVerified === true && profile.phoneVerified === true;
  const paused = getRestriction('tradingEnabled')?.message ?? null;
  const onForm = view?.kind === 'form';

  const assets = useQuery({
    queryKey: ['api', 'trade-assets', 'buy', userId],
    queryFn: getBuyTradeAssets,
    enabled: verified && onForm,
  });
  const pending = usePendingOrders(onForm ? userId : null);

  const asset = useMemo(() => {
    const list = assets.data ?? [];
    const bySymbol = (wanted: string | null | undefined) =>
      wanted ? list.find((item) => item.symbol.toLowerCase() === wanted.toLowerCase()) : undefined;
    return bySymbol(symbol) ?? bySymbol(coinId) ?? bySymbol(DEFAULT_COIN) ?? list[0] ?? null;
  }, [assets.data, symbol, coinId]);
  const chain = asset?.blockchains.find((item) => item.blockchain === chainId) ?? asset?.blockchains[0] ?? null;

  const min = limitText('min', platformStatus.cryptoBuyMin);
  const max = limitText('max', platformStatus.cryptoBuyMax);
  const issue = amountIssue(amount, min, max);
  const fiat = (value: string) => formatFiat(value, currency.symbol);
  const typed = finalizeAmount(amount);
  const buysClosed = max !== null && !isPositiveAmount(max);
  // Not priced when it could not be bought: every price opens an order with the payment partner
  const { state: quote, refresh } = useBuyQuote(
    issue === null && asset && chain && verified && paused === null && (onForm || view?.kind === 'review')
      ? { token: asset.symbol, network: chain.blockchain, amount: typed, currency: currency.code }
      : null,
  );
  const now = useNow(quote.kind === 'ready');
  const quoteSecondsLeft = quote.kind === 'ready' ? Math.max(0, Math.ceil((quote.expiresAt - now) / 1000)) : null;

  const lastError = assets.error ?? (quote.kind === 'failed' ? quote.cause : null);
  const offline = useOffline(lastError);

  const leave = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  }, [router]);
  const openTrades = useCallback(() => router.push(TRADES_ROUTE), [router]);
  const showForm = useCallback(() => {
    setAmount('');
    show({ kind: 'form' });
  }, [show]);

  // Android's back button leaves the review for the form, as the arrow does
  const reviewing = view?.kind === 'review';
  useEffect(() => {
    if (!reviewing) return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      show({ kind: 'form' });
      return true;
    });
    return () => subscription.remove();
  }, [reviewing, show]);

  const review = () => {
    if (quote.kind !== 'ready' || !chain || quoteSecondsLeft === 0) return;
    const { token, network, cryptoAmount } = quote.quote;
    show({
      kind: 'review',
      attempt: {
        // One key per review: pressing twice, or a wrong PIN, can never place a second order
        idempotencyKey: String(uuid.v4()),
        token,
        network,
        networkName: chain.displayName,
        amount: typed,
        currency: quote.quote.currency,
        quotedCrypto: cryptoAmount,
        startedAt: Date.now(),
      },
    });
  };

  const submit = async (attempt: BuyAttempt, pin: string) => {
    try {
      await place(attempt, pin);
      setPinAttempt(null);
    } catch (error) {
      // After an unclear first try, a refusal (a wrong PIN) says nothing about the first one: keep following it up
      if (isRefusal(error) && view?.kind !== 'unknown') dropAttempt();
      throw error;
    }
  };

  const notices = useMemo<BuyNotice[]>(() => {
    const saved = memory?.orders ?? [];
    const known = new Set(saved.map((item) => item.order.reference));
    const elsewhere = (pending.data ?? []).filter((order) => !known.has(order.reference));
    const attempt = memory?.attempt;
    const symbolFor = (code: string) => (code === currency.code ? currency.symbol : `${code} `);
    return [
      ...saved.map((item) => ({
        key: item.order.reference,
        icon: Landmark,
        title: orderPhase(item, Date.now()) === 'pay' ? 'You have an order to pay' : 'You have an open order',
        body: `${formatCrypto(item.order.cryptoAmount, item.order.cryptoCurrency)} for ${formatFiat(item.order.fiatAmount, symbolFor(item.order.fiatCurrency))}. Open it to see its details.`,
        onPress: () => show({ kind: 'order', saved: item }),
      })),
      ...(attempt
        ? [
            {
              key: 'attempt',
              icon: Clock,
              title: 'We never confirmed your last order',
              body: `${formatCrypto(attempt.quotedCrypto, attempt.token)} for ${formatFiat(attempt.amount, symbolFor(attempt.currency))}. Open it to check.`,
              onPress: () => show({ kind: 'unknown', attempt }),
            },
          ]
        : []),
      ...elsewhere.slice(0, 1).map((order) => ({
        key: 'elsewhere',
        icon: Landmark,
        title: elsewhere.length === 1 ? 'You have another unpaid order' : `You have ${elsewhere.length} other unpaid orders`,
        body: 'Open it to see how to pay. If you leave it unpaid, it expires.',
        onPress: elsewhere.length === 1 ? () => show({ kind: 'opening', reference: order.reference }) : openTrades,
      })),
    ];
  }, [memory, pending.data, currency.code, currency.symbol, show, openTrades]);

  const renderView = (): React.ReactElement => {
    if (view === null || (view.kind === 'form' && profile === undefined)) return <LoadingScreen onBack={leave} />;

    switch (view.kind) {
      case 'opening':
        return (
          <OpeningOrder
            key={view.reference}
            reference={view.reference}
            onOpen={(saved) => show({ kind: 'order', saved })}
            onBack={leave}
          />
        );
      case 'order':
        return (
          <TrackedOrder
            // A new order starts its own checks
            key={view.saved.order.reference}
            saved={view.saved}
            currencySymbol={view.saved.order.fiatCurrency === currency.code ? currency.symbol : `${view.saved.order.fiatCurrency} `}
            onStatus={applyStatus}
            onMarkSent={() => markSent(view.saved)}
            onBack={leave}
            onBuyAgain={showForm}
            onSupport={() => router.push('/support/contact-support')}
          />
        );
      case 'unknown':
        return (
          <ResultState
            testID="buy-unknown"
            status="pending"
            title="We're not sure your order was placed"
            body="We got no clear answer. Nothing has been charged: you only pay when you send the transfer. Check with your PIN: if the order wasn't placed, it is placed then, and never twice."
            primary={{ label: 'Check my order', onPress: () => setPinAttempt(view.attempt) }}
            secondary={{ label: 'Start a new order', onPress: showForm }}
          >
            <Text color="textSecondary" align="center">
              {`${formatFiat(view.attempt.amount, currency.symbol)} for about ${formatCrypto(view.attempt.quotedCrypto, view.attempt.token)} on ${view.attempt.networkName}`}
            </Text>
          </ResultState>
        );
      case 'review':
        return (
          <BuyReview
            attempt={view.attempt}
            coinName={asset?.name ?? view.attempt.token}
            currencySymbol={currency.symbol}
            secondsLeft={quoteSecondsLeft ?? 0}
            onBack={() => show({ kind: 'form' })}
            onRequote={() => {
              refresh();
              show({ kind: 'form' });
            }}
            onConfirm={() => setPinAttempt(view.attempt)}
          />
        );
      case 'form':
        if (!verified) {
          return (
            <Screen testID="buy-unverified" header={<ScreenBar title="Buy crypto" onBack={leave} />} contentStyle={styles.centre}>
              <EmptyState
                icon={ShieldCheck}
                title="Verify your identity to buy crypto"
                body="You pay by transfer from a bank account in your verified name, so we need to know your name first."
                actionLabel="Verify identity"
                onAction={() => router.push('/kyc-verification/verification')}
              />
            </Screen>
          );
        }
        return (
          <BuyForm
            onBack={leave}
            currencySymbol={currency.symbol}
            notices={notices}
            paused={paused}
            offline={offline}
            error={lastError}
            assets={assets.data}
            assetsError={assets.error ? requestErrorText(assets.error, "We couldn't load the coins. Check your connection and try again.") : null}
            onRetryAssets={() => void assets.refetch()}
            asset={asset}
            chain={chain}
            onPickAsset={(item) => {
              setSymbol(item.symbol);
              setChainId(null);
            }}
            onPickChain={(item) => setChainId(item.blockchain)}
            amount={amount}
            onChangeAmount={setAmount}
            limits={
              buysClosed
                ? BUYS_CLOSED
                : min && max ? `From ${fiat(min)} to ${fiat(max)}` : min ? `At least ${fiat(min)}` : max ? `Up to ${fiat(max)}` : undefined
            }
            amountError={
              buysClosed && issue !== 'empty'
                ? BUYS_CLOSED
                : issue === 'below' && min
                ? `The least you can buy is ${fiat(min)}.`
                : issue === 'above' && max
                  ? `The most you can buy at once is ${fiat(max)}.`
                  : undefined
            }
            quote={quote}
            quoteSecondsLeft={quoteSecondsLeft}
            onRefreshQuote={refresh}
            onContinue={review}
          />
        );
    }
  };

  return (
    <>
      {renderView()}
      {/* Beside the views, not inside one: it slides away over whatever comes next */}
      <BuyPinSheet
        attempt={pinAttempt}
        currencySymbol={currency.symbol}
        onClose={() => setPinAttempt(null)}
        onSubmit={submit}
        onUnknown={(attempt) => {
          setPinAttempt(null);
          show({ kind: 'unknown', attempt });
        }}
      />
    </>
  );
}

interface OpeningOrderProps {
  reference: string;
  onOpen: (saved: SavedOrder) => void;
  onBack: () => void;
}

/** Reads an order placed on another phone, or before this phone's data was cleared, then hands it over. */
function OpeningOrder({ reference, onOpen, onBack }: OpeningOrderProps) {
  const { data, error, refetch } = useBuyOrder(reference);
  useEffect(() => {
    if (!data) return;
    // Nothing was agreed on this phone, so the order's own amount is the one to compare with
    onOpen({ order: data, quotedCrypto: data.cryptoAmount, networkName: data.network, markedSent: false });
    // Once per answer: `onOpen` replaces this view
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  if (!error) return <LoadingScreen onBack={onBack} />;
  return (
    <Screen testID="buy-order-error" header={<ScreenBar title="Buy crypto" onBack={onBack} />} contentStyle={styles.centre}>
      <EmptyState
        icon={CircleAlert}
        title="We couldn't open this order"
        body={requestErrorText(error, 'Check your connection and try again.')}
        actionLabel="Try again"
        onAction={() => void refetch()}
      />
    </Screen>
  );
}

interface TrackedOrderProps extends Omit<React.ComponentProps<typeof OrderView>, 'checkError' | 'checking' | 'onCheck'> {
  onStatus: (saved: SavedOrder, status: SavedOrder['order']['status']) => void;
}

/** Keeps the order on screen in step with the server. */
function TrackedOrder({ onStatus, ...props }: TrackedOrderProps) {
  const { saved } = props;
  const { data, error, isFetching, refetch } = useBuyOrder(saved.order.reference, !isFinalStatus(saved.order.status));
  useEffect(() => {
    if (data) onStatus(saved, data.status);
  }, [data, onStatus, saved]);

  // Back from the bank app: look at once instead of waiting for the next check
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      // Behind the lock it waits: the query refetches by itself when the app opens
      if (state === 'active' && !isLocked()) void refetch();
    });
    return () => subscription.remove();
  }, [refetch]);

  const [asked, setAsked] = useState(false);
  return (
    <OrderView
      {...props}
      checkError={error}
      // The button spins only for a check the customer asked for, not for each automatic one
      checking={asked && isFetching}
      onCheck={() => {
        setAsked(true);
        void refetch().finally(() => setAsked(false));
      }}
    />
  );
}

interface BuyPinSheetProps {
  attempt: BuyAttempt | null;
  currencySymbol: string;
  onClose: () => void;
  onSubmit: (attempt: BuyAttempt, pin: string) => Promise<void>;
  onUnknown: (attempt: BuyAttempt) => void;
}

function BuyPinSheet({ attempt, currencySymbol, onClose, onSubmit, onUnknown }: BuyPinSheetProps) {
  // Keeps the words on the sheet while it slides away
  const last = useRef<BuyAttempt | null>(null);
  if (attempt) last.current = attempt;
  const shown = last.current;
  if (!shown) return null;
  return (
    <PinSheet
      testID="buy-pin"
      visible={attempt !== null}
      onClose={onClose}
      title="Place your order"
      amount={formatFiat(shown.amount, currencySymbol)}
      recipient={`For ${formatCrypto(shown.quotedCrypto, shown.token)} on ${shown.networkName}`}
      onSubmit={(pin) => onSubmit(shown, pin)}
      onUnknownOutcome={() => onUnknown(shown)}
    >
      <InfoLine text="Nothing is charged now. You pay by bank transfer next." />
    </PinSheet>
  );
}

function LoadingScreen({ onBack }: { onBack: () => void }) {
  return (
    <Screen header={<ScreenBar title="Buy crypto" onBack={onBack} />}>
      <View accessible accessibilityLabel="Loading" accessibilityState={{ busy: true }} style={styles.loading}>
        <Skeleton height={120} radius={radii.hero} />
        <Skeleton height={layout.inputHeight} radius={radii.input} />
        <Skeleton height={layout.inputHeight} radius={radii.input} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  centre: { flexGrow: 1, justifyContent: 'center' },
  loading: { gap: spacing.lg, paddingTop: spacing.lg },
});
