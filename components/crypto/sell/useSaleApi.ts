import { useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/services/api';
import { ApiError } from '@/services/apiError';
import { readSale, readSales, type Sale } from './sale';

/** The sale inside `{ data }`, the shape every trade endpoint answers with. */
function dataOf(body: unknown): unknown {
  return typeof body === 'object' && body !== null && 'data' in body ? body.data : null;
}

/** The reads a sale needs beyond the shared crypto context. */
export function useSaleApi() {
  const { getToken } = useAuth();

  const requireToken = useCallback(async () => {
    const token = await getToken();
    if (!token) throw new Error('Sign in again to continue.');
    return token;
  }, [getToken]);

  const getSale = useCallback(
    async (reference: string): Promise<Sale> => {
      const sale = readSale(dataOf(await api.crypto.getSale(await requireToken(), reference)));
      if (!sale) throw new ApiError('This sale could not be read', 502);
      return sale;
    },
    [requireToken],
  );

  /** The customer's latest sales, newest first. */
  const listSales = useCallback(async (): Promise<Sale[]> => {
    const answer = await api.crypto.getTradeTransactions(await requireToken(), { type: 'sell', limit: 50, period: 'all' });
    return readSales(answer?.data);
  }, [requireToken]);

  return { getSale, listSales };
}
