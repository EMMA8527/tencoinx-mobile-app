/**
 * Where each transaction opens, and the links other screens use to reach history. Pure, no imports.
 * Every detail screen takes one param: the transaction's `reference`. The money detail keeps its old path
 * (`/pay/fiat-receipt`), which the Pay tab opens, and also reads that screen's old `txId`.
 */
import type { TxKind } from './types';

export const DETAIL_PATH: Record<TxKind, string> = {
  money: '/pay/fiat-receipt',
  crypto: '/transaction/crypto-transaction-detail',
  trade: '/transaction/trade-transaction-detail',
};

export interface DetailLink {
  pathname: string;
  params: { reference: string };
}

export const detailLink = (kind: TxKind, reference: string): DetailLink => ({
  pathname: DETAIL_PATH[kind],
  params: { reference },
});

/**
 * The reference a detail route was opened with. `reference` is the param; `txId`, `refId` and `id` are what earlier
 * versions of the lists passed, and are still read so an old link keeps working.
 */
export function referenceFromParams(params: Partial<Record<'reference' | 'txId' | 'refId' | 'id', string | string[]>>): string {
  for (const key of ['reference', 'txId', 'refId', 'id'] as const) {
    const value = params[key];
    const first = Array.isArray(value) ? value[0] : value;
    if (first && first.trim().length > 0) return first.trim();
  }
  return '';
}
