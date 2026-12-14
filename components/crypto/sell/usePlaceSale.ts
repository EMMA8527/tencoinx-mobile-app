import { useCallback } from 'react';
import uuid from 'react-native-uuid';
import { requestErrorText } from '@/components/ui/requestError';
import { useCryptoApi } from '@/contexts/app/CryptoApiContext';
import { readSale } from './sale';
import { isSameSale, readSaleFailure, type SaleAttempt, type SaleDetails } from './saleAttempt';
import { exactNumber } from './sellMath';
import { useSaleApi } from './useSaleApi';
import type { SaleAttemptStore } from './useSaleAttempt';

export type PlaceSaleResult =
  | { kind: 'placed'; reference: string }
  /** No clear answer: the sale may exist. */
  | { kind: 'unknown' }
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

/**
 * Sends a sale. Throws an Error with the customer's message when the server refused it, or when nothing was sent.
 *
 * Order matters: the attempt is stored, as uncertain, before the request leaves. If the app dies at any point after
 * that, the next visit finds it and looks for the sale instead of offering a second one.
 */
export function usePlaceSale({ attempt: stored, save, clear }: SaleAttemptStore) {
  const { sellCrypto } = useCryptoApi();
  const { listSales } = useSaleApi();

  return useCallback(
    async (details: SaleDetails, pin: string): Promise<PlaceSaleResult> => {
      const amount = exactNumber(details.amount);
      if (amount === null) throw new Error('This amount has too many digits. Use fewer decimals.');

      const prior = stored && isSameSale(stored, details) ? stored : null;
      const unansweredSince = prior?.uncertain ? prior.sentAt : null;
      let attempt: SaleAttempt;
      if (prior) {
        attempt = prior;
      } else {
        const sales = await listSales().catch((error: unknown) => {
          throw new Error(requestErrorText(error, 'Nothing was sent. Check your connection and try again.'));
        });
        const knownReferences = sales.map(({ reference }) => reference);
        attempt = { ...details, key: String(uuid.v4()), knownReferences, uncertain: true, sentAt: Date.now() };
        await save(attempt).catch(() => {
          throw new Error("Nothing was sent: this phone couldn't save the sale. Free some space and try again.");
        });
      }

      const request: SellRequest = {
        idempotencyKey: attempt.key,
        amount,
        token: attempt.token,
        network: attempt.network,
        payoutAccountId: attempt.payoutAccountId,
        minFiatAmount: attempt.minFiatAmount,
        pin,
      };
      try {
        const answer: unknown = await sellCrypto(request);
        const sale = readSale(answer);
        // Accepted, but the answer cannot be read: the sale exists, so it is looked for
        if (!sale) return { kind: 'unknown' };
        clear();
        return { kind: 'placed', reference: sale.reference };
      } catch (error) {
        const failure = readSaleFailure(error, unansweredSince, Date.now());
        if (failure.kind === 'unknown') {
          await save({ ...attempt, sentAt: Date.now() }).catch(() => undefined);
          return { kind: 'unknown' };
        }
        if (failure.forget) clear();
        if (failure.priceMoved && failure.forget) return { kind: 'price-moved', message: failure.message };
        throw new Error(failure.message);
      }
    },
    [stored, save, clear, sellCrypto, listSales],
  );
}
