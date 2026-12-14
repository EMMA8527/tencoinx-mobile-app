import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePayApi } from '@/contexts/app/PayApiContext';
import { requestErrorText } from '@/components/ui/requestError';
import { ApiError } from '@/services/apiError';
import { isOwnLookup, lookupKey, parseRecipientQuery, type OwnIdentity, type RecipientLookup } from './recipientQuery';
import { parseRecipient, type Recipient } from './sendData';

/** Long enough that a pause between words does not spend one of the 30 lookups the server allows in 15 minutes. */
const DEBOUNCE_MS = 600;

type Answer =
  | { kind: 'found'; recipient: Recipient }
  | { kind: 'not-found' }
  | { kind: 'failed'; message: string }
  | { kind: 'throttled' };

export type SearchState =
  | { kind: 'idle' }
  | { kind: 'incomplete'; hint?: string }
  | { kind: 'own' }
  | { kind: 'searching' }
  | Answer;

function answerForError(error: unknown): Answer {
  if (error instanceof ApiError && error.status === 429) return { kind: 'throttled' };
  // Also the server's answer for a suspended or closed account: it does not say which
  if (error instanceof ApiError && error.status === 404) return { kind: 'not-found' };
  return { kind: 'failed', message: requestErrorText(error, "We couldn't search. Check your connection, then try again.") };
}

export interface RecipientSearchInput {
  text: string;
  dialCode: string | null;
  own: OwnIdentity;
  /** Skip the pause: the text came from a tap, not from typing. */
  immediate: boolean;
}

/**
 * Looks up the member the typed text names. An answer is kept with the lookup it belongs to, so one that arrives after
 * the text changed is never shown, and going back to an earlier text costs no second request.
 */
export function useRecipientSearch({ text, dialCode, own, immediate }: RecipientSearchInput): {
  state: SearchState;
  /** Looks up now: the keyboard's search key, or Retry. */
  searchNow: () => void;
} {
  const { findRecipient } = usePayApi();
  const { mutateAsync } = findRecipient;
  const parsed = useMemo(() => parseRecipientQuery(text, dialCode), [text, dialCode]);
  const lookup = parsed.kind === 'ready' && !isOwnLookup(parsed.lookup, own) ? parsed.lookup : null;
  const key = lookup ? lookupKey(lookup) : null;

  const [answers, setAnswers] = useState<Readonly<Record<string, Answer>>>({});
  // After a 429 nothing is looked up by itself until the person asks and it works again
  const [paused, setPaused] = useState(false);
  const inFlight = useRef(new Set<string>());

  const run = useCallback(
    async (wanted: RecipientLookup) => {
      const id = lookupKey(wanted);
      if (inFlight.current.has(id)) return;
      inFlight.current.add(id);
      setPaused(false);
      setAnswers((known) => Object.fromEntries(Object.entries(known).filter(([knownId]) => knownId !== id)));
      let answer: Answer;
      try {
        const body: unknown = await mutateAsync(wanted);
        const recipient = parseRecipient(body);
        answer = recipient ? { kind: 'found', recipient } : { kind: 'failed', message: "We couldn't read the answer. Try again." };
      } catch (error) {
        answer = answerForError(error);
      } finally {
        inFlight.current.delete(id);
      }
      setPaused(answer.kind === 'throttled');
      setAnswers((known) => ({ ...known, [id]: answer }));
    },
    [mutateAsync],
  );

  const answer = key === null ? undefined : answers[key];
  const waiting = key !== null && answer === undefined && !paused;

  // `lookup` is rebuilt whenever the sender's own details are; only a new key is a new search
  const latestLookup = useRef(lookup);
  useEffect(() => {
    latestLookup.current = lookup;
  });

  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setTimeout(
      () => {
        if (latestLookup.current) void run(latestLookup.current);
      },
      immediate ? 0 : DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [key, waiting, immediate, run]);

  const searchNow = useCallback(() => {
    const wanted = latestLookup.current;
    if (wanted && answers[lookupKey(wanted)]?.kind !== 'found') void run(wanted);
  }, [answers, run]);

  let state: SearchState;
  if (parsed.kind === 'empty') state = { kind: 'idle' };
  else if (parsed.kind === 'incomplete') state = { kind: 'incomplete', hint: parsed.hint };
  else if (key === null) state = { kind: 'own' };
  else state = answer ?? (paused ? { kind: 'throttled' } : { kind: 'searching' });

  return { state, searchNow };
}
