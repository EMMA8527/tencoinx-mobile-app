import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/services/api';
import { requestOutcome } from '@/components/ui/requestError';
import { ApiError } from '@/services/apiError';
import { isFinalStatus, parseBuyOrder, parseListedOrders, type BuyOrder, type ListedOrder } from './order';
import { dataOf, UnreadableAnswerError } from './request';

const STATUS_POLL_MS = 15_000;

/**
 * One order from the server, with how to pay it, read again every 15 seconds until it is final. It works on any phone:
 * the server answers for the customer who placed the order.
 */
export function useBuyOrder(reference: string, enabled = true) {
  const { getToken } = useAuth();
  return useQuery({
    queryKey: ['api', 'buy-order', reference],
    queryFn: async (): Promise<BuyOrder> => {
      const token = await getToken();
      if (!token) throw new ApiError('Unauthorized', 401);
      const order = parseBuyOrder(dataOf(await api.crypto.getBuy(token, reference)));
      if (!order) throw new UnreadableAnswerError();
      return order;
    },
    enabled,
    staleTime: 0,
    refetchInterval: ({ state }) => (state.data && isFinalStatus(state.data.status) ? false : STATUS_POLL_MS),
    // A refusal (not found) will not change by asking again
    retry: (failures, error) => failures < 1 && requestOutcome(error) === 'unknown',
  });
}

/** Unpaid buys on the server, newest first, whichever phone placed them. */
export function usePendingOrders(userId: string | null) {
  const { getToken } = useAuth();
  return useQuery({
    queryKey: ['api', 'buy-orders-pending', userId],
    queryFn: async (): Promise<ListedOrder[]> => {
      const token = await getToken();
      if (!token) return [];
      const answer: unknown = await api.crypto.getTradeTransactions(token, { type: 'buy', status: 'pending', limit: 10 });
      return parseListedOrders(dataOf(answer)).filter((order) => order.status === 'pending');
    },
    enabled: userId !== null,
    staleTime: 0,
  });
}
