import { useQuery } from '@tanstack/react-query';
import { useInView } from '@/hooks/useInView';
import { requestOutcome } from '@/components/ui/requestError';
import { nextCheckMs } from './sale';
import { findAttemptedSale, type SaleAttempt } from './saleAttempt';
import { useSaleApi } from './useSaleApi';

export { useInView } from '@/hooks/useInView';

/** Follows one sale until the server calls it finished. Asks nothing while the screen is not in view. */
export function useSale(reference: string) {
  const { getSale } = useSaleApi();
  const inView = useInView();
  return useQuery({
    queryKey: ['api', 'crypto-sale', reference],
    queryFn: () => getSale(reference),
    enabled: inView,
    refetchInterval: ({ state }) => nextCheckMs(state.data?.state, state.dataUpdateCount + state.errorUpdateCount),
    retry: (failures, error) => failures < 1 && requestOutcome(error) === 'unknown',
  });
}

const FAST_LOOKS = 24;

/** Looks for the sale an unanswered request may have made. `data` is undefined before the first look, null when not found. */
export function useFindSale(attempt: SaleAttempt) {
  const { listSales } = useSaleApi();
  const inView = useInView();
  return useQuery({
    queryKey: ['api', 'crypto-sale-search', attempt.key],
    queryFn: async () => findAttemptedSale(await listSales(), attempt),
    enabled: inView,
    refetchInterval: ({ state }) => (state.data ? false : state.dataUpdateCount < FAST_LOOKS ? 5_000 : 30_000),
    retry: false,
    gcTime: 0,
  });
}
