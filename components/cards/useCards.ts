import { keepPreviousData, useMutation, useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { requestOutcome } from '@/components/ui/requestError';
import { requireCardsApi } from './cardsApi';
import type {
  CardActivityItem,
  CardFigures,
  CardQuote,
  CardRequest,
  CardRequestDraft,
  CardRequestOptions,
  CardSummary,
  DeliveryAddress,
  DeliveryOptions,
} from './types';

/** One place for every cache key, so a freeze can refresh exactly what it changed. */
const keys = {
  cards: ['cards', 'list'] as const,
  requests: ['cards', 'requests'] as const,
  figures: (cardId: string) => ['cards', 'figures', cardId] as const,
  activity: (cardId: string) => ['cards', 'activity', cardId] as const,
  options: ['cards', 'request-options'] as const,
  delivery: ['cards', 'delivery-options'] as const,
  quote: (signature: string) => ['cards', 'quote', signature] as const,
};

/** Failures are unknown until a request fails: a refusal carries the server's message, a lost connection a TypeError. */
type Query<T> = UseQueryResult<T, unknown>;

const STALE_MS = 30 * 1000;

/** A lost connection or a 5xx may be a blip: one more try. A refusal (4xx), or no issuer wired, will not change. */
const retryOnce = (failures: number, error: unknown): boolean => failures < 1 && requestOutcome(error) === 'unknown';

export const useCardsList = (): Query<readonly CardSummary[]> =>
  useQuery({ queryKey: keys.cards, queryFn: async () => requireCardsApi().listCards(), staleTime: STALE_MS, retry: retryOnce });

export const useCardRequests = (): Query<readonly CardRequest[]> =>
  useQuery({ queryKey: keys.requests, queryFn: async () => requireCardsApi().listRequests(), staleTime: STALE_MS, retry: retryOnce });

export const useCardFigures = (cardId: string | null): Query<CardFigures> =>
  useQuery({
    queryKey: keys.figures(cardId ?? ''),
    queryFn: async () => requireCardsApi().getFigures(cardId ?? ''),
    enabled: cardId !== null,
    staleTime: STALE_MS,
    retry: retryOnce,
  });

export const useCardActivity = (cardId: string | null): Query<readonly CardActivityItem[]> =>
  useQuery({
    queryKey: keys.activity(cardId ?? ''),
    queryFn: async () => requireCardsApi().listActivity(cardId ?? ''),
    enabled: cardId !== null,
    staleTime: STALE_MS,
    retry: retryOnce,
  });

export const useRequestOptions = (): Query<CardRequestOptions> =>
  useQuery({ queryKey: keys.options, queryFn: async () => requireCardsApi().getRequestOptions(), staleTime: STALE_MS, retry: retryOnce });

export const useDeliveryOptions = (): Query<DeliveryOptions> =>
  useQuery({ queryKey: keys.delivery, queryFn: async () => requireCardsApi().getDeliveryOptions(), staleTime: STALE_MS, retry: retryOnce });

/**
 * The server's price for a draft. `null` while the draft is incomplete or the amount is not valid. The last quote stays
 * on screen while the next one loads, so the total never flashes empty on each keystroke.
 */
export function useCardQuote(draft: CardRequestDraft | null, signature: string): Query<CardQuote> {
  return useQuery({
    queryKey: keys.quote(signature),
    queryFn: async () => {
      if (draft === null) throw new Error('No draft to price.');
      return requireCardsApi().quoteRequest(draft);
    },
    enabled: draft !== null,
    placeholderData: keepPreviousData,
    // A price is only good for a moment: never serve one from cache for a different request
    gcTime: 60 * 1000,
    staleTime: 0,
    retry: retryOnce,
  });
}

/**
 * Freezes or unfreezes. No optimistic update: if the call fails the user must not believe a lost card is frozen. When
 * the outcome is unknown the list is read again, so the card shows what the server now has.
 */
export function useSetFrozen() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input: { cardId: string; frozen: boolean }) => requireCardsApi().setFrozen(input.cardId, input.frozen),
    onSuccess: (card) => {
      client.setQueryData<readonly CardSummary[]>(keys.cards, (cards) => cards?.map((item) => (item.id === card.id ? card : item)));
      void client.invalidateQueries({ queryKey: keys.activity(card.id) });
    },
    onError: (error) => {
      if (requestOutcome(error) === 'unknown') void client.invalidateQueries({ queryKey: keys.cards });
    },
  });
}

/** After a card is requested, the list and the requests are stale. */
export function useRefreshAfterRequest(): () => void {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: keys.cards });
    void client.invalidateQueries({ queryKey: keys.requests });
  };
}

/** Saves the delivery address to the user's profile. Idempotent on the server, so pressing again is safe. */
export function useSaveAddress() {
  return useMutation({ mutationFn: async (address: DeliveryAddress) => requireCardsApi().saveDeliveryAddress(address) });
}
