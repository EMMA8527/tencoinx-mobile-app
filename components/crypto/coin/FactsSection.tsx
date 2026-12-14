import React from 'react';
import { View } from 'react-native';
import { DetailRows } from '@/components/ui/DetailRows';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { formatCompactUsd, formatSignedPercent } from '@/utils/market';
import type { CoinSnapshot } from './coinData';

/** "19.6M BTC": a coin count in the compact form of `formatCompactUsd`, without its dollar sign. A missing figure is an en dash. */
function formatCompactCount(value: number | null, ticker: string): string {
  const compact = formatCompactUsd(value);
  return compact === '–' ? compact : `${compact.slice(1)} ${ticker}`;
}

/** The market facts the server reports for the coin. A figure it does not report is an en dash, never a 0. */
export function FactsSection({ coin }: { coin: CoinSnapshot }) {
  return (
    <View testID="coin-facts">
      <SectionHeader title="Market facts" />
      <DetailRows
        rows={[
          { label: 'Market cap', value: formatCompactUsd(coin.marketCap) },
          { label: '24h volume', value: formatCompactUsd(coin.volume24h) },
          { label: 'Market rank', value: coin.rank === null ? null : `#${coin.rank}` },
          { label: 'Circulating supply', value: formatCompactCount(coin.circulatingSupply, coin.symbol) },
          { label: 'Max supply', value: formatCompactCount(coin.maxSupply, coin.symbol) },
          { label: '1h change', value: formatSignedPercent(coin.change1h) },
          { label: '7d change', value: formatSignedPercent(coin.change7d) },
        ]}
      />
    </View>
  );
}
