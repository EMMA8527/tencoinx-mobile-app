import { useCallback, useMemo } from 'react';
import { useInfiniteQuery, useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { api, type SupportCaller } from '@/services/api';
import { useInView } from '@/hooks/useInView';
import { requestOutcome } from '@/components/ui/requestError';
import {
  isTicketId,
  MESSAGE_PAGE_SIZE,
  parseClosedTicket,
  parseConversationPage,
  parseTicketList,
  parseUnreadCount,
  parseWrittenMessage,
  TICKET_PAGE_SIZE,
  type ConversationPage,
  type TicketHead,
  type TicketListPage,
  type TicketMessage,
  type TicketRow,
  type WrittenMessage,
} from './supportModel';
import { countAfterReading, listAfterReading, mergeMessages, nextCheckMs } from './ticketRules';

/**
 * Everything the support screens read from and write to the server. It needs a customer id and what to sign a request
 * with, nothing else: no wallet, no profile and no balance. `supportOnly`: they are signed in to support alone (D-039),
 * and nothing on the screen may lead out of it.
 */
export function useSupportSession(): {
  supportOnly: boolean;
  userId: string | null;
  requireToken: () => Promise<SupportCaller>;
} {
  const { session, getToken } = useAuth();
  const credential = session.kind === 'support' ? session.credential : null;
  const requireToken = useCallback(async (): Promise<SupportCaller> => {
    // Its own credential, never looked for where a full session's token is kept
    const caller = credential ?? (await getToken());
    if (!caller) throw new Error('Sign in again to continue.');
    return caller;
  }, [credential, getToken]);
  return {
    supportOnly: session.kind === 'support',
    userId: session.kind === 'support' || session.kind === 'full' ? session.userId : null,
    requireToken,
  };
}

/** The key prefix push notices invalidate. */
export const SUPPORT_KEY_ROOT = ['api', 'support'] as const;
const listKey = (userId: string | null) => [...SUPPORT_KEY_ROOT, 'list', userId] as const;
const unreadKey = (userId: string | null) => [...SUPPORT_KEY_ROOT, 'unread', userId] as const;
const ticketKey = (userId: string | null, id: string) => [...SUPPORT_KEY_ROOT, 'ticket', userId, id] as const;

/** One more try when no answer came; a refusal from the server is final. */
const retryLostAnswer = (failures: number, error: unknown): boolean => failures < 1 && requestOutcome(error) === 'unknown';

// --------------------------------------------------------------------------------------------------------------------
// The list and the count
// --------------------------------------------------------------------------------------------------------------------

/** How many requests have an answer the customer has not read. Null until known, and when it could not be read. */
export function useUnreadAnswers() {
  const { userId, requireToken } = useSupportSession();
  const query = useQuery({
    queryKey: unreadKey(userId),
    queryFn: async () => parseUnreadCount(await api.support.unread(await requireToken())),
    enabled: userId !== null,
    refetchOnMount: 'always',
    retry: retryLostAnswer,
  });
  return { count: query.data ?? null, error: query.error, refetch: query.refetch };
}

export interface RequestList {
  rows: readonly TicketRow[];
  dropped: number;
  isLoading: boolean;
  isRefreshing: boolean;
  isFetchingMore: boolean;
  hasMore: boolean;
  /** The last request failed. Rows already loaded stay on screen under a banner. */
  error: unknown;
  moreFailed: boolean;
  refresh: () => Promise<void>;
  loadMore: () => void;
}

/** The customer's requests, latest activity first, in pages. A request that moved to an earlier page is shown once. */
export function useRequestList(): RequestList {
  const { userId, requireToken } = useSupportSession();
  const query = useInfiniteQuery({
    queryKey: listKey(userId),
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }) =>
      parseTicketList(await api.support.list(await requireToken(), { cursor: pageParam ?? undefined, limit: TICKET_PAGE_SIZE })),
    getNextPageParam: (last) => last.nextCursor,
    enabled: userId !== null,
    retry: retryLostAnswer,
  });
  const pages = query.data?.pages;
  const rows = (() => {
    const seen = new Set<string>();
    return (pages ?? []).flatMap((page) => page.rows).filter((row) => !seen.has(row.id) && seen.add(row.id));
  })();
  const { refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = query;
  // Stable, so a screen can refresh when it comes into focus without refreshing on every render
  const refresh = useCallback(async () => void (await refetch()), [refetch]);
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);
  return {
    rows,
    dropped: pages?.reduce((sum, page) => sum + page.dropped, 0) ?? 0,
    isLoading: query.isLoading,
    isRefreshing: query.isRefetching && !isFetchingNextPage,
    isFetchingMore: isFetchingNextPage,
    hasMore: hasNextPage,
    error: query.error,
    moreFailed: query.isFetchNextPageError,
    refresh,
    loadMore,
  };
}

// --------------------------------------------------------------------------------------------------------------------
// One conversation
// --------------------------------------------------------------------------------------------------------------------

/** The server sends a conversation oldest first, in pages, so the newest end is reached by walking to it. */
const MAX_PAGES_PER_LOOK = 50;

export interface Conversation {
  ticket: TicketHead;
  /** Oldest first. */
  messages: readonly TicketMessage[];
  /** Where the last page began. A look starts there: the final page is read again, so new messages are one request away. */
  tailCursor: string | null;
  /** Looks since anything changed: it slows the pace. */
  quietChecks: number;
  /** A very long conversation is read over several looks; true while the newest messages may not be here yet. */
  catchingUp: boolean;
}

/**
 * One look at a conversation. The first look walks every page from the start, a later one starts at the page that was
 * last (the server's cursor is the last message of the page before), so a refresh is a single request however long the
 * conversation is. O(pages) requests the first time, O(1) after. Reading marks the request read on the server.
 */
async function lookAtConversation(
  token: SupportCaller,
  id: string,
  previous: Conversation | undefined,
): Promise<Conversation> {
  let cursor = previous?.tailCursor ?? null;
  let messages: readonly TicketMessage[] = previous?.messages ?? [];
  let ticket: TicketHead | undefined;
  let tailCursor = cursor;
  let catchingUp = false;

  for (let pages = 1; ; pages++) {
    const page: ConversationPage = parseConversationPage(
      await api.support.get(token, id, { cursor: cursor ?? undefined, limit: MESSAGE_PAGE_SIZE }),
    );
    ticket = page.ticket;
    messages = mergeMessages(messages, page.messages);
    tailCursor = cursor;
    if (page.nextCursor === null) break;
    cursor = page.nextCursor;
    if (pages >= MAX_PAGES_PER_LOOK) {
      // The next look carries on from here
      tailCursor = cursor;
      catchingUp = true;
      break;
    }
  }

  const changed = !previous || messages !== previous.messages || ticket.status !== previous.ticket.status;
  return { ticket, messages, tailCursor, quietChecks: changed ? 0 : previous.quietChecks + 1, catchingUp };
}

/** A conversation, looked at again while it is in view. Nothing is asked in the background, behind the lock or once closed. */
export function useConversation(id: string) {
  const { userId, requireToken } = useSupportSession();
  const queryClient = useQueryClient();
  const { afterRead } = useSupportCache();
  const inView = useInView();
  const key = ticketKey(userId, id);

  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      const previous = queryClient.getQueryData<Conversation>(key);
      const looked = await lookAtConversation(await requireToken(), id, previous);
      // The look marked the request read at the server: the list and the count follow at once
      afterRead(id, previous === undefined);
      return looked;
    },
    enabled: isTicketId(id) && userId !== null && inView,
    refetchInterval: ({ state }) =>
      state.data
        ? nextCheckMs({ status: state.data.ticket.status, quietChecks: state.data.quietChecks, failures: state.error ? Math.min(state.errorUpdateCount, 4) : 0 })
        : false,
    retry: retryLostAnswer,
  });

  return { conversation: query.data ?? null, error: query.error, isLoading: query.isLoading, isRefreshing: query.isRefetching, refetch: query.refetch };
}

// --------------------------------------------------------------------------------------------------------------------
// Writing
// --------------------------------------------------------------------------------------------------------------------

/** What the screens do to the server and the cache after an action. The keys are made by the caller and kept with the draft. */
export function useSupportCache() {
  const queryClient = useQueryClient();
  const { userId } = useSupportSession();

  return useMemo(() => {
    const changeConversation = (id: string, next: (conversation: Conversation) => Conversation) =>
      queryClient.setQueryData<Conversation>(ticketKey(userId, id), (conversation) => (conversation ? next(conversation) : conversation));
    const listChanged = () => void queryClient.invalidateQueries({ queryKey: listKey(userId) });

    return {
      /** Opening a request marked it read. Its row and the count agree at once, without waiting for the next look. */
      afterRead(id: string, firstLook: boolean): void {
        let flipped = false;
        queryClient.setQueryData<InfiniteData<TicketListPage, string | null>>(listKey(userId), (data) => {
          if (!data) return data;
          const pages = data.pages.map((page) => {
            const next = listAfterReading(page, id);
            flipped = flipped || next !== page;
            return next;
          });
          return flipped ? { ...data, pages } : data;
        });
        if (flipped) queryClient.setQueryData<number | null>(unreadKey(userId), (count) => countAfterReading(count ?? null));
        // The list was not loaded, so this may have been an unread one: ask the server once
        else if (firstLook) void queryClient.invalidateQueries({ queryKey: unreadKey(userId) });
      },

      /** A new request was made: it opens at once, and the list will show it. */
      afterOpen(page: ConversationPage): void {
        // Only a whole conversation can stand in for a look: a first page that is not the last would hide the rest
        if (page.nextCursor === null) {
          queryClient.setQueryData<Conversation>(ticketKey(userId, page.ticket.id), {
            ticket: page.ticket,
            messages: page.messages,
            tailCursor: null,
            quietChecks: 0,
            catchingUp: false,
          });
        }
        listChanged();
      },

      /** The server took a message: it joins the conversation, and the request moved (a resolved one is open again). */
      afterWrite(id: string, written: WrittenMessage): void {
        changeConversation(id, (conversation) => ({
          ...conversation,
          ticket: written.ticket ? { ...conversation.ticket, ...written.ticket } : conversation.ticket,
          messages: mergeMessages(conversation.messages, [written.message]),
          quietChecks: 0,
        }));
        listChanged();
      },

      afterClose(id: string, row: TicketRow): void {
        changeConversation(id, (conversation) => ({ ...conversation, ticket: { ...conversation.ticket, ...row }, quietChecks: 0 }));
        listChanged();
      },

      /** The server said something changed that the screen did not know (a closed request, a missing one): look again. */
      lookAgain(id: string): void {
        void queryClient.invalidateQueries({ queryKey: ticketKey(userId, id) });
      },
    };
  }, [queryClient, userId]);
}

/** The requests to the server, with the session in one place. */
export function useSupportApi() {
  const { requireToken } = useSupportSession();
  return useMemo(
    () => ({
      open: async (key: string, body: Parameters<typeof api.support.open>[2]): Promise<ConversationPage> =>
        parseConversationPage(await api.support.open(await requireToken(), key, body)),
      write: async (id: string, key: string, text: string): Promise<WrittenMessage> =>
        parseWrittenMessage(await api.support.write(await requireToken(), id, key, text)),
      close: async (id: string): Promise<TicketRow> => parseClosedTicket(await api.support.close(await requireToken(), id)),
    }),
    [requireToken],
  );
}
