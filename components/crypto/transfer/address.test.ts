import assert from 'node:assert/strict';
import test from 'node:test';
import { addressGroups, checkAddress, detectFamily, familyOf, parseScannedAddress, shortAddress } from './address.ts';

// Run: node --experimental-strip-types --test components/crypto/transfer/address.test.ts

const EVM = '0x71C7656EC7ab88b098defB751B7401B5f6d8976F';
const TOKEN = '0xdAC17F958D2ee523a2206206994597C13D831ec7';
const TRON = 'TJRabPrwbZy45sbavfcjinPJC18kjpRTv8';
const BTC = 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq';
const BTC_OLD = '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa';
const SOL = '7EcDhSYGxXyscszYEp35KHN8vvw3svAuLKTzXwCFLtV1';

const tron = { slug: 'tron', name: 'Tron', protocol: 'TRON' };
const bsc = { slug: 'bsc', name: 'BNB Smart Chain', protocol: 'EVM' };
const bitcoin = { slug: 'bitcoin', name: 'Bitcoin', protocol: 'UTXO' };
const solana = { slug: 'solana', name: 'Solana', protocol: 'SOLANA' };
const ton = { slug: 'ton', name: 'TON' };

test('the network format comes from the protocol, then from an exact slug', () => {
  assert.equal(familyOf(bsc), 'evm');
  assert.equal(familyOf(tron), 'tron');
  assert.equal(familyOf({ slug: 'tron', name: 'Tron' }), 'tron');
  assert.equal(familyOf(bitcoin), 'bitcoin');
  assert.equal(familyOf(solana), 'solana');
  // Unknown formats get no check at all rather than a wrong one
  for (const slug of ['bitcoin-cash', 'litecoin', 'tronix', 'ton', 'bsc']) assert.equal(familyOf({ slug, name: slug }), null);
});

test('the four formats are told apart', () => {
  assert.equal(detectFamily(EVM), 'evm');
  assert.equal(detectFamily(TRON), 'tron');
  assert.equal(detectFamily(BTC), 'bitcoin');
  assert.equal(detectFamily(BTC_OLD), 'bitcoin');
  assert.equal(detectFamily(SOL), 'solana');
  assert.equal(detectFamily('hello'), null);
});

test('an address from another network is an error on every known network', () => {
  const own = [[tron, TRON], [bsc, EVM], [bitcoin, BTC], [solana, SOL]] as const;
  for (const [network] of own) {
    for (const [other, address] of own) {
      assert.equal(checkAddress(address, network).kind, network === other ? 'ok' : 'error', `${address} on ${network.name}`);
    }
  }
});

test('fixed formats refuse a short copy; loose ones only warn; unknown networks say nothing', () => {
  assert.equal(checkAddress(EVM.slice(0, -1), bsc).kind, 'error');
  assert.equal(checkAddress(EVM.slice(2), bsc).kind, 'error');
  assert.equal(checkAddress(TRON.slice(0, -2), tron).kind, 'error');
  assert.equal(checkAddress(SOL.slice(0, 40), solana).kind, 'warning');
  assert.equal(checkAddress('tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx', bitcoin).kind, 'warning');
  assert.equal(checkAddress('UQAbc', ton).kind, 'ok');
  assert.equal(checkAddress('', tron).kind, 'empty');
  assert.equal(checkAddress('T abc', ton).kind, 'error');
  assert.equal(checkAddress('a'.repeat(257), ton).kind, 'error');
});

test('a QR code gives the address, with or without a payment link', () => {
  const read = parseScannedAddress;
  assert.deepEqual(read(` ${TRON} `), { kind: 'address', address: TRON, chainId: null });
  assert.deepEqual(read(`bitcoin:${BTC}?amount=0.1&label=Ada`), { kind: 'address', address: BTC, chainId: null });
  assert.deepEqual(read(`ethereum:pay-${EVM}@56?value=1e18`), { kind: 'address', address: EVM, chainId: 56 });
  assert.deepEqual(read(`solana:${SOL}?spl-token=x`), { kind: 'address', address: SOL, chainId: null });
});

test('a token transfer link gives the recipient, never the token contract', () => {
  assert.deepEqual(parseScannedAddress(`ethereum:${TOKEN}@1/transfer?address=${EVM}&uint256=1000000`), { kind: 'address', address: EVM, chainId: 1 });
  assert.deepEqual(parseScannedAddress(`ethereum:${TOKEN}/transfer?uint256=1`), { kind: 'unreadable' });
  assert.deepEqual(parseScannedAddress(`ethereum:${TOKEN}/approve?address=${EVM}`), { kind: 'unreadable' });
});

test('links, junk and codes that need a memo are not taken as an address', () => {
  for (const raw of ['', 'https://example.com/pay', 'solana:https%3A%2F%2Fexample.com', 'two words']) {
    assert.deepEqual(parseScannedAddress(raw), { kind: 'unreadable' });
  }
  assert.deepEqual(parseScannedAddress('xrp:rEb8TK3gBgk5auZkwc6sHnwrGVJH8DuaLh?dt=12345'), { kind: 'needs-memo' });
  assert.deepEqual(parseScannedAddress('ton:UQAbc?text=998'), { kind: 'needs-memo' });
});

test('grouping loses nothing', () => {
  for (const address of [EVM, TRON, BTC, SOL, 'abc', '']) assert.equal(addressGroups(address).join(''), address);
  assert.deepEqual(addressGroups('abcdefghij'), ['abcd', 'efgh', 'ij']);
  assert.equal(shortAddress(TRON), 'TJRabP…RTv8');
  assert.equal(shortAddress('short'), 'short');
});
