/**
 * One transfer the person approved, with the idempotency key every try at it uses. The server returns the first result
 * for a repeated key and moves no money again, so a retry is only safe while the key and the payload stay together.
 * The PIN is never part of it.
 */
export interface SendAttempt {
  idempotencyKey: string;
  /** Whose money it is: another account on the same phone must not see or resend it. */
  userId: string;
  receiverId: string;
  /** As shown before paying, masked by the server. */
  recipientName: string;
  recipientUsername: string | null;
  amount: string;
  currencySymbol: string;
  note: string;
}

export type SendDetails = Omit<SendAttempt, 'idempotencyKey'>;

/** Keeps the key while what moves is the same (a second try after a wrong PIN); a changed transfer gets a new one. */
export function attemptFor(previous: SendAttempt | null, details: SendDetails, newKey: () => string): SendAttempt {
  const same =
    previous !== null &&
    previous.userId === details.userId &&
    previous.receiverId === details.receiverId &&
    previous.amount === details.amount &&
    previous.note === details.note;
  return { ...details, idempotencyKey: same ? previous.idempotencyKey : newKey() };
}

const KEY = /^[A-Za-z0-9_-]{8,128}$/;

/** Reads a stored attempt back. Null for anything damaged, or kept for another account. */
export function readStoredAttempt(stored: string | null, userId: string): SendAttempt | null {
  if (stored === null) return null;
  let value: unknown;
  try {
    value = JSON.parse(stored);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const field = (name: string): string | null => {
    const found: unknown = Reflect.get(Object(value), name);
    return typeof found === 'string' ? found : null;
  };
  const idempotencyKey = field('idempotencyKey');
  const receiverId = field('receiverId');
  const amount = field('amount');
  const recipientName = field('recipientName');
  if (idempotencyKey === null || !KEY.test(idempotencyKey) || !receiverId || !amount || recipientName === null) return null;
  if (userId === '' || field('userId') !== userId) return null;
  return {
    idempotencyKey,
    userId,
    receiverId,
    recipientName,
    recipientUsername: field('recipientUsername'),
    amount,
    currencySymbol: field('currencySymbol') ?? '',
    note: field('note') ?? '',
  };
}

/** No answer in time, or one that does not say what happened. `requestOutcome` reads the name: unknown, never a refusal. */
export class SendUnansweredError extends Error {
  constructor() {
    super('No clear answer from the server');
    this.name = 'TimeoutError';
  }
}

/** Settles as `request` does, or rejects with SendUnansweredError after `ms`. The request itself goes on. */
export function withTimeout<T>(request: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new SendUnansweredError()), ms);
    request.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
