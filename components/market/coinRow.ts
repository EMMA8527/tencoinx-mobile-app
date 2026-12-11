import { CryptoLogo } from '@/utils/crypto';
import {
  formatSpokenPrice,
  formatTablePrice,
  changeForPeriod,
  type AvailableMoverPeriod,
  type MarketCoin,
} from '@/utils/market';
import type { RankedCoinRowData, RowTrailing } from '@/components/ui/CoinTable';

/** The coin screen for a ticker. */
export const coinPath = (symbol: string): string =>
  `/crypto/coin-detail?symbol=${encodeURIComponent(symbol)}&coinId=${encodeURIComponent(symbol)}`;

export interface CoinRowOptions {
  /** The number in the rank column: the list position, or the market-cap rank on Markets. */
  rank: number | null;
  trailing: RowTrailing;
  onOpen: (symbol: string) => void;
  /** Which change the pill shows. Defaults to 24h. */
  period?: AvailableMoverPeriod;
}

/** One normalised coin as a table row. The 7d series is empty: the backend has none yet, so nothing is drawn. */
export function toCoinRow(
  coin: MarketCoin,
  { rank, trailing, onOpen, period = '24h' }: CoinRowOptions,
): RankedCoinRowData {
  return {
    key: coin.symbol,
    rank,
    name: coin.name,
    ticker: coin.symbol,
    logoUri: coin.logo ?? CryptoLogo(coin.symbol),
    price: formatTablePrice(coin.price),
    spokenPrice: formatSpokenPrice(coin.price),
    change: changeForPeriod(coin, period),
    series: [],
    trailing,
    onPress: () => onOpen(coin.symbol),
    testID: `coin-row-${coin.symbol}`,
  };
}
