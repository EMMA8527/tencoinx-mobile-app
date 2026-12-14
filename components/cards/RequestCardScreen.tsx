import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowRight, CircleHelp, Lock } from 'lucide-react-native';
import { useOffline } from '@/hooks/useOffline';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { layout, radii, spacing } from '@/constants/layout';
import { Button } from '@/components/ui/Button';
import { Checkbox, CheckboxLink } from '@/components/ui/Checkbox';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FormScreen } from '@/components/ui/FormScreen';
import { InfoLine } from '@/components/ui/InfoLine';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { requestErrorText } from '@/components/ui/requestError';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { SummaryCard } from '@/components/ui/SummaryCard';
import { Text } from '@/components/ui/Text';
import { showToast } from '@/components/ui/Toast';
import { openExternalLink } from '@/utils/openLink';
import { CardPurchase } from './CardPurchase';
import { OFFLINE_REASON } from './cardRules';
import { formatMoney } from './cardFormat';
import { ChoicesSection, FeesSection, FundingSection, VerificationNotice } from './RequestSections';
import { useCardQuote, useRequestOptions } from './useCards';
import { useDebounced } from './useDebounced';
import { useRequestDraft } from './useRequestDraft';
import { useRequestOutcome } from './useRequestOutcome';
import type { CardQuote, CardRequestDraft } from './types';

/** A pause after the last keystroke before the server is asked for a price. */
const QUOTE_DELAY_MS = 400;
const OPTIONS_FAILED = "The card options didn't load. Check your connection, then try again.";
const OPTIONS_OFFLINE = "You're offline. Connect to the internet, then try again.";
const QUOTE_FAILED = "We couldn't price this card. Check your connection, then try again.";

/** Only an https link leaves the app: the server sends it, so a bad value must not open anything else. */
const isHttps = (url: string): boolean => /^https:\/\//i.test(url);

/**
 * Request a card: the fees, the choices, the amount to put on it, and the server's total. A virtual card goes on to
 * the confirmation and PIN; a physical one to the delivery address first. Nothing is priced here: the total, the
 * fees and which networks exist all come from the server.
 */
export function RequestCardScreen() {
  const router = useRouter();
  const { getRestriction } = useFeatureAccess();
  const restriction = getRestriction('cardsEnabled');
  const optionsQuery = useRequestOptions();
  const options = optionsQuery.data;
  const draft = useRequestDraft(options);
  const outcome = useRequestOutcome();

  const [terms, setTerms] = useState(false);
  const [amountTouched, setAmountTouched] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [focusSignal, setFocusSignal] = useState(0);
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  // The price and the choices as they were when Continue was pressed: nothing may change under the PIN sheet
  const [purchase, setPurchase] = useState<{ draft: CardRequestDraft; quote: CardQuote; termsVersion: string } | null>(null);

  // The quote follows the draft once it has stopped changing, and is only trusted while it matches the draft
  const settled = useDebounced(draft.signature, QUOTE_DELAY_MS);
  const quoteDraft = settled === draft.signature ? draft.draft : null;
  const quote = useCardQuote(quoteDraft, settled);
  const fresh = quoteDraft !== null && quote.data !== undefined && !quote.isPlaceholderData && !quote.isFetching;
  const quoteWaiting = draft.draft !== null && !fresh && !quote.isError;

  const offline = useOffline(optionsQuery.error ?? quote.error);
  const verified = options?.verified ?? false;
  const blockedReason = offline ? OFFLINE_REASON : options && !verified ? 'Verify your identity to continue.' : null;
  const helpAction = { icon: CircleHelp, accessibilityLabel: 'Get help', onPress: () => router.push('/support/contact-support' as never) };
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/cards' as never));
  const toKyc = () => router.push('/kyc-verification/verification' as never);

  const termsUrl = options?.terms.url;
  const openTerms = () => {
    if (termsUrl && isHttps(termsUrl)) void openExternalLink(termsUrl);
    else showToast("The terms couldn't be opened.");
  };

  const next = () => {
    setAttempted(true);
    setAmountTouched(true);
    if (!options || draft.draft === null || !terms) {
      setFocusSignal((signal) => signal + 1);
      return;
    }
    if (!fresh || !quote.data) {
      showToast('Checking the total. Try again in a moment.');
      return;
    }
    if (draft.draft.kind === 'physical') {
      router.push({
        pathname: '/cards/delivery',
        params: {
          country: draft.draft.country,
          currency: draft.draft.currency,
          network: draft.draft.network,
          amount: draft.draft.fundingAmount,
          terms: options.terms.version,
        },
      } as never);
    } else {
      setPurchase({ draft: draft.draft, quote: quote.data, termsVersion: options.terms.version });
      setPurchaseOpen(true);
    }
  };

  if (outcome.pendingView) return outcome.pendingView;

  const footer = (
    <>
      <Button label="Continue" trailingIcon={ArrowRight} onPress={next} disabled={!options || blockedReason !== null} testID="request-continue" />
      {blockedReason ? (
        <Text variant="caption" color="textSecondary" align="center" accessibilityLiveRegion="polite">
          {blockedReason}
        </Text>
      ) : draft.kind === 'physical' ? (
        <Text variant="caption" color="textSecondary" align="center">
          Next step: your delivery address.
        </Text>
      ) : null}
    </>
  );

  return (
    <FormScreen
      testID="request-card-screen"
      header={<ScreenBar title="Request a card" onBack={goBack} action={helpAction} />}
      footer={restriction ? undefined : footer}
      errorFocusSignal={focusSignal}
    >
      <View style={styles.stack}>
        <Text color="textSecondary">
          Create a virtual card for online payments, or a physical card for stores. Pay for it from your TENCOINX balance.
        </Text>
        <OfflineBanner error={optionsQuery.error ?? quote.error} message="You're offline. Fees and totals may be out of date." />

        {restriction ? (
          <NoticeCard icon={Lock} title="Cards are unavailable right now" body={restriction.message} />
        ) : optionsQuery.isLoading ? (
          <RequestSkeleton />
        ) : !options ? (
          <ErrorBanner message={offline ? OPTIONS_OFFLINE : OPTIONS_FAILED} onRetry={() => void optionsQuery.refetch()} />
        ) : (
          <>
            <FeesSection options={options} />
            <VerificationNotice verified={verified} onVerify={toKyc} />
            <ChoicesSection options={options} draft={draft} />
            <FundingSection options={options} draft={draft} showError={amountTouched || attempted} onBlur={() => setAmountTouched(true)} />
            <Checkbox
              checked={terms}
              onChange={setTerms}
              label={
                <>
                  I agree to the TENCOINX <CheckboxLink onPress={openTerms}>card terms and conditions</CheckboxLink>. I have read and understood the fees and the card usage policy.
                </>
              }
              accessibilityLabel="I agree to the TENCOINX card terms and conditions. I have read and understood the fees and the card usage policy."
              linkActions={[{ name: 'terms', label: 'Open the card terms and conditions', onPress: openTerms }]}
              error={attempted && !terms ? 'Accept the card terms to continue.' : undefined}
              testID="request-terms"
            />
            {quote.isError && quoteDraft ? (
              <ErrorBanner message={requestErrorText(quote.error, QUOTE_FAILED)} onRetry={() => void quote.refetch()} />
            ) : null}
            <View style={styles.total}>
              <SummaryCard
                testID="request-total"
                lines={fresh && quote.data ? quote.data.lines.map((line) => ({ label: line.label, value: formatMoney(line.amount) })) : []}
                totalLabel="You pay"
                total={fresh && quote.data ? formatMoney(quote.data.total) : null}
                note={fresh && quote.data ? (quote.data.note ?? undefined) : undefined}
                loading={quoteWaiting}
              />
              {draft.draft === null ? <InfoLine text="Enter an amount to see the total." /> : null}
            </View>
          </>
        )}
      </View>

      {purchase ? (
        <CardPurchase
          visible={purchaseOpen}
          onClose={() => setPurchaseOpen(false)}
          draft={purchase.draft}
          termsVersion={purchase.termsVersion}
          address={null}
          quote={purchase.quote}
          onSubmitted={outcome.onSubmitted}
          onUnknownOutcome={outcome.onUnknownOutcome}
        />
      ) : null}
    </FormScreen>
  );
}

/** The fees, the verification line and the two selects, in their own layout while the options load. */
function RequestSkeleton() {
  return (
    <View style={styles.skeleton} accessible accessibilityLabel="Loading card options" accessibilityState={{ busy: true }}>
      <Skeleton height={92} radius={radii.card} />
      <Skeleton height={64} radius={radii.card} />
      <Skeleton height={layout.inputHeight} radius={radii.input} />
      <Skeleton height={layout.inputHeight} radius={radii.input} />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.sectionGap, paddingTop: spacing.xs },
  total: { gap: spacing.sm },
  skeleton: { gap: spacing.md },
});
