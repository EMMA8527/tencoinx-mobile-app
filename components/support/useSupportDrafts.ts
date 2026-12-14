import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import uuid from 'react-native-uuid';
import { sendOutgoing, queueMessage, submitRequest, type MessageResult, type RequestResult } from './supportActions';
import { withReply, withRequest, withUnsent } from './supportMemory';
import { supportStore } from './supportStore';
import type { ConversationPage, TransactionRef, WrittenMessage } from './supportModel';
import { failOutgoing, removeOutgoing, retryOutgoing, startRequest, type Outgoing, type RequestDetails, type RequestDraft } from './ticketRules';

/** A key as the server takes it: 8 to 128 letters, digits, - or _. A UUID is 36. */
export const makeKey = (): string => String(uuid.v4());

/** Typing writes to the phone at most this often. */
const SAVE_DELAY_MS = 600;

/**
 * Keeps the latest value and writes it once typing pauses, when the screen is left and when the app goes to the
 * background, so a draft survives any of them. `write` must be safe to call with the same value twice.
 */
function useSaveSoon<T>(write: (value: T) => void) {
  // With the writer of the moment it was typed: a session can end before the write, and its customer keeps the draft
  const pending = useRef<{ value: T; write: (value: T) => void } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const writeRef = useRef(write);
  writeRef.current = write;

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    const waiting = pending.current;
    pending.current = null;
    if (waiting) waiting.write(waiting.value);
  }, []);

  const saveSoon = useCallback(
    (value: T) => {
      pending.current = { value, write: writeRef.current };
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, SAVE_DELAY_MS);
    },
    [flush],
  );
  /** Drops what is waiting: it was sent, or the customer cleared it. */
  const cancel = useCallback(() => {
    clearTimeout(timer.current);
    pending.current = null;
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') flush();
    });
    return () => {
      subscription.remove();
      flush();
    };
  }, [flush]);

  return { saveSoon, flush, cancel };
}

// --------------------------------------------------------------------------------------------------------------------
// The new request
// --------------------------------------------------------------------------------------------------------------------

export interface RequestForm {
  /** Null while the phone is being read. */
  draft: RequestDraft | null;
  change: (fields: Partial<Pick<RequestDraft, 'category' | 'subject' | 'message' | 'transaction'>>) => void;
  submit: (send: (key: string, details: RequestDetails) => Promise<ConversationPage>) => Promise<RequestResult<ConversationPage>>;
}

/** The request being written, kept for this customer. `about` is the transaction the screen was opened for, if any. */
export function useRequestForm(userId: string | null, about: TransactionRef | null): RequestForm {
  const [draft, setDraft] = useState<RequestDraft | null>(null);
  const draftRef = useRef<RequestDraft | null>(null);
  const aboutId = about?.id ?? null;

  const { saveSoon, cancel } = useSaveSoon<RequestDraft>((value) => {
    if (userId === null) return;
    const empty = value.category === null && value.subject === '' && value.message === '' && value.sent === null;
    // A form with nothing typed keeps nothing, even when it was opened for a transaction
    void supportStore.change(userId, (memory) => withRequest(memory, empty ? null : value)).catch(() => undefined);
  });

  useEffect(() => {
    if (userId === null) return undefined;
    let active = true;
    supportStore
      .load(userId)
      .catch(() => null)
      .then((memory) => {
        if (!active) return;
        const start = startRequest(memory?.request ?? null, about);
        draftRef.current = start;
        setDraft(start);
      });
    return () => {
      active = false;
    };
    // `about` is read once per customer and transaction: later typing is the form's own
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, aboutId]);

  const change = useCallback<RequestForm['change']>(
    (fields) => {
      const current = draftRef.current;
      if (!current) return;
      const next = { ...current, ...fields };
      draftRef.current = next;
      setDraft(next);
      saveSoon(next);
    },
    [saveSoon],
  );

  const submit = useCallback<RequestForm['submit']>(
    async (send) => {
      const current = draftRef.current;
      if (!current || userId === null) return { kind: 'invalid', errors: {} };
      cancel();
      const result = await submitRequest({ userId, draft: current, store: supportStore, makeKey, send });
      // The key of this try stays on the form, so a try again after a lost answer carries it
      if (result.kind === 'unknown' || result.kind === 'refused') {
        draftRef.current = result.draft;
        setDraft(result.draft);
      }
      return result;
    },
    [cancel, userId],
  );

  return { draft, change, submit };
}

// --------------------------------------------------------------------------------------------------------------------
// One conversation: the answer being typed, and the messages on their way
// --------------------------------------------------------------------------------------------------------------------

export interface Composer {
  /** False until the phone's record has been read, so a draft is not typed over. */
  ready: boolean;
  text: string;
  setText: (text: string) => void;
  /** Messages the server has not confirmed, oldest first. */
  unsent: readonly Outgoing[];
  /** Keys of the ones leaving now. */
  sending: ReadonlySet<string>;
  /** Sends what is typed. Resolves with the outcome, or null when there was nothing to send or one is leaving. */
  send: () => Promise<MessageResult | null>;
  retry: (key: string) => Promise<MessageResult | null>;
  remove: (key: string) => void;
}

export function useComposer(
  userId: string | null,
  ticketId: string,
  write: (key: string, text: string) => Promise<WrittenMessage>,
  onSent: (written: WrittenMessage) => void,
): Composer {
  const [ready, setReady] = useState(false);
  const [text, setTextState] = useState('');
  const [unsent, setUnsent] = useState<readonly Outgoing[]>([]);
  const [sending, setSending] = useState<ReadonlySet<string>>(new Set());
  const busy = useRef(false);
  const touched = useRef(false);
  const writeRef = useRef(write);
  writeRef.current = write;
  const onSentRef = useRef(onSent);
  onSentRef.current = onSent;

  const { saveSoon, cancel } = useSaveSoon<string>((value) => {
    if (userId === null) return;
    void supportStore.change(userId, (memory) => withReply(memory, ticketId, value)).catch(() => undefined);
  });

  useEffect(() => {
    if (userId === null) return undefined;
    let active = true;
    setReady(false);
    supportStore
      .load(userId)
      .catch(() => null)
      .then((memory) => {
        if (!active) return;
        // Anything typed while the phone was being read is kept
        if (!touched.current) setTextState(memory?.replies[ticketId] ?? '');
        setUnsent(memory?.unsent[ticketId] ?? []);
        setReady(true);
      });
    return () => {
      active = false;
    };
  }, [userId, ticketId]);

  const setText = useCallback(
    (next: string) => {
      touched.current = true;
      setTextState(next);
      saveSoon(next);
    },
    [saveSoon],
  );

  const run = useCallback(
    async (outgoing: Outgoing): Promise<MessageResult | null> => {
      if (userId === null) return null;
      setSending((keys) => new Set(keys).add(outgoing.key));
      setUnsent((list) => retryOutgoing(list, outgoing.key));
      const result = await sendOutgoing({ userId, ticketId, store: supportStore }, outgoing, (key, body) => writeRef.current(key, body));
      setSending((keys) => {
        const next = new Set(keys);
        next.delete(outgoing.key);
        return next;
      });
      if (result.kind === 'sent') {
        setUnsent((list) => removeOutgoing(list, outgoing.key));
        onSentRef.current(result.written);
      } else {
        setUnsent((list) => failOutgoing(list, outgoing.key, result));
      }
      return result;
    },
    [ticketId, userId],
  );

  const send = useCallback(async () => {
    const body = text.trim();
    if (userId === null || body === '' || busy.current) return null;
    busy.current = true;
    try {
      // What was typed is now a message of its own, with its own key: the box is free for the next one
      cancel();
      setTextState('');
      void supportStore.change(userId, (memory) => withReply(memory, ticketId, '')).catch(() => undefined);
      const queued = await queueMessage({ userId, ticketId, store: supportStore }, body, makeKey, Date.now());
      setUnsent((list) => [...list, queued]);
      return await run(queued);
    } finally {
      busy.current = false;
    }
  }, [cancel, run, text, ticketId, userId]);

  const retry = useCallback(
    async (key: string) => {
      const found = unsent.find((item) => item.key === key);
      if (!found || busy.current || sending.has(key)) return null;
      busy.current = true;
      try {
        return await run(found);
      } finally {
        busy.current = false;
      }
    },
    [run, sending, unsent],
  );

  const remove = useCallback(
    (key: string) => {
      if (userId === null) return;
      setUnsent((list) => removeOutgoing(list, key));
      void supportStore
        .change(userId, (memory) => withUnsent(memory, ticketId, removeOutgoing(memory.unsent[ticketId] ?? [], key)))
        .catch(() => undefined);
    },
    [ticketId, userId],
  );

  return { ready, text, setText, unsent, sending, send, retry, remove };
}
