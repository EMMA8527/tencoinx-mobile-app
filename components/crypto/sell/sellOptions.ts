/** The balances a customer can sell: what they hold, on the networks the platform sells on. Pure. */
import type { TradeAsset } from '@/types/crypto';
import type { SendCoin } from '../transfer/transferData';
import { compareDecimals } from '../transfer/transferMath';

export interface SellOption {
  id: string;
  symbol: string;
  name: string;
  decimals: number;
  /** What the sale sends as `network`. */
  slug: string;
  networkName: string;
  /** What the quote sends as `network`: that endpoint matches the configured name by its text, not the slug. */
  quoteNetwork: string;
  balance: string;
  /** What can be sold now, the network fee included. Never more than the balance. */
  available: string;
  logoUrl: string | null;
}

const keyOf = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]/g, '');

/** In the platform's order, then the most that can be sold first. O(coins x networks). */
export function sellOptions(coins: readonly SendCoin[], tradeAssets: readonly TradeAsset[]): SellOption[] {
  const held = new Map(coins.map((coin) => [keyOf(coin.symbol), coin]));
  return tradeAssets.flatMap((asset) => {
    const coin = held.get(keyOf(asset.symbol));
    if (!coin) return [];
    return coin.networks
      .flatMap((network) => {
        const names = new Set([keyOf(network.slug), keyOf(network.name)]);
        const listed =
          asset.blockchains.find((chain) => names.has(keyOf(chain.blockchain))) ??
          asset.blockchains.find((chain) => names.has(keyOf(chain.displayName)));
        if (!listed || compareDecimals(network.balance, '0') !== 1) return [];
        return [
          {
            id: `${coin.symbol}:${network.slug}`,
            symbol: coin.symbol,
            name: coin.name,
            decimals: coin.decimals,
            slug: network.slug,
            networkName: network.name === network.slug ? listed.displayName || network.name : network.name,
            quoteNetwork: listed.blockchain,
            balance: network.balance,
            available: network.available,
            logoUrl: asset.logoUrl ?? null,
          },
        ];
      })
      .sort((a, b) => compareDecimals(b.available, a.available) || compareDecimals(b.balance, a.balance) || 0);
  });
}
