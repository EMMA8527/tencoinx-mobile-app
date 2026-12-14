import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { PauseCircle, ShieldCheck } from 'lucide-react-native';
import { AmountStep } from '@/components/pay/send/AmountStep';
import { FindRecipientStep } from '@/components/pay/send/FindRecipientStep';
import { formatMoney } from '@/components/pay/send/money';
import { amountProblem, maxSendable, toDecimalString, withTwoDecimals, type SendLimits } from '@/components/pay/send/sendAmount';
import type { SendAttempt } from '@/components/pay/send/sendAttempt';
import { SendBlocked } from '@/components/pay/send/SendBlocked';
import type { QuickPick, Recipient } from '@/components/pay/send/sendData';
import { CheckingOutcome, RefusedOutcome, SentOutcome } from '@/components/pay/send/SendOutcome';
import { useQuickPicks } from '@/components/pay/send/useQuickPicks';
import { useRecipientSearch } from '@/components/pay/send/useRecipientSearch';
import { useSendTransfer } from '@/components/pay/send/useSendTransfer';
import { compareAmounts, finalizeAmount } from '@/components/ui/amountText';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { DetailRows, type DetailItem } from '@/components/ui/DetailRows';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import { PinSheet } from '@/components/ui/PinSheet';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { useApi } from '@/contexts/ApiContext';
import { usePayApi } from '@/contexts/app/PayApiContext';
import { useAuth } from '@/contexts/AuthContext';
import { useRemoteConfig } from '@/contexts/RemoteConfigContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useFeatureAccess, type FeatureRestriction } from '@/hooks/useFeatureAccess';
import { useOffline } from '@/hooks/useOffline';

type Sheet = 'review' | 'pin' | 'start-new' | null;

const BLOCKED_TITLE: Record<FeatureRestriction['scope'], string> = {
  maintenance: "We're under maintenance",
  platform: 'Sending money is paused',
  account: 'Sending money is off on your account',
};

/** Sends money to another member: find them, the amount, review, PIN, outcome. */
export default function SendFiatScreen() {
  const router = useRouter();
  const { sendTo } = useLocalSearchParams<{ sendTo?: string }>();
  const { currency, balanceVisible } = useTheme();
  const { user, userProfile, isVerified } = useAuth();
  const { platformStatus } = useRemoteConfig();
  const { getRestriction } = useFeatureAccess();
  const { payData, payBalanceLoading, payBalanceRefetch } = usePayApi();
  const { overviewError, overviewRefetching, fiatCurrencies } = useApi();
  const offline = useOffline(overviewError);

  const { state, prepare, submit, reset } = useSendTransfer(user?.id ?? '');
  const picks = useQuickPicks();

  const [text, setText] = useState(sendTo ?? '');
  const [pick, setPick] = useState<QuickPick | null>(null);
  const [recipient, setRecipient] = useState<Recipient | null>(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [submits, setSubmits] = useState(0);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [attempt, setAttempt] = useState<SendAttempt | null>(null);
  // iOS shows one sheet at a time, so what follows a sheet waits here until it has gone
  const afterSheet = useRef<(() => void) | null>(null);

  const profile = userProfile?.profile;
  const dialCode = fiatCurrencies.find((country) => country.countryCode === profile?.countryCode)?.phonePrefix ?? null;
  const own = useMemo(
    () => ({ username: user?.username, email: user?.email, phone: user?.phone, uid: user?.uid }),
    [user?.username, user?.email, user?.phone, user?.uid],
  );
  const { state: search, searchNow } = useRecipientSearch({ text, dialCode, own, immediate: pick !== null });

  const wallet = payData?.wallet;
  const currencyCode = wallet?.currency ?? currency.code;
  const symbol = wallet?.symbol ?? currency.symbol;
  const limits: SendLimits = {
    min: toDecimalString(platformStatus.fiatSendMin),
    max: toDecimalString(platformStatus.fiatSendMax),
    balance: toDecimalString(wallet?.availableBalance ?? wallet?.balance),
  };

  const blockedReason = useCallback(
    ({ currencyCode: theirs }: Recipient): string | null => {
      if (theirs === currencyCode) return null;
      return `Their wallet is in ${theirs ?? 'another currency'}. You can only send ${currencyCode} to ${currencyCode} wallets.`;
    },
    [currencyCode],
  );

  // A tapped person goes straight to the amount, but only if the username still finds the same account
  const found = search.kind === 'found' ? search.recipient : null;
  const pickChanged = pick !== null && found !== null && found.id !== pick.id;
  useEffect(() => {
    if (!pick || !found || found.id !== pick.id) return;
    setPick(null);
    if (blockedReason(found) === null) setRecipient(found);
  }, [pick, found, blockedReason]);

  const changeText = (next: string) => {
    setPick(null);
    setText(next);
  };
  const choosePick = (chosen: QuickPick) => {
    setPick(chosen);
    setText(`@${chosen.username}`);
  };

  const backToSearch = useCallback(() => setRecipient(null), []);
  const leave = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/pay');
  }, [router]);

  // Android back on the amount step returns to the search, like the arrow in the bar
  const onAmountStep = recipient !== null && state.kind === 'idle';
  useEffect(() => {
    if (!onAmountStep) return undefined;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      backToSearch();
      return true;
    });
    return () => listener.remove();
  }, [onAmountStep, backToSearch]);

  const sendAmount = finalizeAmount(amount);
  const problem = amountProblem(sendAmount, limits, compareAmounts);
  const amountError = (): string | undefined => {
    switch (problem) {
      case 'above-balance':
        return balanceVisible && limits.balance
          ? `You have ${formatMoney(limits.balance, symbol)}. Enter a smaller amount.`
          : "That's more than your balance. Enter a smaller amount.";
      case 'above-max':
        return `You can send at most ${formatMoney(limits.max ?? '0', symbol)} at a time.`;
      // These two wait for Review: they are also true halfway through typing
      case 'below-min':
        return submits > 0 ? `The smallest transfer is ${formatMoney(limits.min ?? '0', symbol)}.` : undefined;
      case 'empty':
        return submits > 0 ? 'Enter an amount.' : undefined;
      case null:
        return undefined;
    }
  };

  const balanceText = (): string | null => {
    if (limits.balance === null) return payBalanceLoading ? null : 'Balance unavailable';
    return `Balance ${balanceVisible ? formatMoney(limits.balance, symbol) : '••••'}`;
  };
  const limitsText = [
    limits.min !== null && compareAmounts(limits.min, '0') > 0 ? `Minimum ${formatMoney(limits.min, symbol)}` : null,
    limits.max !== null ? `Maximum ${formatMoney(limits.max, symbol)}` : null,
  ]
    .filter((part) => part !== null)
    .join(' · ');
  const most = maxSendable(limits, compareAmounts);

  const review = () => {
    if (problem !== null || !recipient) {
      setSubmits((count) => count + 1);
      return;
    }
    setAttempt(
      prepare({
        receiverId: recipient.id,
        recipientName: recipient.displayName,
        recipientUsername: recipient.username,
        amount: withTwoDecimals(sendAmount),
        currencySymbol: symbol,
        note: note.trim(),
      }),
    );
    setSheet('review');
  };

  const closeSheetThen = (next: () => void) => {
    afterSheet.current = next;
    setSheet(null);
  };
  const sheetClosed = () => {
    const next = afterSheet.current;
    afterSheet.current = null;
    next?.();
  };

  const restriction = getRestriction('fiatSendEnabled');
  const settled = state.kind === 'sent' || state.kind === 'refused';
  const shownAttempt = state.kind === 'checking' ? state.attempt : attempt;
  const amountShown = shownAttempt ? formatMoney(shownAttempt.amount, shownAttempt.currencySymbol) : '';

  const reviewRows = (): DetailItem[] => {
    if (!shownAttempt) return [];
    const rows: DetailItem[] = [{ label: 'To', value: shownAttempt.recipientName }];
    if (shownAttempt.recipientUsername) rows.push({ label: 'Username', value: `@${shownAttempt.recipientUsername}` });
    if (recipient?.verifiedName) rows.push({ label: 'Name on their ID', value: recipient.verifiedName });
    if (shownAttempt.note) rows.push({ label: 'Note', value: shownAttempt.note });
    rows.push({ label: 'Amount', value: amountShown, emphasis: true });
    return rows;
  };

  // Money already on its way is shown before any reason not to send more
  const content = () => {
    if (state.kind === 'restoring') {
      return (
        <Screen header={<ScreenBar title="Send money" onBack={leave} />}>
          <ListSkeleton variant="list" />
        </Screen>
      );
    }
    if (state.kind === 'sent') return <SentOutcome attempt={state.attempt} transfer={state.transfer} onDone={leave} />;
    if (state.kind === 'refused') {
      return <RefusedOutcome attempt={state.attempt} message={state.message} onEdit={reset} onDone={leave} />;
    }
    if (state.kind === 'checking') {
      return (
        <CheckingOutcome
          attempt={state.attempt}
          onRetry={() => setSheet('pin')}
          onViewTransactions={() => router.push('/transaction/transactions')}
          onStartNew={() => setSheet('start-new')}
        />
      );
    }
    if (!isVerified) {
      const inReview = Boolean(profile?.isUnderReview || profile?.idVerificationIsProcessing);
      return (
        <SendBlocked
          icon={ShieldCheck}
          title={inReview ? 'Your ID is being checked' : 'Verify your identity first'}
          body={inReview ? 'You can send money as soon as the check is done.' : 'You can send money to other members once we know who you are.'}
          actionLabel={inReview ? 'View status' : 'Verify identity'}
          onAction={() => router.push('/kyc-verification/verification')}
          onBack={leave}
        />
      );
    }
    if (restriction) {
      return <SendBlocked icon={PauseCircle} title={BLOCKED_TITLE[restriction.scope]} body={restriction.message} onBack={leave} />;
    }
    if (!recipient) {
      return (
        <FindRecipientStep
          text={text}
          onChangeText={changeText}
          search={search}
          onSearchNow={searchNow}
          pickChanged={pickChanged}
          blockedReason={blockedReason}
          onSelect={setRecipient}
          picks={picks}
          onPick={choosePick}
          offlineError={overviewError}
          onBack={leave}
        />
      );
    }
    return (
      <AmountStep
        recipient={recipient}
        onChangeRecipient={backToSearch}
        amount={amount}
        onChangeAmount={setAmount}
        currencySymbol={symbol}
        currencyName={wallet ? currencyCode : currency.name}
        balanceText={balanceText()}
        balanceLoading={limits.balance === null && payBalanceLoading}
        limitsText={limitsText === '' ? undefined : limitsText}
        error={amountError()}
        onMax={most === null ? undefined : () => setAmount(most)}
        note={note}
        onChangeNote={setNote}
        errorFocusSignal={submits}
        onReview={review}
        offline={offline}
        offlineError={overviewError}
        onReconnect={() => void payBalanceRefetch()}
        reconnecting={overviewRefetching}
      />
    );
  };

  return (
    <>
      {content()}

      <ConfirmSheet
        visible={sheet === 'review'}
        onClose={() => setSheet(null)}
        onClosed={sheetClosed}
        title="Check the details"
        confirmLabel={`Send ${amountShown}`}
        onConfirm={() => closeSheetThen(() => setSheet('pin'))}
        cancelLabel="Edit"
        testID="send-review"
      >
        <DetailRows rows={reviewRows()} />
      </ConfirmSheet>

      <PinSheet
        visible={sheet === 'pin' && !settled}
        onClose={() => setSheet(null)}
        onClosed={sheetClosed}
        title="Confirm transfer"
        amount={amountShown}
        recipient={shownAttempt ? `To ${shownAttempt.recipientName}` : undefined}
        onSubmit={async (pin) => {
          if (!shownAttempt) return;
          await submit(shownAttempt, pin);
          setSheet(null);
        }}
        onUnknownOutcome={() => setSheet(null)}
        onForgotPin={() => closeSheetThen(() => router.push('/profile/reset-pin'))}
        testID="send-pin"
      />

      <ConfirmSheet
        visible={sheet === 'start-new'}
        onClose={() => setSheet(null)}
        title="Start a new transfer?"
        body={`Check your transactions first. If ${amountShown} to ${shownAttempt?.recipientName ?? 'this person'} went through, sending it again pays them twice.`}
        confirmLabel="Start new transfer"
        destructive
        onConfirm={() => {
          setSheet(null);
          setRecipient(null);
          setText('');
          setAmount('');
          setNote('');
          setSubmits(0);
          reset();
        }}
        testID="send-abandon"
      />
    </>
  );
}
