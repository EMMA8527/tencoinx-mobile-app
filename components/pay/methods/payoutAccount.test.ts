import assert from 'node:assert/strict';
import test from 'node:test';
import {
  newlyAdded,
  parseBanks,
  parseNetworks,
  parsePayoutAccounts,
  parseResolvedName,
  payoutRulesFor,
} from './payoutAccount.ts';

// Run: node --experimental-strip-types --test components/pay/methods/payoutAccount.test.ts

const row = {
  id: 'a1',
  bankName: 'Access Bank',
  accountName: 'EMMA PAUL',
  accountNumber: '0123454821',
  paymentMethod: 'BANK_TRANSFER',
  isDefault: true,
};

test('accounts keep only the last four digits', () => {
  const [account] = parsePayoutAccounts({ success: true, data: [row] });
  assert.equal(account?.maskedNumber, '•• 4821');
  assert.ok(!JSON.stringify(account).includes('012345'));
  assert.equal(account?.kind, 'bank');
  assert.equal(account?.isDefault, true);
});

test('rows the app cannot use are left out', () => {
  const rows = [{ ...row, paymentMethod: 'CARD' }, { ...row, id: '' }, null, { ...row, id: 'm1', paymentMethod: 'MOBILE_MONEY' }];
  assert.deepEqual(
    parsePayoutAccounts({ data: rows }).map(({ id, kind }) => [id, kind]),
    [['m1', 'mobile_money']],
  );
});

test('a broken answer is an error, never an empty list', () => {
  for (const answer of [null, undefined, [], {}, { data: null }, { data: {} }]) {
    assert.throws(() => parsePayoutAccounts(answer));
    assert.throws(() => parseBanks(answer));
    assert.throws(() => parseNetworks(answer));
  }
  assert.throws(() => parseResolvedName({ data: {} }));
});

test('banks are sorted and networks keep the value the server wants', () => {
  const banks = parseBanks({ data: [{ code: '058', name: 'GTBank' }, { code: '044', name: 'Access Bank' }, { code: '', name: 'x' }] });
  assert.deepEqual(banks.map(({ code }) => code), ['044', '058']);
  assert.deepEqual(parseNetworks({ data: [{ network: 'MTN' }] }), [{ network: 'MTN', name: 'MTN' }]);
  assert.equal(parseResolvedName({ data: { accountName: ' EMMA PAUL ' } }), 'EMMA PAUL');
});

test('the account just added is found', () => {
  const accounts = parsePayoutAccounts({ data: [row, { ...row, id: 'a2' }] });
  assert.equal(newlyAdded(new Set(['a1']), accounts)?.id, 'a2');
  assert.equal(newlyAdded(new Set(['a1', 'a2']), accounts), null);
});

test('rules come from the country and currency together', () => {
  const ghana = {
    id: '1', country: 'Ghana', countryCode: 'GH', flag: '', currencyName: 'Cedi', currencyCode: 'GHS', phonePrefix: '+233', lang: 'en',
    symbol: 'GH₵', isActive: true, depositEnabled: true, withdrawEnabled: true, note: '', paymentMethods: ['mobile_money'],
    minDeposit: 1, maxDeposit: 2, minWithdraw: 10, maxWithdraw: 20000, modifiedBy: '', createdAt: '', updatedAt: '',
  };
  assert.deepEqual(payoutRulesFor([ghana], 'GH', 'GHS'), {
    bank: false, mobileMoney: true, phonePrefix: '+233', minWithdraw: '10', maxWithdraw: '20000',
  });
  assert.equal(payoutRulesFor([ghana], 'GH', 'USD'), null);
  assert.equal(payoutRulesFor([], undefined, undefined), null);
});
