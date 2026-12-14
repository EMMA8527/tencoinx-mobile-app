import { useCallback, useEffect, useRef, useState } from 'react';
import { useCryptoApi } from '@/contexts/app/CryptoApiContext';
import { requestErrorText, requestOutcome } from '@/components/ui/requestError';
import { parseBuyQuote, type BuyQuote } from './order';
import { UnreadableAnswerError } from './request';

/** Wait this long after the last keystroke. Every new amount makes the server open an order with the payment partner. */
const QUOTE_DELAY_MS = 2000;
/** The server keeps a buy price for 10 minutes (QUOTE_LIFETIME_MS, quidax.provider.ts) but does not send the time. */
const QUOTE_LIFETIME_MS = 10 * 60 * 1000;

export interface BuyQuoteRequest {
  token: string;
  network: string;
  /** A plain decimal string with at most 2 decimals. */
  amount: string;
  currency: string;
}

export type QuoteState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  /** `expiresAt`: the latest moment the server can still honour this price. */
  | { kind: 'ready'; quote: BuyQuote; expiresAt: number }
  /** `canRetry` is false when the server refused: asking the same again gives the same answer. */
  | { kind: 'failed'; message: string; canRetry: boolean; cause: unknown };

/**
 * The server's price for a buy, once the customer stops typing. An answer for an older input is dropped. Pass null while
 * there is nothing to price. `refresh` asks again at once.
 */
export function useBuyQuote(request: BuyQuoteRequest | null): { state: QuoteState; refresh: () => void } {
  const { getTradeQuote } = useCryptoApi();
  // Kept with the input it answers, so a price is never shown beside another amount, not even for one frame
  const [answered, setAnswered] = useState<{ key: string; state: QuoteState } | null>(null);
  const [refreshes, setRefreshes] = useState(0);
  const refreshed = useRef(0);
  // A price the server repeats is as old as when it was first seen
  const firstSeen = useRef(new Map<string, number>());

  const active = request !== null;
  const { token = '', network = '', amount = '', currency = '' } = request ?? {};
  const key = [token, network, amount, currency, refreshes].join('|');

  useEffect(() => {
    if (!active) return undefined;
    const now = refreshes !== refreshed.current;
    refreshed.current = refreshes;
    let cancelled = false;

    const load = async () => {
      try {
        // The API takes a JSON number; the server reads its shortest text back as an exact decimal
        const answer: unknown = await getTradeQuote({
          action: 'buy',
          token,
          network,
          amount: Number(amount),
          amountType: 'fiat',
          currency,
        });
        if (cancelled) return;
        const quote = parseBuyQuote(answer);
        if (!quote) throw new UnreadableAnswerError();
        const seen = (quote.id === null ? undefined : firstSeen.current.get(quote.id)) ?? Date.now();
        if (quote.id !== null) firstSeen.current.set(quote.id, seen);
        setAnswered({ key, state: { kind: 'ready', quote, expiresAt: seen + QUOTE_LIFETIME_MS } });
      } catch (cause) {
        if (cancelled) return;
        setAnswered({
          key,
          state: {
            kind: 'failed',
            message: requestErrorText(cause, "We couldn't get a price just now. Check your connection and try again."),
            canRetry: requestOutcome(cause) === 'unknown',
            cause,
          },
        });
      }
    };
    const timer = setTimeout(() => void load(), now ? 0 : QUOTE_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [active, key, token, network, amount, currency, refreshes, getTradeQuote]);

  const refresh = useCallback(() => setRefreshes((count) => count + 1), []);
  const state: QuoteState = !active
    ? { kind: 'idle' }
    : answered?.key === key
      ? answered.state
      : { kind: 'loading' };
  return { state, refresh };
}
