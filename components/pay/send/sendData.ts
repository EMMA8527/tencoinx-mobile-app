/**
 * Reads the answers of the send endpoints. `services/api.ts` types them as `any`, so every field is checked here and the
 * rest of the feature works with real types.
 */

/** Another member, before paying. Names are masked by the server (D-020) and shown exactly as sent. */
export interface Recipient {
  id: string;
  /** "Tunde O***". */
  displayName: string;
  username: string | null;
  /** The name on their ID, masked; null before they are verified. */
  verifiedName: string | null;
  avatar: string | null;
  countryName: string | null;
  currencyCode: string | null;
  isVerified: boolean;
}

/** Somebody to pick without typing: a recent contact, or a member paid before. */
export interface QuickPick {
  id: string;
  name: string;
  username: string;
  avatar: string | null;
}

export interface SentTransfer {
  reference: string;
  amount: string;
  /** In full, because the money has moved (D-020). */
  recipientName: string | null;
  recipientUsername: string | null;
}

/** The stored transaction behind a sent transfer (GET /pay/transactions/:reference). */
export interface SentReceipt {
  type: string;
  title: string;
  sub: string;
  status: string;
  statusLabel: string;
  amount: string;
  fee: string | null;
  total: string | null;
  formattedAmount: string;
  direction: string;
  currency: string;
  symbol: string;
  date: string;
  relativeTime: string;
  hasReceipt: boolean;
}

type Fields = Record<string, unknown>;

function isFields(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

/** The `data` of a `{ success, data }` body. */
function dataOf(body: unknown): unknown {
  return isFields(body) ? body.data : undefined;
}

function bareUsername(value: unknown): string | null {
  const username = text(value);
  return username === null ? null : text(username.replace(/^@/, ''));
}

/** Null when the answer is not a usable recipient: without an id nothing can be sent. */
export function parseRecipient(body: unknown): Recipient | null {
  const data = dataOf(body);
  if (!isFields(data)) return null;
  const id = text(data.id);
  if (id === null) return null;
  const username = bareUsername(data.username);
  return {
    id,
    displayName: text(data.displayName) ?? (username === null ? 'TENCOINX member' : `@${username}`),
    username,
    verifiedName: text(data.verifiedName),
    avatar: text(data.avatar),
    countryName: text(data.countryName),
    currencyCode: text(data.currencyCode),
    isVerified: data.isVerified === true,
  };
}

/** Members paid before (GET /pay/beneficiaries). Banks, mobile money and members with no username to look up are left out. */
export function parseMemberBeneficiaries(body: unknown): QuickPick[] {
  const data = dataOf(body);
  if (!Array.isArray(data)) return [];
  return data.flatMap((item: unknown): QuickPick[] => {
    if (!isFields(item) || item.type !== 'TCX_USER') return [];
    const id = text(item.tcxUserId);
    const username = bareUsername(item.tcxUsername);
    if (id === null || username === null) return [];
    return [{ id, username, name: text(item.nickname) ?? `@${username}`, avatar: null }];
  });
}

/** The overview's recent contacts. */
export function parseRecentContacts(contacts: unknown): QuickPick[] {
  if (!Array.isArray(contacts)) return [];
  return contacts.flatMap((item: unknown): QuickPick[] => {
    if (!isFields(item)) return [];
    const id = text(item.id);
    const username = bareUsername(item.username);
    if (id === null || username === null) return [];
    return [{ id, username, name: text(item.name) ?? `@${username}`, avatar: text(item.avatar) }];
  });
}

/** Null when a 2xx answer does not name a transfer: the outcome is then unknown, never assumed. */
export function parseSentTransfer(body: unknown): SentTransfer | null {
  const data = dataOf(body);
  if (!isFields(data)) return null;
  const reference = text(data.reference);
  const amount = text(data.amount);
  if (reference === null || amount === null) return null;
  const recipient = isFields(data.recipient) ? data.recipient : {};
  const name = [recipient.firstName, recipient.otherName, recipient.lastName]
    .map(text)
    .filter((part): part is string => part !== null)
    .join(' ');
  return { reference, amount, recipientName: text(name), recipientUsername: bareUsername(recipient.username) };
}

export function parseReceipt(body: unknown): SentReceipt | null {
  const data = dataOf(body);
  if (!isFields(data)) return null;
  const amount = text(data.amountLocal);
  const date = text(data.date);
  const status = text(data.status);
  if (amount === null || date === null || status === null) return null;
  return {
    type: text(data.type) ?? 'SEND',
    title: text(data.title) ?? '',
    sub: text(data.sub) ?? '',
    status,
    statusLabel: text(data.statusLabel) ?? status,
    amount,
    fee: text(data.fee),
    total: text(data.totalAmount),
    formattedAmount: text(data.formattedAmount) ?? '',
    direction: text(data.direction) ?? 'debit',
    currency: text(data.currency) ?? '',
    symbol: text(data.symbol) ?? '',
    date,
    relativeTime: text(data.time) ?? '',
    hasReceipt: data.hasReceipt === true,
  };
}
