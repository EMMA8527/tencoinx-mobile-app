import { useCallback, useEffect, useRef, useState } from 'react';
import { useCryptoApi } from '@/contexts/app/CryptoApiContext';
import { requestOutcome } from '@/components/ui/requestError';
import {
  forgetOrder,
  isFinalStatus,
  parseBuyOrder,
  rememberOrder,
  withStatus,
  type BuyAttempt,
  type OrderStatus,
  type SavedOrder,
} from './order';
import { UnreadableAnswerError } from './request';
import { useBuyMemory } from './useBuyMemory';

export type BuyView =
  | { kind: 'form' }
  | { kind: 'review'; attempt: BuyAttempt }
  /** The request got no clear answer: the order may or may not exist. */
  | { kind: 'unknown'; attempt: BuyAttempt }
  /** An order this phone did not keep, read from the server first. */
  | { kind: 'opening'; reference: string }
  | { kind: 'order'; saved: SavedOrder };

/**
 * Which part of the buy is on screen, and what the phone remembers of it. An open order is shown first whenever the
 * screen opens, so a customer coming back from their bank app lands on its payment details. `reference` opens that order
 * instead.
 */
export function useBuyFlow(userId: string | null, reference?: string) {
  const { buyCrypto } = useCryptoApi();
  const { memory, update } = useBuyMemory(userId);
  /** Null until the customer moves: then the memory decides. */
  const [chosen, setChosen] = useState<BuyView | null>(null);
  const opened = useRef<BuyView | null>(null);

  useEffect(() => {
    setChosen(null);
    opened.current = null;
  }, [userId]);

  // The first view comes from the memory once, so an order that ends while it is shown stays on screen
  if (memory !== null && opened.current === null) {
    const latest = reference ? memory.orders.find((item) => item.order.reference === reference) : memory.orders[0];
    opened.current = reference && !latest ? { kind: 'opening', reference } : latest ? { kind: 'order', saved: latest } : memory.attempt ? { kind: 'unknown', attempt: memory.attempt } : { kind: 'form' };
  }
  const view: BuyView | null = memory === null ? null : (chosen ?? opened.current);

  const saveOrder = useCallback(
    (saved: SavedOrder) => {
      const { reference, status } = saved.order;
      setChosen({ kind: 'order', saved });
      void update((known) => (isFinalStatus(status) ? forgetOrder(known, reference) : rememberOrder(known, saved)));
    },
    [update],
  );

  /** The attempt is settled: it became an order, or a clear refusal of its first try placed nothing. */
  const dropAttempt = useCallback(() => void update((known) => ({ ...known, attempt: null })), [update]);

  /**
   * Places the order, or finds the one this key already placed. The attempt is stored before it is sent, so a crash or a
   * lost answer can still be followed up. Rejects as `PinSheet` expects.
   */
  const place = useCallback(
    async (attempt: BuyAttempt, pin: string): Promise<void> => {
      await update((known) => ({ ...known, attempt }));
      const answer: unknown = await buyCrypto({
        idempotencyKey: attempt.idempotencyKey,
        // The API takes a JSON number; the server reads its shortest text back as an exact decimal
        amount: Number(attempt.amount),
        token: attempt.token,
        network: attempt.network,
        pin,
      });
      const order = parseBuyOrder(answer);
      if (!order) throw new UnreadableAnswerError();
      // Saved before the attempt is dropped, so there is no moment when the phone remembers neither
      saveOrder({ order, quotedCrypto: attempt.quotedCrypto, networkName: attempt.networkName, markedSent: false });
      dropAttempt();
    },
    [buyCrypto, dropAttempt, saveOrder, update],
  );

  const applyStatus = useCallback(
    (saved: SavedOrder, status: OrderStatus) => {
      const order = withStatus(saved.order, status);
      if (order !== saved.order) saveOrder({ ...saved, order });
    },
    [saveOrder],
  );

  const markSent = useCallback((saved: SavedOrder) => saveOrder({ ...saved, markedSent: true }), [saveOrder]);

  return { view, memory, show: setChosen, place, dropAttempt, applyStatus, markSent };
}

export function isRefusal(error: unknown): boolean {
  return requestOutcome(error) === 'rejected';
}
