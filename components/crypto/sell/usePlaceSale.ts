import { useCallback } from 'react';
import uuid from 'react-native-uuid';
import { UnansweredError } from '@/components/attempts/attemptRules';
import { sendAttempt } from '@/components/attempts/attemptShelf';
import { requestErrorText } from '@/components/ui/requestError';
import { useCryptoApi } from '@/contexts/app/CryptoApiContext';
import { readSale } from './sale';
import { isPriceMoved, isSameSale, type SaleAttempt, type SaleDetails } from './saleAttempt';
import { saleShelf } from './saleShelf';
import { exactNumber } from './sellMath';
import { useSaleApi } from './useSaleApi';

export type PlaceSaleResult =
  | { kind: 'placed'; reference: string }
  /** No clear answer: the sale may exist. */
  | { kind: 'unknown'; attempt: SaleAttempt }
  /** Refused before anything moved: the customer needs to see the new price. */
  | { kind: 'price-moved'; message: string };

/** What `POST /crypto/sell` takes. The shared context's type does not list the last two yet; it sends what it is given. */
interface SellRequest {
  idempotencyKey: string;
  amount: number;
  token: string;
  network: string;
  pin: string;
  payoutAccountId: string;
  minFiatAmount: string;
}

const ENDED = "That sale didn't go through and nothing was paid out. Close this to start a new one.";

/**
 * Sends a sale. Throws an Error with the customer's message when the server refused it, or when nothing was sent.
 * `repeat` is an open attempt to send again; without it, a new one is made.
 */
export function usePlaceSale(slot: string | null) {
  const { sellCrypto } = useCryptoApi();
  const { listSales } = useSaleApi();

  return useCallback(
    async (details: SaleDetails, pin: string, repeat?: SaleAttempt): Promise<PlaceSaleResult> => {
      if (slot === null) throw new Error('Sign in again to continue.');
      const amount = exactNumber(details.amount);
      if (amount === null) throw new Error('This amount has too many digits. Use fewer decimals.');

      const start = async (): Promise<SaleAttempt> => {
        const sales = await listSales().catch((error: unknown) => {
          throw new Error(requestErrorText(error, 'Nothing was sent. Check your connection and try again.'));
        });
        return { ...details, key: String(uuid.v4()), knownReferences: sales.map(({ reference }) => reference), sentAt: 0 };
      };

      const result = await sendAttempt({
        shelf: saleShelf,
        slot,
        noun: 'sale',
        fresh: repeat ?? (await start()),
        same: isSameSale,
        repeatOf: repeat?.key,
        now: Date.now,
        send: async (attempt) => {
          const request: SellRequest = {
            idempotencyKey: attempt.key,
            amount,
            token: attempt.token,
            network: attempt.network,
            payoutAccountId: attempt.payoutAccountId,
            minFiatAmount: attempt.minFiatAmount,
            pin,
          };
          const answer: unknown = await sellCrypto(request);
          const sale = readSale(answer);
          // Accepted, but the answer cannot be read: the sale exists, so it is looked for
          if (!sale) throw new UnansweredError();
          return sale;
        },
      });

      switch (result.kind) {
        case 'accepted':
          return { kind: 'placed', reference: result.answer.reference };
        case 'unknown':
          return result;
        case 'refused':
          if (result.settled && isPriceMoved(result.error.message)) return { kind: 'price-moved', message: result.error.message };
          throw new Error(result.ended ? ENDED : result.error.message);
      }
    },
    [slot, sellCrypto, listSales],
  );
}
