import React, { useEffect, useRef, useState } from 'react';
import { BackHandler } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Wallet } from 'lucide-react-native';
import { useOffline } from '@/hooks/useOffline';
import { AttemptChecking } from '@/components/attempts/AttemptChecking';
import { AttemptNotices } from '@/components/attempts/AttemptNotices';
import { AttemptsPending } from '@/components/attempts/AttemptsPending';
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
import { describeSendError, type SendAttempt } from '@/components/crypto/transfer/sendAttempts';
import { SendForm } from '@/components/crypto/transfer/SendForm';
import { SendReview } from '@/components/crypto/transfer/SendReview';
import { TransferGate, useTransferBlock } from '@/components/crypto/transfer/TransferGate';
import { formatCoinAmount } from '@/components/crypto/transfer/transferMath';
import { useCryptoSend, type ApprovedSend } from '@/components/crypto/transfer/useCryptoSend';
import { useSendForm } from '@/components/crypto/transfer/useSendForm';
import { useReceiveCoins, useSendCoins } from '@/components/crypto/transfer/useTransferData';

const sendTitle = ({ amount, token }: ApprovedSend): string => `${formatCoinAmount(amount)} ${token}`;
const sendLine = (send: ApprovedSend): string => `${sendTitle(send)} to ${shortAddress(send.address)} on ${send.networkName}`;

/** Sends crypto to an address. A send from before that has no answer is shown first, ahead of any reason not to send. */
export default function SendScreen() {
  const router = useRouter();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
  const { attempts, send } = useCryptoSend();

  // Until this phone's record is read, a send from before may still be unanswered
  if (attempts.status !== 'ready') {
    return <AttemptsPending status={attempts.status} title="Send crypto" noun="send" onRetry={attempts.retry} onBack={goBack} />;
  }
  return <SendSteps open={attempts.open} send={send} goBack={goBack} />;
}

interface SendStepsProps {
  open: readonly SendAttempt[];
  send: ReturnType<typeof useCryptoSend>['send'];
  goBack: () => void;
}

type Outcome =
  /** The server took it. `repeated`: after an earlier try that got no answer. */
  | { kind: 'accepted'; repeated: boolean }
  /** No clear answer, so it may have gone through. */
  | { kind: 'unknown'; attempt: SendAttempt };

function SendSteps({ open, send, goBack }: SendStepsProps) {
  const router = useRouter();
  const { coinId, symbol } = useLocalSearchParams<{ coinId?: string; symbol?: string }>();
  const block = useTransferBlock('send');

  const assets = useSendCoins();
  const supported = useReceiveCoins();
  const offline = useOffline(assets.error);
  const form = useSendForm({ coins: assets.coins, supported: supported.coins, initialSymbol: coinId ?? symbol });

  // The oldest one without an answer. A copy: it leaves the record as soon as the server settles it
  const unanswered = open[0];
  const [step, setStep] = useState<'form' | 'review' | 'result'>(unanswered ? 'result' : 'form');
  /** What the customer approved, fixed when they go to the PIN: a balance refresh must not change it under them. */
  const [approved, setApproved] = useState<ApprovedSend | null>(unanswered ?? null);
  const [pinOpen, setPinOpen] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(unanswered ? { kind: 'unknown', attempt: unanswered } : null);
  const forgotPin = useRef(false);
  const checking = outcome?.kind === 'unknown' ? outcome.attempt : null;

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
    setApproved({ ...form.details, networkName: form.network.name });
    setOutcome(null);
    setPinOpen(true);
  };

  const check = (attempt: SendAttempt) => {
    setApproved(attempt);
    setOutcome({ kind: 'unknown', attempt });
    setStep('result');
  };
  const startAnother = () => {
    setOutcome(null);
    setApproved(null);
    setStep('form');
  };

  const submit = async (pin: string): Promise<void> => {
    if (!approved) return;
    const result = await send(approved, pin, checking ?? undefined);
    switch (result.kind) {
      case 'accepted':
        setOutcome({ kind: 'accepted', repeated: result.repeated });
        break;
      case 'unknown':
        setOutcome({ kind: 'unknown', attempt: result.attempt });
        break;
      case 'refused':
        throw describeSendError(result.error);
    }
    setPinOpen(false);
  };

  const pinSheet = (
    <PinSheet
      key="pin"
      visible={pinOpen}
      onClose={() => setPinOpen(false)}
      onClosed={() => {
        // Settled by the server's refusal, which the sheet showed: there is nothing left to check
        if (checking && !open.some(({ key }) => key === checking.key)) startAnother();
        else if (outcome) setStep('result');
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
      title={checking ? 'Try this send again' : 'Confirm send'}
      amount={approved ? sendTitle(approved) : undefined}
      recipient={approved ? `To ${shortAddress(approved.address)} on ${approved.networkName}` : undefined}
      onSubmit={submit}
      testID="send-pin"
    />
  );

  if (step === 'result' && approved && outcome) {
    const { address, networkName } = approved;
    const toHistory = () => router.replace({ pathname: '/transaction/transactions', params: { category: 'crypto' } });
    const rows = [
      { label: 'To', value: address },
      { label: 'Network', value: networkName },
    ];
    return (
      <>
        {outcome.kind === 'unknown' ? (
          <AttemptChecking
            key="result"
            testID="send-checking"
            noun="send"
            amount={sendTitle(approved)}
            rows={rows}
            sentAt={outcome.attempt.sentAt}
            onRetry={() => setPinOpen(true)}
            onViewTransactions={toHistory}
            onStartAnother={startAnother}
          />
        ) : (
          <ResultState
            key="result"
            testID="send-result"
            status="pending"
            title="Send in progress"
            amount={sendTitle(approved)}
            body={
              outcome.repeated
                ? 'This is the send you tried before. It goes out once, however many times you tried. Follow it in your transactions.'
                : `It still has to be confirmed on ${networkName}. Follow it in your transactions.`
            }
            primary={{ label: 'View transactions', onPress: toHistory }}
            secondary={{ label: 'Done', onPress: goBack }}
          >
            <DetailRows rows={rows} />
          </ResultState>
        )}
        {pinSheet}
      </>
    );
  }

  // Not while a send is leaving: it is in the record from before its request
  const notices = pinOpen ? null : <AttemptNotices open={open} noun="send" describe={sendLine} onCheck={check} />;

  // Only before the review: a refreshed balance or a switch turned off must not take the PIN sheet or the outcome away
  if (step === 'form' && (block || assets.coins.length === 0)) {
    const loadError = assets.error && !assets.isFetching ? assets.error : null;
    return (
      <Screen header={<ScreenBar title="Send crypto" onBack={goBack} />} testID="send-screen">
        {notices}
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
            <>
              {offline ? (
                <OfflineBanner error={assets.error} message="You're offline. Connect to the internet to send." />
              ) : assets.error ? (
                <ErrorBanner
                  message="We couldn't refresh your balance, so it may be out of date."
                  onRetry={() => void assets.refetch()}
                />
              ) : null}
              {notices}
            </>
          }
        />
      )}
      {pinSheet}
    </>
  );
}
