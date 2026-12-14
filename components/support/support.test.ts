import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import type { PlainStorage } from './supportMemory';
import type { TicketMessage } from './supportModel';
import type { Outgoing } from './ticketRules';

// Run: node --experimental-strip-types --test components/support/support.test.ts

// The app imports without extensions; Node needs them
registerHooks({
  resolve: (specifier, context, next) =>
    next(/^\.\.?\//.test(specifier) && !specifier.endsWith('.ts') ? `${specifier}.ts` : specifier, context),
});
const model = await import('./supportModel.ts');
const rules = await import('./ticketRules.ts');
const memory = await import('./supportMemory.ts');
const actions = await import('./supportActions.ts');

const ID = '3f1c2b8e-5a6d-4c7e-9b01-2d3e4f5a6b7c';
const TX = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';

const row = (extra: Record<string, unknown> = {}) => ({
  id: ID,
  number: 'TKT-K3M7P2QX',
  subject: 'Deposit not credited',
  category: 'DEPOSIT',
  status: 'OPEN',
  lastMessageAt: '2026-12-14T10:00:00.000Z',
  unread: false,
  ...extra,
});
const message = (id: string, from: 'CUSTOMER' | 'STAFF', at: string, text = `text ${id}`) => ({ id, from, message: text, createdAt: at });
const msg = (id: string, from: 'CUSTOMER' | 'STAFF', at: number): TicketMessage => ({ id, from, text: id, createdAt: at });

const lost = () => new TypeError('Network request failed');
const refusal = (message: string, status: number) => Object.assign(new Error(message), { name: 'ApiError', status });

/** A phone's storage, in memory. */
function phone(): PlainStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: async (key) => data.get(key) ?? null,
    setItem: async (key, value) => void data.set(key, value),
    removeItem: async (key) => void data.delete(key),
  };
}
let counter = 0;
const makeKey = () => `key-${++counter}-abcdefgh`;

// --- Reading answers ---

test('a list keeps only the fields a customer may see, and counts what it could not read', () => {
  const page = model.parseTicketList({
    data: [
      row({ priority: 'URGENT', assignee: { name: 'Ada' }, notes: ['x'], referredAt: 'now' }),
      row({ id: 'a', status: 'ESCALATED' }),
      { nope: true },
      row({ id: 'b', category: 'SOMETHING_NEW', unread: true }),
    ],
    nextCursor: 'abc',
  });
  assert.equal(page.rows.length, 2);
  assert.equal(page.dropped, 2);
  assert.equal(page.nextCursor, 'abc');
  assert.deepEqual(Object.keys(page.rows[0]).sort(), ['category', 'id', 'lastMessageAt', 'number', 'status', 'subject', 'unread']);
  assert.equal(page.rows[1].category, 'OTHER');
  assert.equal(page.rows[1].unread, true);
  assert.throws(() => model.parseTicketList({ data: 'x' }), /couldn't read/);
});

test('a conversation page reads the request, its transaction and its messages in the server order', () => {
  const page = model.parseConversationPage({
    data: {
      ...row(),
      createdAt: '2026-12-13T10:00:00.000Z',
      transaction: { kind: 'FIAT', id: TX, reference: 'TCX-1' },
      messages: [message('m1', 'CUSTOMER', '2026-12-13T10:00:00.000Z'), message('m2', 'STAFF', '2026-12-14T10:00:00.000Z'), { id: 'bad' }],
    },
    nextCursor: '2',
  });
  assert.deepEqual(page.messages.map((item) => item.id), ['m1', 'm2']);
  assert.equal(page.dropped, 1);
  assert.equal(page.nextCursor, '2');
  assert.deepEqual(page.ticket.transaction, { kind: 'FIAT', id: TX, reference: 'TCX-1' });
  assert.equal(model.parseConversationPage({ data: { ...row(), createdAt: '2026-12-13T10:00:00.000Z', transaction: { kind: 'CARD' }, messages: [] } }).ticket.transaction, null);
  assert.throws(() => model.parseConversationPage({ data: {} }), /couldn't read/);
});

test('a written message is read with its request, and an unreadable one is an error, not a guess', () => {
  const written = model.parseWrittenMessage({ data: { ...message('m3', 'CUSTOMER', '2026-12-14T11:00:00.000Z'), ticket: row({ status: 'OPEN' }) } });
  assert.equal(written.message.id, 'm3');
  assert.equal(written.ticket?.status, 'OPEN');
  assert.equal(model.parseWrittenMessage({ data: { ...message('m3', 'CUSTOMER', '2026-12-14T11:00:00.000Z'), ticket: 'x' } }).ticket, null);
  assert.throws(() => model.parseWrittenMessage({ data: { id: 'm3' } }), model.UnreadableAnswerError);
});

test('the unread count must be a whole number', () => {
  assert.equal(model.parseUnreadCount({ data: { count: 3 } }), 3);
  for (const bad of [undefined, null, {}, { data: {} }, { data: { count: -1 } }, { data: { count: 1.5 } }, { data: { count: '2' } }]) {
    assert.equal(model.parseUnreadCount(bad), null, JSON.stringify(bad));
  }
});

test('a transaction reaches a new request only as one of the three kinds, with a real id', () => {
  assert.deepEqual(model.readAboutParams({ kind: 'TRADE', id: TX.toUpperCase(), reference: 'TCX-9' }), { kind: 'TRADE', id: TX, reference: 'TCX-9' });
  assert.deepEqual(model.readAboutParams({ kind: ['CRYPTO', 'FIAT'], id: [TX], reference: ['abc.1'] }), { kind: 'CRYPTO', id: TX, reference: 'abc.1' });
  for (const params of [
    {}, { kind: 'CARD', id: TX, reference: 'a' }, { kind: 'FIAT', id: 'not-a-uuid', reference: 'a' }, { kind: 'FIAT', id: TX },
    { kind: 'FIAT', id: TX, reference: '../../etc' }, { kind: 'FIAT', id: TX, reference: 'a b' }, { kind: 'fiat', id: TX, reference: 'a' },
  ]) {
    assert.equal(model.readAboutParams(params), null, JSON.stringify(params));
  }
  assert.deepEqual(model.aboutTransaction({ kind: 'money', id: TX, reference: 'r' }).kind, 'FIAT');
  assert.equal(model.aboutTransaction({ kind: 'trade', id: TX, reference: 'r' }).kind, 'TRADE');
});

// --- Status ---

test('every status has words, and only a resolved request says that writing reopens it', () => {
  assert.deepEqual(model.TICKET_STATUSES.map((status) => rules.composerMode(status)), ['write', 'write', 'reopens', 'closed']);
  assert.equal(rules.statusView('WAITING_CUSTOMER').label, 'Waiting for you');
  assert.equal(rules.statusView('CLOSED').tone, 'neutral');
});

// --- Messages ---

test('merging adds each message once, in time order, and changes nothing when nothing is new', () => {
  const known = [msg('a', 'CUSTOMER', 1), msg('c', 'CUSTOMER', 3)];
  assert.equal(rules.mergeMessages(known, [msg('a', 'CUSTOMER', 1)]), known);
  assert.equal(rules.mergeMessages(known, []), known);
  const merged = rules.mergeMessages(known, [msg('b', 'STAFF', 2), msg('b', 'STAFF', 2), msg('d', 'STAFF', 4)]);
  assert.deepEqual(merged.map((item) => item.id), ['a', 'b', 'c', 'd']);
});

test('only answers not seen before are announced', () => {
  const messages = [msg('a', 'STAFF', 1), msg('b', 'CUSTOMER', 2), msg('c', 'STAFF', 3)];
  assert.deepEqual(rules.newFromStaff(new Set(['a']), messages).map((item) => item.id), ['c']);
  assert.deepEqual(rules.newFromStaff(new Set(['a', 'c']), messages), []);
});

// --- The pace of looking ---

test('a conversation is looked at every 15 seconds, slower when quiet, and never when closed', () => {
  assert.equal(rules.nextCheckMs({ status: 'OPEN', quietChecks: 0, failures: 0 }), 15_000);
  assert.equal(rules.nextCheckMs({ status: 'WAITING_CUSTOMER', quietChecks: 8, failures: 0 }), 30_000);
  assert.equal(rules.nextCheckMs({ status: 'RESOLVED', quietChecks: 40, failures: 0 }), 60_000);
  assert.equal(rules.nextCheckMs({ status: 'CLOSED', quietChecks: 0, failures: 0 }), false);
});

test('failures slow the looking down, up to two minutes', () => {
  assert.equal(rules.nextCheckMs({ status: 'OPEN', quietChecks: 0, failures: 1 }), 30_000);
  assert.equal(rules.nextCheckMs({ status: 'OPEN', quietChecks: 0, failures: 2 }), 60_000);
  assert.equal(rules.nextCheckMs({ status: 'OPEN', quietChecks: 40, failures: 9 }), 120_000);
});

// --- Reading clears unread ---

test('reading a request clears its unread mark, and only its own', () => {
  const page = model.parseTicketList({ data: [row({ id: ID, unread: true }), row({ id: TX, unread: true })] });
  const after = rules.listAfterReading(page, ID);
  assert.deepEqual(after.rows.map((item) => item.unread), [false, true]);
  assert.equal(rules.listAfterReading(after, ID), after);
  assert.equal(rules.listAfterReading(page, 'unknown'), page);
});

test('the unread count goes down by one, never below zero, and stays unknown when unknown', () => {
  assert.equal(rules.countAfterReading(3), 2);
  assert.equal(rules.countAfterReading(0), 0);
  assert.equal(rules.countAfterReading(null), null);
});

// --- A new request ---

test('the form says what is missing before anything is sent', () => {
  const errors = rules.validateRequest({ category: null, subject: ' ', message: '' });
  assert.deepEqual(Object.keys(errors).sort(), ['category', 'message', 'subject']);
  assert.match(rules.validateRequest({ category: 'FEES', subject: 'ab', message: 'x' }).subject ?? '', /at least 3/);
  assert.match(rules.validateRequest({ category: 'FEES', subject: 'a'.repeat(121), message: 'x' }).subject ?? '', /120/);
  assert.match(rules.validateRequest({ category: 'FEES', subject: 'abc', message: 'x'.repeat(4001) }).message ?? '', /4,000/);
  assert.deepEqual(rules.validateRequest({ category: 'FEES', subject: 'abc', message: 'x'.repeat(4000) }), {});
});

test('a new request is sent trimmed, with the transaction it is about', () => {
  const draft = { ...rules.EMPTY_REQUEST, category: 'DEPOSIT' as const, subject: '  Missing deposit ', message: ' Hello \n', transaction: { kind: 'FIAT' as const, id: TX, reference: 'TCX-1' } };
  assert.deepEqual(rules.requestDetails(draft), { category: 'DEPOSIT', subject: 'Missing deposit', message: 'Hello', transaction: draft.transaction });
  assert.equal(rules.requestDetails({ ...draft, subject: '' }), null);
});

test('words typed for one payment are not carried to another', () => {
  const about = { kind: 'FIAT' as const, id: TX, reference: 'TCX-1' };
  const other = { kind: 'CRYPTO' as const, id: ID, reference: 'TCX-2' };
  const stored = { ...rules.EMPTY_REQUEST, subject: 'Hello', transaction: about };
  assert.equal(rules.startRequest(stored, about), stored);
  assert.equal(rules.startRequest(stored, null), stored);
  assert.deepEqual(rules.startRequest(stored, other), { ...rules.EMPTY_REQUEST, transaction: other });
  assert.deepEqual(rules.startRequest(null, about), { ...rules.EMPTY_REQUEST, transaction: about });
});

test('a request tried again after a lost answer carries the same key; other details get a new one', async () => {
  const userId = 'u1';
  const store = memory.createSupportStore(phone());
  const form = { ...rules.EMPTY_REQUEST, category: 'DEPOSIT' as const, subject: 'Missing deposit', message: 'It has been two hours.' };
  const keys: string[] = [];
  const send = async (key: string) => {
    keys.push(key);
    if (keys.length === 1) throw lost();
    return 'ticket';
  };

  const first = await actions.submitRequest({ userId, draft: form, store, makeKey, send });
  assert.equal(first.kind, 'unknown');
  const kept = first.kind === 'unknown' ? first.draft : form;
  assert.equal(kept.sent?.key, keys[0]);

  const second = await actions.submitRequest({ userId, draft: kept, store, makeKey, send });
  assert.equal(second.kind, 'sent');
  assert.equal(keys[1], keys[0], 'the retry must carry the key of the first try');

  const edited = await actions.submitRequest({ userId, draft: { ...kept, message: 'It has been three hours.' }, store, makeKey, send: async (key) => (keys.push(key), 'ticket') });
  assert.equal(edited.kind, 'sent');
  assert.notEqual(keys[2], keys[0], 'other details are another request');
});

test('the key also survives the app closing: it is in the stored draft', async () => {
  const storage = phone();
  const store = memory.createSupportStore(storage);
  const form = { ...rules.EMPTY_REQUEST, category: 'FEES' as const, subject: 'Fee question', message: 'Why?' };
  const result = await actions.submitRequest({ userId: 'u1', draft: form, store, makeKey, send: async () => { throw lost(); } });
  assert.equal(result.kind, 'unknown');
  const reopened = await memory.createSupportStore(storage).load('u1');
  assert.equal(reopened.request?.sent?.key, result.kind === 'unknown' ? result.draft.sent?.key : 'no');
});

test('a sent request leaves no draft behind, and a refused one keeps the words and the server\'s reason', async () => {
  const storage = phone();
  const store = memory.createSupportStore(storage);
  const form = { ...rules.EMPTY_REQUEST, category: 'FEES' as const, subject: 'Fee question', message: 'Why?' };
  const refused = await actions.submitRequest({ userId: 'u1', draft: form, store, makeKey, send: async () => { throw refusal('You have 5 open requests. Write in one of them, or close one first.', 409); } });
  assert.deepEqual(refused.kind === 'refused' ? [refused.status, refused.message] : null, [409, 'You have 5 open requests. Write in one of them, or close one first.']);
  assert.equal((await store.load('u1')).request?.message, 'Why?');
  await actions.submitRequest({ userId: 'u1', draft: form, store, makeKey, send: async () => 'ok' });
  assert.equal(storage.data.size, 0);
  assert.equal((await actions.submitRequest({ userId: 'u1', draft: rules.EMPTY_REQUEST, store, makeKey, send: async () => 'ok' })).kind, 'invalid');
});

// --- A message on its way ---

test('how a failed send reads: no answer may have gone through, a refusal speaks in the server\'s words', () => {
  for (const error of [lost(), refusal('Something went wrong.', 500), refusal('x', 504), new model.UnreadableAnswerError('message'), 'odd']) {
    assert.deepEqual(rules.sendOutcome(error), { kind: 'unknown' });
  }
  assert.deepEqual(rules.sendOutcome(refusal('You have opened many requests today. Write in one of them, or try again tomorrow.', 429)), {
    kind: 'refused',
    message: 'You have opened many requests today. Write in one of them, or try again tomorrow.',
    status: 429,
  });
  assert.equal(rules.sendOutcome(refusal('This request is closed. Open a new one and we will help you there.', 409)).kind, 'refused');
});

test('a message tried again after a lost answer carries the same key and the same text, however often', async () => {
  const storage = phone();
  const store = memory.createSupportStore(storage);
  const scope = { userId: 'u1', ticketId: ID, store };
  const seen: string[] = [];
  const written = { message: { id: 'm9', from: 'CUSTOMER' as const, text: 'Still waiting', createdAt: 5 }, ticket: null };
  const send = async (key: string, text: string) => {
    seen.push(`${key}|${text}`);
    if (seen.length < 3) throw lost();
    return written;
  };

  const queued = await actions.queueMessage(scope, 'Still waiting', makeKey, 1);
  assert.equal((await actions.sendOutgoing(scope, queued, send)).kind, 'unknown');
  const stored = (await store.load('u1')).unsent[ID];
  assert.equal(stored.length, 1);
  assert.equal(stored[0].text, 'Still waiting', 'the text is kept');
  assert.equal(stored[0].maybeSent, true);

  assert.equal((await actions.sendOutgoing(scope, stored[0], send)).kind, 'unknown');
  const result = await actions.sendOutgoing(scope, stored[0], send);
  assert.equal(result.kind, 'sent');
  assert.equal(new Set(seen).size, 1, `every try must be the same key and text: ${seen.join(', ')}`);
  assert.deepEqual((await store.load('u1')).unsent, {}, 'a message the server took leaves the list');
  assert.equal(storage.data.size, 0);
});

test('a refused message stays visible with the reason, and a second message gets its own key', async () => {
  const store = memory.createSupportStore(phone());
  const scope = { userId: 'u1', ticketId: ID, store };
  const first = await actions.queueMessage(scope, 'One', makeKey, 1);
  const second = await actions.queueMessage(scope, 'One', makeKey, 2);
  assert.notEqual(first.key, second.key, 'the same words sent twice on purpose are two messages');
  const outcome = await actions.sendOutgoing(scope, first, async () => { throw refusal('You have opened many requests today. Write in one of them, or try again tomorrow.', 429); });
  assert.equal(outcome.kind, 'refused');
  const [kept] = (await store.load('u1')).unsent[ID];
  assert.equal(kept.problem, 'You have opened many requests today. Write in one of them, or try again tomorrow.');
  assert.equal(kept.maybeSent, false);
  assert.equal(rules.removeOutgoing((await store.load('u1')).unsent[ID], first.key).length, 1);
});

test('a phone that cannot keep the message still sends it', async () => {
  const broken: PlainStorage = { getItem: async () => { throw new Error('keychain'); }, setItem: async () => { throw new Error('full'); }, removeItem: async () => { throw new Error('full'); } };
  const scope = { userId: 'u1', ticketId: ID, store: memory.createSupportStore(broken) };
  const queued = await actions.queueMessage(scope, 'Hello', makeKey, 1);
  assert.equal(queued.text, 'Hello');
  const result = await actions.sendOutgoing(scope, queued, async () => ({ message: { id: 'm', from: 'CUSTOMER', text: 'Hello', createdAt: 1 }, ticket: null }));
  assert.equal(result.kind, 'sent');
});

// --- What the phone keeps ---

test('one customer never finds the drafts of another', async () => {
  const store = memory.createSupportStore(phone());
  await store.change('alice', (m) => memory.withReply(m, ID, 'My private words'));
  await store.change('alice', (m) => memory.withRequest(m, { ...rules.EMPTY_REQUEST, subject: 'Alice only' }));
  assert.equal((await store.load('alice')).replies[ID], 'My private words');
  const bob = await store.load('bob');
  assert.deepEqual(bob, memory.EMPTY_MEMORY);
  assert.notEqual(memory.memorySlot('alice'), memory.memorySlot('bob'));
});

test('a draft is kept per conversation, removed when emptied, and the oldest go past the limit', async () => {
  const store = memory.createSupportStore(phone());
  await store.change('u1', (m) => memory.withReply(m, 'a', 'one'));
  await store.change('u1', (m) => memory.withReply(m, 'b', 'two'));
  assert.deepEqual((await store.load('u1')).replies, { a: 'one', b: 'two' });
  await store.change('u1', (m) => memory.withReply(m, 'a', ''));
  assert.deepEqual((await store.load('u1')).replies, { b: 'two' });
  let current = memory.EMPTY_MEMORY;
  for (let index = 0; index < memory.MAX_REPLY_DRAFTS + 5; index++) current = memory.withReply(current, `t${index}`, 'x');
  assert.equal(Object.keys(current.replies).length, memory.MAX_REPLY_DRAFTS);
  assert.ok(!('t0' in current.replies) && `t${memory.MAX_REPLY_DRAFTS + 4}` in current.replies);
});

test('changes to one customer run one after another on what is stored, so no screen loses another\'s draft', async () => {
  const store = memory.createSupportStore(phone());
  await Promise.all([
    store.change('u1', (m) => memory.withReply(m, 'a', 'one')),
    store.change('u1', (m) => memory.withRequest(m, { ...rules.EMPTY_REQUEST, subject: 'Hello there' })),
    store.change('u1', (m) => memory.withReply(m, 'b', 'two')),
  ]);
  const stored = await store.load('u1');
  assert.deepEqual(stored.replies, { a: 'one', b: 'two' });
  assert.equal(stored.request?.subject, 'Hello there');
});

test('what cannot be read is left out, and never loses what can', () => {
  for (const junk of [null, '', 'not json', '[]', '7', '{"replies":5,"unsent":"x","request":3}']) {
    assert.deepEqual(memory.parseMemory(junk), memory.EMPTY_MEMORY, String(junk));
  }
  const parsed = memory.parseMemory(JSON.stringify({
    replies: { a: 'kept', b: 7, c: '' },
    unsent: { a: [{ key: 'k', text: 't', at: 1, problem: null, maybeSent: true }, { key: 5 }], b: 'x' },
    request: { category: 'NOPE', subject: 'S', message: 'M', transaction: { kind: 'CARD' }, sent: { key: 1 } },
  }));
  assert.deepEqual(parsed.replies, { a: 'kept' });
  assert.deepEqual((parsed.unsent.a as Outgoing[]).map((item) => item.key), ['k']);
  assert.deepEqual(parsed.request, { category: null, subject: 'S', message: 'M', transaction: null, sent: null });
});
