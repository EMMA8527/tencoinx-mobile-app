import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';
import { ChangePill } from './ChangePill';
import { PressableScale } from './PressableScale';
import { Sparkline } from './Sparkline';
import { Text } from './Text';

interface CoinCardBase {
  logoUri: string;
  name: string;
  ticker: string;
  /** 24h change in percent; `null` hides it (no market data for this coin). */
  change: number | null;
  onPress: () => void;
  accessibilityLabel: string;
  testID?: string;
}

export interface MarketCoinCardProps extends CoinCardBase {
  variant: 'market';
  /** Formatted price with its currency symbol. */
  price: string;
  /** Recent price samples, oldest first, for the card sparkline. Empty draws a flat placeholder line. */
  series: readonly number[];
}

export interface WalletCoinCardProps extends CoinCardBase {
  variant: 'wallet';
  /** Amount held, formatted to the coin's precision. */
  holding: string;
  /** Value of the holding in fiat, formatted with its symbol. */
  fiatValue: string;
  /** Masks the holding and its value (the hide-balances preference). */
  hidden?: boolean;
}

export type CoinCardProps = MarketCoinCardProps | WalletCoinCardProps;

const MASK = '••••';

/**
 * One of three equal cards sharing a row (give it `flex: 1` through its parent row; it fills whatever
 * width it is given). A 28 pt logo, `bodyStrong` name, a `figure` price, then the
 * change on its own line.
 */
export function CoinCard(props: CoinCardProps) {
  const { colors } = useTheme();
  const { logoUri, name, ticker, change, onPress, accessibilityLabel, testID } = props;
  const isMarket = props.variant === 'market';

  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={styles.card}
      contentStyle={[styles.content, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <View style={styles.top}>
        <Image source={{ uri: logoUri }} style={styles.logo} contentFit="contain" />
        <View style={styles.names}>
          <Text variant="bodyStrong" numberOfLines={1} style={styles.name}>
            {isMarket ? name : ticker}
          </Text>
          <Text variant="caption" color="textSecondary" numberOfLines={1}>
            {isMarket ? ticker : name}
          </Text>
        </View>
      </View>

      {props.variant === 'market' ? (
        <>
          <Text variant="figure" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {props.price}
          </Text>
          <ChangePill value={change} />
          <Sparkline
            data={props.series}
            color={change !== null && change < 0 ? 'danger' : 'success'}
            style={styles.spark}
          />
        </>
      ) : (
        <>
          <Text variant="figure" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {props.hidden ? MASK : props.holding}
          </Text>
          <Text variant="caption" color="textSecondary" tabular numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {props.hidden ? MASK : props.fiatValue}
          </Text>
          <ChangePill value={change} />
        </>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 0 },
  content: {
    borderRadius: radii.card,
    borderWidth: layout.hairline,
    paddingHorizontal: 6,
    paddingVertical: 12,
    gap: 6,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 3, marginBottom: 4 },
  logo: { width: 28, height: 28, borderRadius: radii.full },
  names: { flex: 1, minWidth: 0 },
  // Three cards share 343 pt at 375, leaving 66 pt for "Ethereum"; a hair of tracking keeps it whole
  name: { letterSpacing: -0.3 },
  spark: { height: 22, marginTop: 2 },
});
