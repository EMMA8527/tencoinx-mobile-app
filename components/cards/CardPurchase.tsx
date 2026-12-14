import React, { useEffect, useRef, useState } from 'react';
import uuid from 'react-native-uuid';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { DetailRows, type DetailItem } from '@/components/ui/DetailRows';
import { PinSheet } from '@/components/ui/PinSheet';
import { requireCardsApi } from './cardsApi';
import { formatMoney } from './cardFormat';
import { draftSignature } from './cardRules';
import type { CardQuote, CardRequestDraft, CardSubmissionReceipt, DeliveryAddress } from './types';

/** One key per request: the same request retried after a refusal or a lost answer reuses it, a changed request gets a new one. */
function useIdempotencyKey(signature: string): () => string {
  const held = useRef<{ signature: string; key: string } | null>(null);
  return () => {
    if (held.current === null || held.current.signature !== signature) {
      held.current = { signature, key: String(uuid.v4()) };
    }
    return held.current.key;
  };
}

export interface CardPurchaseProps {
  /** Opens the confirmation. The parent sets it back to false through `onClose`. */
  visible: boolean;
  onClose: () => void;
  draft: CardRequestDraft;
  termsVersion: string;
  /** The delivery address of a physical card, already saved. Null for a virtual card. */
  address: DeliveryAddress | null;
  /** The server's price for exactly this draft. */
  quote: CardQuote;
  /** The server took the request. */
  onSubmitted: (receipt: CardSubmissionReceipt) => void;
  /** No answer came back: the request may have gone through. */
  onUnknownOutcome: () => void;
}

/** `toPin`: the total was confirmed and its sheet is leaving; the PIN sheet opens once it has gone. `done`: both are closed. */
type Step = 'confirm' | 'toPin' | 'pin' | 'done';

type Outcome = { kind: 'done'; receipt: CardSubmissionReceipt } | { kind: 'unknown' } | null;

/**
 * Confirm the total, then approve with the PIN. The server's quote is the only price shown. The PIN goes to the
 * server once and is never stored; a retry carries the same idempotency key, so it cannot create a second card.
 * The two sheets open one after the other (iOS cannot show both).
 */
export function CardPurchase({ visible, onClose, draft, termsVersion, address, quote, onSubmitted, onUnknownOutcome }: CardPurchaseProps) {
  const [step, setStep] = useState<Step>('confirm');
  const outcome = useRef<Outcome>(null);

  // Every time the purchase opens it starts at the total
  useEffect(() => {
    if (visible) setStep('confirm');
  }, [visible]);

  const addressPart = address ? [address.country, address.state, address.city, address.street, address.phone] : [];
  const keyFor = useIdempotencyKey(
    draftSignature([draft.country, draft.currency, draft.network, draft.kind, draft.fundingAmount, termsVersion, ...addressPart]),
  );

  const total = formatMoney(quote.total);
  const rows: DetailItem[] = [
    ...quote.lines.map((line) => ({ label: line.label, value: formatMoney(line.amount) })),
    { label: 'You pay', value: total, emphasis: true },
  ];
  const noun = draft.kind === 'virtual' ? 'virtual card' : 'physical card';

  const finish = () => {
    const result = outcome.current;
    outcome.current = null;
    if (result?.kind === 'done') onSubmitted(result.receipt);
    else if (result?.kind === 'unknown') onUnknownOutcome();
  };

  return (
    <>
      <ConfirmSheet
        visible={visible && step === 'confirm'}
        onClose={onClose}
        onClosed={() => setStep((current) => (current === 'toPin' ? 'pin' : current))}
        title={`Pay for your ${noun}`}
        body="Check the total. You'll enter your PIN next."
        confirmLabel={total ? `Pay ${total}` : 'Continue'}
        confirmDisabled={total === null}
        onConfirm={() => setStep('toPin')}
        testID="card-purchase-confirm"
      >
        <DetailRows rows={rows} />
      </ConfirmSheet>

      <PinSheet
        visible={visible && step === 'pin'}
        onClose={() => {
          setStep('confirm');
          onClose();
        }}
        onClosed={finish}
        title={`Pay for your ${noun}`}
        amount={total ?? undefined}
        onSubmit={async (pin) => {
          const receipt = await requireCardsApi().submitRequest({
            draft,
            termsVersion,
            address,
            idempotencyKey: keyFor(),
            pin,
          });
          outcome.current = { kind: 'done', receipt };
          setStep('done');
        }}
        onUnknownOutcome={() => {
          outcome.current = { kind: 'unknown' };
          setStep('done');
        }}
        testID="card-purchase-pin"
      />
    </>
  );
}
