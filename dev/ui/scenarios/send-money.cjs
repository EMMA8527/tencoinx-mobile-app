const { me, overview } = require('../fixtures.cjs');
const { fullPhone, never, restart, sameRequest } = require('../attempts.cjs');

const recipient = {
  id: '01a25550-7f69-731c-8d11-705c22f5f9b5', uid: 'TCX-8F3K2Q', username: 'tundeo', firstName: 'Tunde', lastName: 'O***', otherName: null,
  displayName: 'Tunde O***', verifiedName: 'Tunde A*** O***', avatar: null, countryCode: 'NG', countryName: 'Nigeria', flag: null,
  currencyCode: 'NGN', currencySymbol: 'NGN', isVerified: true, accountType: 'Personal',
};
const found = { success: true, data: recipient };
const contacts = [
  { id: recipient.id, name: 'Tunde', username: '@tundeo', avatar: null },
  { id: 'c2', name: 'Amara', username: '@amara_n', avatar: null },
];
const member = (id, username, nickname) => ({ id: `b-${id}`, type: 'TCX_USER', tcxUserId: id, tcxUsername: username, nickname, verifiedName: null, createdAt: '2026-12-01T09:00:00.000Z' });
const beneficiaries = { success: true, data: [member(recipient.id, 'tundeo', 'Tunde Okafor'), member('c3', 'kemi_ade', 'Kemi Adeyemi'), member('c4', 'ibrahim88', 'Ibrahim Musa')] };
const sent = {
  success: true, message: 'Transfer completed successfully',
  data: { reference: 'SND-20261214-7K2M9QXA', amount: '5000.00', recipient: { id: recipient.id, username: 'tundeo', firstName: 'Tunde', lastName: 'Okafor', otherName: null } },
};
const receipt = {
  success: true,
  data: {
    id: 't1', type: 'SEND', reference: sent.data.reference, icon: 'send', title: 'Sent to @tundeo', sub: 'Fiat Transfer', status: 'COMPLETED', statusLabel: 'Completed',
    amountLocal: '5000.00', totalAmount: '5000.00', formattedAmount: '-₦5,000.00', fee: '0.00', direction: 'debit', currency: 'NGN', symbol: '₦',
    date: '2026-12-14T09:30:00.000Z', time: 'Just now', hasReceipt: true,
  },
};
const refuse = (status, message) => ({ $status: status, body: { statusCode: status, message } });
const FIND = 'POST /pay/send/find-recipient';
const SEND = 'POST /pay/send';
const settings = (over) => ({ data: { fiatSendEnabled: true, fiatSendMin: 100, fiatSendMax: 1000000, maintenanceMode: false, ...over } });

const type = async (page, text) => { await page.getByTestId('recipient-search-input').fill(text); await page.waitForTimeout(1300); };
const toAmount = async (page) => { await type(page, '@tundeo'); await page.getByTestId('send-found-recipient').click(); await page.waitForTimeout(500); };
const withAmount = async (page, amount = '5000') => { await toAmount(page); await page.getByTestId('send-amount-input').pressSequentially(amount); };
const toReview = async (page) => { await withAmount(page); await page.getByTestId('send-note-input').fill('Lunch on Friday'); await page.getByTestId('send-button').click(); await page.waitForTimeout(700); };
const toPin = async (page) => { await toReview(page); await page.getByTestId('send-review-confirm').click(); await page.waitForTimeout(900); };
const enterPin = async (page) => { for (const digit of '1234') { await page.getByRole('button', { name: digit, exact: true }).click(); } await page.waitForTimeout(1600); };
const pay = async (page) => { await toPin(page); await enterPin(page); };

/** Plays a lost answer, a wrong PIN, then the replay: fails unless every try carries the same key and payload. */
const tries = [];
const lostThenReplayed = ({ body, count }) => {
  const { pin: _pin, ...payload } = body;
  tries.push(JSON.stringify(payload));
  if (new Set(tries).size !== 1 || !payload.idempotencyKey) throw new Error(`retry changed the request: ${tries.join(' | ')}`);
  console.log(`try ${count}: key ${payload.idempotencyKey}, amount ${payload.amount}`);
  if (count === 1) return refuse(504, undefined);
  return count === 2 ? refuse(401, 'Incorrect transaction PIN') : sent;
};
const retry = async (page) => { await pay(page); await page.getByTestId('send-checking-primary').click(); await page.waitForTimeout(900); await enterPin(page); await enterPin(page); };
const another = async (page) => { await page.getByTestId('send-checking-another').click(); await page.waitForTimeout(900); };
const unresolved = { tcx_open_transfers_u1: [{ key: '0193b6a2-6f1e-7c3a-9d4e-2b8f5a1c7e90', sentAt: Date.parse('2026-12-12T13:03:00Z'), receiverId: 'c3', recipientName: 'Kemi A***', recipientUsername: 'kemi_ade', amount: '7500.00', currencySymbol: '₦', note: '' }] };

module.exports = {
  api: {
    'GET /user/me': me,
    'GET /user/overview': { data: { ...overview, quickSend: contacts } },
    'GET /platform/settings': settings(),
    'GET /platform/fiat-currencies': { data: [{ id: 'ng', country: 'Nigeria', countryCode: 'NG', flag: '', currencyName: 'Naira', currencyCode: 'NGN', phonePrefix: '+234', symbol: '₦', isActive: true }] },
    'GET /pay/beneficiaries': beneficiaries,
    'GET /pay/transactions/*': receipt,
    [FIND]: found,
    [SEND]: sent,
  },
  shots: [
    { name: 'find-dark', route: '/pay/send-fiat' },
    { name: 'find-light', route: '/pay/send-fiat', dark: false },
    { name: 'find-loading', route: '/pay/send-fiat', api: { 'GET /pay/beneficiaries': 'loading' } },
    { name: 'find-empty', route: '/pay/send-fiat', api: { 'GET /pay/beneficiaries': { data: [] }, 'GET /user/overview': { data: overview } } },
    { name: 'find-found-375', route: '/pay/send-fiat', width: 375, act: (page) => type(page, '@tundeo') },
    { name: 'find-currency', route: '/pay/send-fiat', api: { [FIND]: { data: { ...recipient, currencyCode: 'GHS', countryName: 'Ghana' } } }, act: (page) => type(page, '@tundeo') },
    { name: 'find-missing', route: '/pay/send-fiat', api: { [FIND]: refuse(404, 'Recipient not found') }, act: (page) => type(page, '0803 123 4567') },
    { name: 'find-throttled', route: '/pay/send-fiat', api: { [FIND]: refuse(429, 'Too many requests. Please wait a moment and try again.') }, act: (page) => type(page, '@someone') },
    { name: 'find-offline', route: '/pay/send-fiat', api: { [FIND]: 'offline' }, act: (page) => type(page, '@tundeo') },
    { name: 'amount-dark', route: '/pay/send-fiat', act: withAmount },
    { name: 'amount-light', route: '/pay/send-fiat', dark: false, act: withAmount },
    { name: 'amount-too-much-375', route: '/pay/send-fiat', width: 375, act: (page) => withAmount(page, '90000') },
    { name: 'review-dark', route: '/pay/send-fiat', act: toReview },
    { name: 'pin-hold', route: '/pay/send-fiat', api: { [SEND]: refuse(403, 'Withdrawals are locked after a PIN reset. Please try again in 12 hours.') }, act: pay },
    { name: 'pin-wrong', route: '/pay/send-fiat', api: { [SEND]: refuse(401, 'Incorrect transaction PIN') }, act: pay },
    { name: 'sent-dark', route: '/pay/send-fiat', act: pay },
    { name: 'sent-light', route: '/pay/send-fiat', dark: false, act: pay },
    { name: 'checking-dark', route: '/pay/send-fiat', api: { [SEND]: refuse(504, undefined) }, act: pay },
    { name: 'retry-replayed', route: '/pay/send-fiat', api: { [SEND]: lostThenReplayed }, act: retry },
    { name: 'restored-light', route: '/pay/send-fiat', dark: false, storage: unresolved },
    { name: 'restored-another-dark', route: '/pay/send-fiat', storage: unresolved, act: another },
    { name: 'restored-another-light', route: '/pay/send-fiat', dark: false, storage: unresolved, act: another },
    { name: 'restarted-retry-dark', route: '/pay/send-fiat', api: { [SEND]: sameRequest(sent) }, act: async (page) => { await pay(page); await restart(page); await page.getByTestId('send-checking-primary').click(); await page.waitForTimeout(900); await enterPin(page); } },
    { name: 'restarted-typed-again-dark', route: '/pay/send-fiat', api: { [SEND]: sameRequest(sent) }, act: async (page) => { await pay(page); await restart(page); await another(page); await pay(page); } },
    { name: 'not-saved-light', route: '/pay/send-fiat', dark: false, api: { [SEND]: never }, act: async (page) => { await toPin(page); await fullPhone(page); await enterPin(page); } },
    { name: 'paused-dark', route: '/pay/send-fiat', api: { 'GET /platform/settings': settings({ fiatSendEnabled: false }) } },
    { name: 'unverified-light', route: '/pay/send-fiat', dark: false, api: { 'GET /user/me': { ...me, profile: { ...me.profile, identityVerified: false, kycStatus: 'pending' } } } },
  ],
};
