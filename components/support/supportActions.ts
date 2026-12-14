/**
 * The two things a customer sends: a new request and a message. Each is stored on the phone before it leaves, with the
 * key every try at it carries, so an answer that is lost can be tried again without ever writing the same words twice.
 * Pure: the store, the key maker, the clock and the request itself are passed in.
 */
import type { SupportStore } from './supportMemory';
import { withRequest, withUnsent } from './supportMemory';
import type { WrittenMessage } from './supportModel';
import {
  addOutgoing,
  failOutgoing,
  keyForRequest,
  removeOutgoing,
  requestDetails,
  retryOutgoing,
  sendOutcome,
  validateRequest,
  type Outgoing,
  type RequestDetails,
  type RequestDraft,
  type RequestErrors,
  type SendOutcome,
} from './ticketRules';

/** What a store that could not keep a draft costs: the draft is lost if the app closes. Never worth stopping a send for. */
const ignoreStorageFailure = (): undefined => undefined;

export type RequestResult<R> =
  | { kind: 'sent'; answer: R }
  | { kind: 'invalid'; errors: RequestErrors }
  | (SendOutcome & { draft: RequestDraft });

export interface SubmitRequest<R> {
  userId: string;
  draft: RequestDraft;
  store: SupportStore;
  makeKey: () => string;
  send: (key: string, details: RequestDetails) => Promise<R>;
}

/**
 * Sends the form. The key is made on the first try and kept in the draft with the details it carried, so every try at the
 * same details sends the same key, and other details get a new one. After a try that did not succeed the returned `draft`
 * holds that key: put it back on the form.
 */
export async function submitRequest<R>({ userId, draft, store, makeKey, send }: SubmitRequest<R>): Promise<RequestResult<R>> {
  const details = requestDetails(draft);
  if (details === null) return { kind: 'invalid', errors: validateRequest(draft) };

  const key = keyForRequest(draft, details, makeKey);
  const withKey: RequestDraft = { ...draft, sent: { key, details } };
  await store.change(userId, (memory) => withRequest(memory, withKey)).catch(ignoreStorageFailure);
  try {
    const answer = await send(key, details);
    await store.change(userId, (memory) => withRequest(memory, null)).catch(ignoreStorageFailure);
    return { kind: 'sent', answer };
  } catch (error) {
    return { ...sendOutcome(error), draft: withKey };
  }
}

/** Puts a new message in the customer's unsent list, with its own key. It is stored before anything leaves. */
export async function queueMessage(
  { userId, ticketId, store }: { userId: string; ticketId: string; store: SupportStore },
  text: string,
  makeKey: () => string,
  now: number,
): Promise<Outgoing> {
  let queued: Outgoing | null = null;
  await store
    .change(userId, (memory) => {
      const list = addOutgoing(memory.unsent[ticketId] ?? [], text, makeKey, now);
      queued = list[list.length - 1];
      return withUnsent(memory, ticketId, list);
    })
    .catch(ignoreStorageFailure);
  // A phone that could not keep it still sends it, with a key that lives as long as this screen
  return queued ?? addOutgoing([], text, makeKey, now)[0];
}

export type MessageResult = { kind: 'sent'; written: WrittenMessage } | SendOutcome;

/**
 * Sends one message, or sends it again: the same `outgoing` always goes under the same key. A message the server took
 * leaves the unsent list; one it refused or never answered stays there, marked, with its text, until it is sent or removed.
 */
export async function sendOutgoing(
  { userId, ticketId, store }: { userId: string; ticketId: string; store: SupportStore },
  outgoing: Outgoing,
  send: (key: string, text: string) => Promise<WrittenMessage>,
): Promise<MessageResult> {
  const change = (next: (list: readonly Outgoing[]) => readonly Outgoing[]) =>
    store.change(userId, (memory) => withUnsent(memory, ticketId, next(memory.unsent[ticketId] ?? []))).catch(ignoreStorageFailure);

  await change((list) => (list.some((item) => item.key === outgoing.key) ? retryOutgoing(list, outgoing.key) : list));
  try {
    const written = await send(outgoing.key, outgoing.text);
    await change((list) => removeOutgoing(list, outgoing.key));
    return { kind: 'sent', written };
  } catch (error) {
    const outcome = sendOutcome(error);
    await change((list) => failOutgoing(list, outgoing.key, outcome));
    return outcome;
  }
}

