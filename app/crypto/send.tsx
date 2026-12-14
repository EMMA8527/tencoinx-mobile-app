import React, { useEffect, useRef, useState } from 'react';
import { BackHandler } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Wallet } from 'lucide-react-native';
import uuid from 'react-native-uuid';
import { useCryptoApi } from '@/contexts/app/CryptoApiContext';
import { useOffline } from '@/hooks/useOffline';
import { Card } from '@/components/ui/Card';
import { DetailRows } from '@/components/ui/DetailRows';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { PinSheet } from '@/components/ui/PinSheet';
import { requestErrorText } from '@/components/ui/requestError';
import { ResultState } from '@/components/ui/ResultState';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { shortAddress } from '@/components/crypto/transfer/address';
import {
  createSendAttempts,
  describeSendError,
  isRecordedAsFailed,
  type SendDetails,
} from '@/components/crypto/transfer/sendAttempts';
import { SendForm } from '@/components/crypto/transfer/SendForm';
import { SendReview } from '@/components/crypto/transfer/SendReview';
import { TransferGate, useTransferBlock } from '@/components/crypto/transfer/TransferGate';
import { formatCoinAmount } from '@/components/crypto/transfer/transferMath';
import { useSendForm } from '@/components/crypto/transfer/useSendForm';
import { useReceiveCoins, useSendCoins } from '@/components/crypto/transfer/useTransferData';

/** What the customer approved, fixed when they go to the PIN: a balance refresh must not change it under them. */
interface ApprovedSend {
  details: SendDetails;
  networkName: string;
}

/** `accepted`: the server took it. `unknown`: no clear answer, so it may have gone through. */
type Outcome = 'accepted' | 'unknown';

export default function SendScreen() {
  const router = useRouter();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
  const { coinId, symbol } = useLocalSearchParams<{ coinId?: string; symbol?: string }>();
  const block = useTransferBlock('send');
  const { withdrawCrypto } = useCryptoApi();

  const assets = useSendCoins();
  const supported = useReceiveCoins();
  const offline = useOffline(assets.error);
  const form = useSendForm({ coins: assets.coins, supported: supported.coins, initialSymbol: coinId ?? symbol });

  const [step, setStep] = useState<'form' | 'review' | 'result'>('form');
  const [approved, setApproved] = useState<ApprovedSend | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const forgotPin = useRef(false);
  const [attempts] = useState(() => createSendAttempts(() => uuid.v4()));

  useEffect(() => {
    if (step !== 'review') return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setStep('form');
      return true;
    });
    return () => subscription.remove();
  }, [step]);

  const askForPin = () => {
    if (!form.details || !form.network) return;
    setApproved({ details: form.details, networkName: form.network.name });
    setPinOpen(true);
  };

  const send = async (pin: string): Promise<void> => {
    if (!approved) return;
    const { details } = approved;
    try {
      await withdrawCrypto({ idempotencyKey: attempts.keyFor(details), ...details, pin });
    } catch (error) {
      if (isRecordedAsFailed(error)) attempts.settle(details);
      throw describeSendError(error);
    }
    attempts.settle(details);
    setOutcome('accepted');
    setPinOpen(false);
  };

  const pinSheet = (
    <PinSheet
      key="pin"
      visible={pinOpen}
      onClose={() => setPinOpen(false)}
      onClosed={() => {
        if (outcome) setStep('result');
        // The reset screen opens only once the sheet is gone, or it would open underneath it
        if (forgotPin.current) {
          forgotPin.current = false;
          router.push('/profile/reset-pin');
        }
      }}
      onForgotPin={() => {
        forgotPin.current = true;
        setPinOpen(false);
      }}
      title="Confirm send"
      amount={approved ? `${formatCoinAmount(approved.details.amount)} ${approved.details.token}` : undefined}
      recipient={approved ? `To ${shortAddress(approved.details.address)} on ${approved.networkName}` : undefined}
      onSubmit={send}
      onUnknownOutcome={() => {
        setOutcome('unknown');
        setPinOpen(false);
      }}
      testID="send-pin"
    />
  );

  if (step === 'result' && approved && outcome) {
    const { details, networkName } = approved;
    const toHistory = {
      label: 'View transactions',
      onPress: () => router.replace({ pathname: '/transaction/transactions', params: { category: 'crypto' } }),
    };
    return (
      <>
        <ResultState
          key="result"
          testID="send-result"
          status="pending"
          title={outcome === 'accepted' ? 'Send in progress' : "We're checking your send"}
          amount={`${formatCoinAmount(details.amount)} ${details.token}`}
          body={
            outcome === 'accepted'
              ? `It still has to be confirmed on ${networkName}. Follow it in your transactions.`
              : "We didn't get an answer, so it may have gone through. Look in your transactions first. If it isn't there, try again here: this send can't go out twice."
          }
          primary={toHistory}
          secondary={
            outcome === 'accepted'
              ? { label: 'Done', onPress: goBack }
              : { label: 'Try again', onPress: () => setPinOpen(true) }
          }
        >
          <DetailRows
            rows={[
              { label: 'To', value: details.address },
              { label: 'Network', value: networkName },
            ]}
          />
        </ResultState>
        {pinSheet}
      </>
    );
  }

  // Only before the review: a refreshed balance or a switch turned off must not take the PIN sheet or the outcome away
  if (step === 'form' && (block || assets.coins.length === 0)) {
    const loadError = assets.error && !assets.isFetching ? assets.error : null;
    return (
      <Screen header={<ScreenBar title="Send crypto" onBack={goBack} />} testID="send-screen">
        {block ? (
          <TransferGate kind="send" block={block} />
        ) : loadError ? (
          <ErrorBanner
            message={requestErrorText(loadError, "We couldn't load your coins. Check your connection and try again.")}
            onRetry={() => void assets.refetch()}
          />
        ) : assets.isPending || assets.isEmptyLoad ? (
          <ListSkeleton variant="list" rows={3} />
        ) : (
          <Card>
            <EmptyState
              icon={Wallet}
              title="No crypto to send yet"
              body="Receive or buy a coin first, then you can send it from here."
              actionLabel="Receive crypto"
              onAction={() => router.replace('/crypto/receive')}
            />
          </Card>
        )}
      </Screen>
    );
  }

  return (
    <>
      {/* A back swipe on the review would leave the whole flow instead of going back to the form */}
      <Stack.Screen options={{ gestureEnabled: step === 'form' }} />
      {step === 'review' && form.coin && form.network ? (
        <SendReview
          key="review"
          symbol={form.coin.symbol}
          coinName={form.coin.name}
          networkName={form.network.name}
          address={form.address}
          amount={form.details?.amount ?? form.amount}
          receivesUsd={form.receivesUsd}
          quote={form.quote}
          isQuoting={form.isQuoting}
          quoteProblem={form.quoteProblem}
          onRetryQuote={form.canRetryQuote ? form.retryQuote : undefined}
          onBack={() => setStep('form')}
          onConfirm={askForPin}
        />
      ) : (
        <SendForm
          key="form"
          form={form}
          coins={assets.coins}
          offline={offline}
          onBack={goBack}
          onReview={() => setStep('review')}
          notice={
            offline ? (
              <OfflineBanner error={assets.error} message="You're offline. Connect to the internet to send." />
            ) : assets.error ? (
              <ErrorBanner
                message="We couldn't refresh your balance, so it may be out of date."
                onRetry={() => void assets.refetch()}
              />
            ) : null
          }
        />
      )}
      {pinSheet}
    </>
  );
}
