import { CryptoLogo } from '@/utils/crypto';
import { isPlainDecimal } from './transferMath';

/** Reads the crypto endpoints' answers into the shapes these screens use. Entries that are not whole are left out. */

/** One network of a coin. `slug` is what the API takes (B96); `name` is what people read. */
export interface CoinNetwork {
  slug: string;
  name: string;
  /** `onchain.protocol`, for checking an address's format. */
  protocol?: string;
  /** The EVM chain id, for checking a scanned payment link. */
  chainId?: number;
  logo?: string;
  isTestnet: boolean;
}

export interface ReceiveCoin {
  symbol: string;
  name: string;
  logo: string;
  networks: CoinNetwork[];
}

export interface SendNetwork {
  slug: string;
  name: string;
  /** All that is held there. Plain decimal string, up to 18 decimals; sends on their way out are still in it. */
  balance: string;
  /** What can be sent or sold now: the balance less what is on its way out. The balance itself on an older server. */
  available: string;
}

export interface SendCoin {
  symbol: string;
  name: string;
  decimals: number;
  networks: SendNetwork[];
}

export interface DepositWallet {
  address: string;
  memo: string | null;
}

type Fields = Record<string, unknown>;

const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value);
const textOf = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
const listOf = (value: unknown): Fields[] => (Array.isArray(value) ? value.filter(isFields) : []);

function readNetwork(chain: Fields): CoinNetwork | null {
  const slug = textOf(chain.slug);
  if (!slug) return null;
  const onchain = isFields(chain.onchain) ? chain.onchain : {};
  return {
    slug,
    name: textOf(chain.name) ?? slug,
    protocol: textOf(onchain.protocol),
    chainId: typeof onchain.chainId === 'number' ? onchain.chainId : undefined,
    logo: isFields(chain.media) ? textOf(chain.media.url) : undefined,
    isTestnet: chain.isTestnet === true,
  };
}

/** `GET /crypto/tokens-with-chains`. O(coins x networks). */
export function readReceiveCoins(data: unknown): ReceiveCoin[] {
  return listOf(data).flatMap((token) => {
    const symbol = textOf(token.symbol);
    const networks = listOf(token.blockchains).flatMap((chain) => readNetwork(chain) ?? []);
    if (!symbol || networks.length === 0) return [];
    const logo = CryptoLogo(symbol, isFields(token.media) ? textOf(token.media.url) : undefined);
    return [{ symbol, name: textOf(token.name) ?? symbol, logo, networks }];
  });
}

/** `GET /crypto/withdraw/assets`: a chain's `name` is its slug there, and `chainName` is the name to show. */
export function readSendCoins(data: unknown): SendCoin[] {
  return listOf(data).flatMap((asset) => {
    const symbol = textOf(asset.symbol);
    const decimals = asset.decimals;
    if (!symbol || typeof decimals !== 'number' || !Number.isInteger(decimals) || decimals < 0) return [];
    const networks = listOf(asset.blockchains).flatMap((chain) => {
      const slug = textOf(chain.name);
      const balance = textOf(chain.balance);
      if (!slug || !balance || !isPlainDecimal(balance)) return [];
      const available = textOf(chain.available);
      return [
        { slug, name: textOf(chain.chainName) ?? slug, balance, available: available && isPlainDecimal(available) ? available : balance },
      ];
    });
    return networks.length === 0 ? [] : [{ symbol, name: textOf(asset.name) ?? symbol, decimals, networks }];
  });
}

/** `GET /crypto/wallets`. Null while there is no address to show. */
export function readDepositWallet(data: unknown): DepositWallet | null {
  if (!isFields(data)) return null;
  const address = textOf(data.address);
  return address ? { address, memo: textOf(data.memo) ?? null } : null;
}

const sameText = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

/** The coin a link names ("?coinId=btc" or "?symbol=BTC"), if it is in the list. */
export function findCoin<T extends { symbol: string }>(coins: readonly T[], symbol: string | undefined): T | undefined {
  return symbol ? coins.find((coin) => sameText(coin.symbol, symbol)) : undefined;
}

/** The network's entry in the supported list, for what the balance list leaves out (protocol, chain id). */
export function findNetwork(coins: readonly ReceiveCoin[], slug: string): CoinNetwork | undefined {
  for (const coin of coins) {
    const found = coin.networks.find((network) => sameText(network.slug, slug));
    if (found) return found;
  }
  return undefined;
}
