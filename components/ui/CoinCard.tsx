import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { ChevronRight, Triangle } from 'lucide-react-native';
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
  /** Real price samples, oldest first. Fewer than two draws no chart: a sketch would be an invented line. */
  series?: readonly number[];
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

export interface MoverCoinCardProps extends CoinCardBase {
  variant: 'mover';
  /** Draws a series only when a real one exists; with none the card simply has no chart. */
  series?: readonly number[];
}

export type CoinCardProps = MarketCoinCardProps | WalletCoinCardProps | MoverCoinCardProps;

const MASK = '••••';

/**
 * One of three equal cards sharing a row (give it `flex: 1` through its parent row; it fills whatever
 * width it is given). A 24 pt logo, `bodyStrong` name, then the variant's figure:
 * the price (market), the holding (wallet) or the change itself (mover, in `success` or `danger`).
 */
export function CoinCard(props: CoinCardProps) {
  const { colors } = useTheme();
  const { logoUri, name, ticker, change, onPress, accessibilityLabel, testID } = props;
  // The market card leads with the name; the wallet and mover cards lead with the ticker
  const title = props.variant === 'market' ? name : ticker;
  const subtitle = props.variant === 'market' ? ticker : name;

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
            {title}
          </Text>
          <Text variant="caption" color="textSecondary" numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
      </View>
      {/* Over the card corner, not in the names column, so "Ethereum" keeps its full width */}
      {props.variant === 'wallet' ? (
        <View style={styles.chevron} importantForAccessibility="no">
          <ChevronRight size={16} color={colors.textSecondary} strokeWidth={1.75} />
        </View>
      ) : null}

      {props.variant === 'market' ? (
        <>
          <Text variant="figure" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {props.price}
          </Text>
          <ChangePill value={change} />
          {props.series && props.series.length >= 2 ? (
            <Sparkline
              data={props.series}
              color={change !== null && change < 0 ? 'danger' : 'success'}
              style={styles.spark}
            />
          ) : null}
        </>
      ) : props.variant === 'wallet' ? (
        <>
          <Text variant="figure" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {props.hidden ? MASK : props.holding}
          </Text>
          <Text
            variant="caption"
            color="textSecondary"
            tabular
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {props.hidden ? MASK : props.fiatValue}
          </Text>
          <ChangePill value={change} />
        </>
      ) : (
        <>
          <MoverChange change={change} />
          {props.series && props.series.length >= 2 ? (
            <Sparkline
              data={props.series}
              color={change !== null && change < 0 ? 'danger' : 'success'}
              style={styles.spark}
            />
          ) : null}
        </>
      )}
    </PressableScale>
  );
}

/** The 24h move as the card's figure: a triangle and the percentage, in the move's colour (never colour alone). */
function MoverChange({ change }: { change: number | null }) {
  const { colors } = useTheme();
  if (change === null || !Number.isFinite(change)) {
    return (
      <Text variant="figure" color="textSecondary">
        –
      </Text>
    );
  }
  const up = change >= 0;
  const tone = up ? colors.success : colors.danger;
  return (
    <View style={styles.moverRow}>
      {/* Rotate a wrapper, not the icon: a transform on the svg itself does not apply on web */}
      <View style={up ? undefined : styles.flipped}>
        <Triangle size={11} color={tone} fill={tone} strokeWidth={1.5} />
      </View>
      <Text variant="figure" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: tone }}>
        {`${Math.abs(change).toFixed(2)}%`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 0 },
  content: {
    // As tall as its neighbours when a line is missing (a coin with no price has no change)
    flexGrow: 1,
    borderRadius: radii.card,
    borderWidth: layout.hairline,
    padding: layout.cardPadding,
    gap: 6,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  logo: { width: layout.coinLogo, height: layout.coinLogo, borderRadius: radii.full },
  names: { flex: 1, minWidth: 0 },
  // Three cards share 361 pt at 393, leaving about 60 pt for "Ethereum"; a hair of tracking keeps it whole
  name: { letterSpacing: -0.3 },
  spark: { height: 22, marginTop: 2 },
  chevron: { position: 'absolute', top: layout.cardPadding + 2, right: 6 },
  moverRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  flipped: { transform: [{ rotate: '180deg' }] },
});
