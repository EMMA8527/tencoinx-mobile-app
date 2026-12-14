/**
 * Reading and checking wallet addresses. Pure, no imports, so
 * `node --experimental-strip-types --test components/crypto/transfer/address.test.ts` runs it as is.
 *
 * The server and its provider decide whether an address is good: `POST /crypto/withdraw` takes any text up to 256
 * characters, and the fee estimate is refused for an address the provider rejects. What is here only catches, before
 * that round trip, an address that plainly belongs to another network. It knows four address formats and says nothing
 * about the rest.
 */

export type AddressFamily = 'evm' | 'tron' | 'bitcoin' | 'solana';

/** A network as the server lists it: `protocol` is its `onchain.protocol`, when known. */
export interface AddressNetwork {
  slug: string;
  name: string;
  protocol?: string;
}

/** The server's own limit on `address` (`GetWithdrawAssetsDto`). */
export const MAX_ADDRESS_LENGTH = 256;

const BASE58 = '[1-9A-HJ-NP-Za-km-z]';
const EVM = /^0x[0-9a-fA-F]{40}$/;
const TRON = new RegExp(`^T${BASE58}{33}$`);
const BITCOIN = new RegExp(`^(?:[13]${BASE58}{25,34}|(?:bc1|BC1)[0-9A-Za-z]{11,87})$`);
/** A 32-byte key in base58 is 43 or 44 characters, apart from about one in a thousand that start with zero bytes. */
const SOLANA = new RegExp(`^${BASE58}{43,44}$`);

/** The address format a network uses, or null when it is not one of the four known here. O(1). */
export function familyOf(network: AddressNetwork): AddressFamily | null {
  const protocol = (network.protocol ?? '').toLowerCase();
  const slug = network.slug.toLowerCase();
  if (protocol.includes('evm')) return 'evm';
  if (protocol.startsWith('tron') || protocol === 'trc20' || /^tron(?:$|[-_ ])/.test(slug)) return 'tron';
  if (protocol.startsWith('sol') || /^solana(?:$|[-_ ])/.test(slug)) return 'solana';
  // Exact: "bitcoin-cash" and other coins on a "UTXO" protocol have formats of their own
  if (slug === 'bitcoin' || slug === 'btc') return 'bitcoin';
  return null;
}

/** The one format this text is written in, or null when it is none of the four. The four never overlap. */
export function detectFamily(address: string): AddressFamily | null {
  if (EVM.test(address)) return 'evm';
  if (TRON.test(address)) return 'tron';
  if (BITCOIN.test(address)) return 'bitcoin';
  if (SOLANA.test(address)) return 'solana';
  return null;
}

const FAMILY_NAME: Record<AddressFamily, string> = {
  evm: 'an Ethereum-style address (0x…)',
  tron: 'a Tron address',
  bitcoin: 'a Bitcoin address',
  solana: 'a Solana address',
};

export type AddressCheck =
  | { kind: 'empty' }
  /** Cannot be right: blocks the send. */
  | { kind: 'error'; message: string }
  /** Looks unusual: shown, and the server decides. */
  | { kind: 'warning'; message: string }
  | { kind: 'ok' };

/** Checks `address` (already trimmed) against the network it would be sent on. O(length). */
export function checkAddress(address: string, network: AddressNetwork): AddressCheck {
  if (address === '') return { kind: 'empty' };
  if (/\s/.test(address)) return { kind: 'error', message: 'An address has no spaces. Paste it again.' };
  if (address.length > MAX_ADDRESS_LENGTH) return { kind: 'error', message: 'This is too long to be an address.' };

  const expected = familyOf(network);
  if (expected === null) return { kind: 'ok' };
  const found = detectFamily(address);
  if (found === expected) return { kind: 'ok' };
  if (found !== null) {
    return {
      kind: 'error',
      message: `This looks like ${FAMILY_NAME[found]}. It won't work on ${network.name}. Check the network with the person you're paying.`,
    };
  }
  switch (expected) {
    // These two have one fixed format, so anything else is a typing or copying mistake
    case 'evm':
      return {
        kind: 'error',
        message: address.startsWith('0x')
          ? `An address on ${network.name} has 42 characters. This one has ${address.length}${address.length === 42 ? ', with a character that does not belong' : ''}.`
          : `An address on ${network.name} starts with 0x.`,
      };
    case 'tron':
      return {
        kind: 'error',
        message: address.startsWith('T')
          ? `A Tron address has 34 characters. This one has ${address.length}${address.length === 34 ? ', with a character that does not belong' : ''}.`
          : 'A Tron address starts with T.',
      };
    case 'bitcoin':
    case 'solana':
      return {
        kind: 'warning',
        message: `This doesn't look like a usual ${network.name} address. Compare it with the one you were given.`,
      };
    default: {
      const unreachable: never = expected;
      return unreachable;
    }
  }
}

export type ScannedAddress =
  | { kind: 'address'; address: string; chainId: number | null }
  /** The code asks for a memo or tag, which a withdrawal from here cannot carry. */
  | { kind: 'needs-memo' }
  | { kind: 'unreadable' };

/** Query names wallets use for a memo or destination tag. */
const MEMO_KEYS: ReadonlySet<string> = new Set(['dt', 'tag', 'memo', 'memoid', 'memo_id', 'destinationtag', 'text']);

/**
 * The address in a wallet QR code: the bare text, or a payment link ("bitcoin:bc1…?amount=1", "ethereum:0x…@1").
 * In an ERC-20 link (EIP-681, "ethereum:<token contract>/transfer?address=<recipient>") the recipient is the `address`
 * parameter; taking the part after the scheme would send to the token's contract. Amounts are ignored: the person
 * types the amount. O(length).
 */
export function parseScannedAddress(raw: string): ScannedAddress {
  const text = raw.trim();
  if (text === '' || text.length > 2048) return { kind: 'unreadable' };
  const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*):(?:\/\/)?(.*)$/.exec(text);
  // A web link is a page, not an address
  if (scheme && /^https?$/i.test(scheme[1] ?? '')) return { kind: 'unreadable' };
  const rest = scheme ? (scheme[2] ?? '') : text;

  const queryAt = rest.indexOf('?');
  const path = queryAt === -1 ? rest : rest.slice(0, queryAt);
  const params = new Map<string, string>();
  if (queryAt !== -1) {
    for (const pair of rest.slice(queryAt + 1).split('&')) {
      const eq = pair.indexOf('=');
      if (eq > 0) params.set(pair.slice(0, eq).toLowerCase(), pair.slice(eq + 1));
    }
  }
  for (const [key, value] of params) if (value !== '' && MEMO_KEYS.has(key)) return { kind: 'needs-memo' };

  const [target = '', action] = path.replace(/^pay-/i, '').split('/');
  const [targetAddress = '', chainText] = target.split('@');
  let address = targetAddress;
  if (action) {
    // Only a transfer names a recipient; any other contract call is not a payment
    if (action !== 'transfer') return { kind: 'unreadable' };
    address = params.get('address') ?? '';
  }
  address = address.trim();
  if (address === '' || /[\s:%]/.test(address) || address.length > MAX_ADDRESS_LENGTH) return { kind: 'unreadable' };
  return { kind: 'address', address, chainId: chainText && /^\d{1,9}$/.test(chainText) ? Number(chainText) : null };
}

/** Groups of four for reading and comparing: "T9yD 14Nj 9j7x…". The last group may be shorter. */
export function addressGroups(address: string): string[] {
  return address.match(/.{1,4}/gs) ?? [];
}

/** "T9yD14…WmGb" for places where the full address is shown elsewhere. */
export function shortAddress(address: string): string {
  return address.length <= 14 ? address : `${address.slice(0, 6)}…${address.slice(-4)}`;
}
