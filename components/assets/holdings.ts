/**
 * The crypto holdings on the Assets tab and the coin screen, as pure functions over what the server sends:
 * the wallet assets (`GET /user/overview` carries the same list as `GET /crypto/assets`), the market tickers and the
 * per-network balances. Display logic only: money movement never reads these numbers.
 * Type imports only, so `node --test` can load it as it is.
 */
import type { CryptoWalletAsset } from '@/types/crypto';
import type { MarketCoin } from '@/utils/market';

/** Below this many holdings the list fits on one screen and a search box is clutter. */
export const SEARCH_MIN_HOLDINGS = 6;

/** Under half a cent the server's two-decimal value is genuinely "$0.00", not a missing price. */
const DUST_USD = 0.005;

export interface AssetHolding {
  /** The wallet's token symbol, exactly as the server sent it (the key for the coin screen, Sell and Send). */
  symbol: string;
  name: string;
  /** Decimal string from the server. Shown, never added up here. */
  quantity: string;
  /** USD value from the server; `null` when the coin has no price yet (never a made-up 0). */
  valueUsd: number | null;
  /** 24h market change of the coin; `null` when no ticker reports it. */
  change24h: number | null;
}

/** Test-network wallet tokens carry a leading "R" the market list does not ("RBTC" for "BTC"). */
export const stripTestPrefix = (symbol: string): string => symbol.trim().toUpperCase().replace(/^R(?=[A-Z0-9])/, '');

/** Same coin: the exact ticker, or the ticker behind a test-network "R" prefix. */
export const sameCoin = (walletSymbol: string, coinSymbol: string): boolean => {
  const wallet = walletSymbol.trim().toUpperCase();
  const coin = coinSymbol.trim().toUpperCase();
  return wallet === coin || stripTestPrefix(wallet) === coin;
};

/**
 * For an older server, which values a coin it has no price for at 0 and does not flag it. A held coin worth 0 is then
 * "no price yet", unless a market price says the balance really is dust.
 */
export function isUnpriced(quantity: number, valueUsd: number, marketPrice: number | null): boolean {
  if (!(quantity > 0) || valueUsd > 0) return false;
  return marketPrice === null || quantity * marketPrice >= DUST_USD;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value : undefined;

const toNumber = (value: string): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

/**
 * What a wallet line is worth in US dollars; null when the coin has no price, which is not the same as worth nothing.
 * The server says which (B326); an older one leaves it to `isUnpriced`.
 */
export function assetValueUsd(asset: CryptoWalletAsset, marketPrice: number | null): number | null {
  const quantity = toNumber(asset.balance);
  const valueUsd = toNumber(asset.balanceInUsd);
  if (!(quantity > 0)) return valueUsd;
  const priced = asset.hasPrice ?? !isUnpriced(quantity, valueUsd, marketPrice);
  return priced ? valueUsd : null;
}

/** The market coin for a wallet token: the exact ticker first, then the ticker behind a test-network prefix. O(1). */
function lookup(byTicker: ReadonlyMap<string, MarketCoin>, symbol: string): MarketCoin | null {
  const upper = symbol.trim().toUpperCase();
  return byTicker.get(upper) ?? byTicker.get(stripTestPrefix(upper)) ?? null;
}

/**
 * Wallet assets with a balance, valued and sorted: largest value first, coins with no price after them by name.
 * Zero balances are dropped: an opened but empty wallet has nothing to show. O(n log n) for n assets.
 */
export function buildHoldings(assets: readonly CryptoWalletAsset[], market: readonly MarketCoin[]): AssetHolding[] {
  const byTicker = new Map<string, MarketCoin>();
  for (const coin of market) if (!byTicker.has(coin.symbol)) byTicker.set(coin.symbol, coin);

  const holdings: AssetHolding[] = [];
  for (const asset of assets) {
    const quantity = toNumber(asset.balance);
    if (!(quantity > 0)) continue;
    const coin = lookup(byTicker, asset.tokenSymbol);
    holdings.push({
      symbol: asset.tokenSymbol,
      name: asset.tokenName || asset.tokenSymbol,
      quantity: asset.balance,
      valueUsd: assetValueUsd(asset, coin?.price ?? null),
      change24h: coin?.change24h ?? null,
    });
  }

  return holdings.sort((a, b) => {
    if (a.valueUsd !== null && b.valueUsd !== null) return b.valueUsd - a.valueUsd || a.name.localeCompare(b.name);
    if (a.valueUsd !== null) return -1;
    if (b.valueUsd !== null) return 1;
    return a.name.localeCompare(b.name);
  });
}

export const countUnpriced = (holdings: readonly AssetHolding[]): number =>
  holdings.reduce((count, holding) => (holding.valueUsd === null ? count + 1 : count), 0);

/** Under a total, when it leaves coins out. Null when it leaves out none. */
export function unpricedNote(count: number): string | null {
  if (count === 0) return null;
  return count === 1
    ? "1 coin has no price yet, so it isn't in this total."
    : `${count} coins have no price yet, so they aren't in this total.`;
}

/** Case-insensitive match on the name or the ticker. An empty query matches everything. */
export function matchesHolding(holding: AssetHolding, query: string): boolean {
  const q = query.trim().toLowerCase();
  return q === '' || holding.symbol.toLowerCase().includes(q) || holding.name.toLowerCase().includes(q);
}

// ---- One coin, from the wallet --------------------------------------------------------------------------------------

/** The wallet line for a coin, when the customer holds some of it. First match wins. O(n). */
export function findWalletAsset(assets: readonly CryptoWalletAsset[], coinSymbol: string): CryptoWalletAsset | null {
  return assets.find((asset) => sameCoin(asset.tokenSymbol, coinSymbol) && Number(asset.balance) > 0) ?? null;
}

export interface NetworkHolding {
  /** The network's name as the customer reads it ("BNB Smart Chain"); the stored slug when the server sent no display name. */
  network: string;
  /** Decimal string from the server. */
  balance: string;
}

/**
 * The customer's non-zero balance of one coin on each network, from `GET /crypto/withdraw/assets`.
 * Each chain entry carries `name` (the slug) and, since M-2, `chainName` (the display name). O(tokens + chains).
 */
export function networkHoldings(withdrawable: unknown, coinSymbol: string): NetworkHolding[] {
  if (!Array.isArray(withdrawable)) return [];
  const rows: NetworkHolding[] = [];
  for (const token of withdrawable as unknown[]) {
    if (!isRecord(token) || typeof token.symbol !== 'string' || !sameCoin(token.symbol, coinSymbol)) continue;
    if (!Array.isArray(token.blockchains)) continue;
    for (const chain of token.blockchains as unknown[]) {
      if (!isRecord(chain)) continue;
      const network = text(chain.chainName) ?? text(chain.name);
      const balance = typeof chain.balance === 'string' ? chain.balance : undefined;
      if (network && balance && Number(balance) > 0) rows.push({ network, balance });
    }
  }
  return rows;
}
