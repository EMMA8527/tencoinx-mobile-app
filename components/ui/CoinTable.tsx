import React from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { ArrowDown, ArrowUp, X } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';
import { formatSignedPercent, formatSpokenChange } from '@/utils/market';
import { Card } from './Card';
import { NewBadge } from './NewBadge';
import { PressableScale } from './PressableScale';
import { Skeleton } from './Skeleton';
import { Sparkline } from './Sparkline';
import { Text } from './Text';
import { WatchStar } from './WatchStar';

/**
 * The one configurable column at the right of the table.
 * `edit` swaps the chart and change columns for move and remove controls (Watchlist, Edit).
 */
export type CoinTableTrailing = 'volume' | 'listed' | 'watch' | 'edit';

export type RowTrailing =
  | { kind: 'volume'; text: string }
  | { kind: 'listed'; text: string; isNew: boolean }
  | { kind: 'watch'; watched: boolean; onToggle: () => void }
  | { kind: 'edit'; onMoveUp: (() => void) | null; onMoveDown: (() => void) | null; onRemove: () => void };

export interface RankedCoinRowData {
  /** Stable key, the upper-case ticker. */
  key: string;
  /** Position in this list (or the market-cap rank); `null` shows an en dash. */
  rank: number | null;
  name: string;
  ticker: string;
  logoUri: string;
  /** Formatted for the 70 pt column ("$0.0₄1234"). */
  price: string;
  /** Exact price for screen readers ("0.00001234 dollars"). */
  spokenPrice: string;
  /** 24h change in percent; `null` shows an en dash. */
  change: number | null;
  /** Real 7-day samples, oldest first. Fewer than two leaves the cell empty: the column stays, nothing is drawn. */
  series: readonly number[];
  trailing: RowTrailing;
  onPress: () => void;
  testID?: string;
}

const COL = {
  rank: 14,
  /** 70 in the design; 74 holds "$0.0₄1234" and "$1,234.56" at 13 pt (RN web has no adjustsFontSizeToFit). */
  price: 76,
  spark: layout.sparklineWidth,
  /** 58 in the design; 70 holds "+245.60%" (12 pt bold, 4 pt pill padding) with a gap before the price. */
  change: 70,
  /** "$1.23B", "$856M", "$12.3M": three significant figures at 11 pt. */
  trailing: 46,
  /** Watch star: the 44 target, flush with the card edge. */
  star: layout.touchTarget,
  /** Edit controls: move up, move down, remove. */
  edit: layout.touchTarget * 3,
  gap: 6,
  sidePad: 8,
} as const;

/** The trailing column header, by kind. */
const TRAILING_LABEL: Record<CoinTableTrailing, string> = {
  volume: 'Volume',
  listed: 'Listed',
  watch: 'Watch',
  edit: 'Edit',
};

/** At the largest Dynamic Type the 7d column goes first, then the rank (DESIGN.md section 3). */
const DROP_SPARK_AT = 1.2;
const DROP_RANK_AT = 1.3;

/**
 * `hasSeries` is false while the backend has no 7-day series: the chart column is then dropped for every row at once,
 * and its width goes to the coin name, so a name only truncates as a last resort. When a series exists the column returns.
 */
function useColumns(trailing: CoinTableTrailing, hasSeries: boolean) {
  const { fontScale } = useWindowDimensions();
  const edit = trailing === 'edit';
  return {
    showRank: fontScale < DROP_RANK_AT,
    showSpark: !edit && hasSeries && fontScale < DROP_SPARK_AT,
    showChange: !edit,
    controlWidth: trailing === 'watch' ? COL.star : trailing === 'edit' ? COL.edit : 0,
  };
}

export interface CoinTableProps {
  trailing: CoinTableTrailing;
  rows: readonly RankedCoinRowData[];
  /** Skeleton rows in the same grid, with the header live. */
  loading?: boolean;
  /** How many skeleton rows to draw while loading. */
  skeletonRows?: number;
  /** Shown inside the card when there are no rows and nothing is loading. */
  empty?: React.ReactNode;
  /** A full-width row after the last coin: "Show more", "View all new listings". */
  footer?: React.ReactNode;
  /** Header of the change column: "24h" by default, the period on the movers screens ("7d"). */
  changeLabel?: string;
  /** Names the list for screen readers: "Coins by market cap". */
  accessibilityLabel: string;
  testID?: string;
}

/**
 * A ranked, scannable list of coins in one `surface` card: a 28 pt header, then 52 pt rows with hairline separators.
 * Columns: rank, coin, price, 7d chart, 24h change and one trailing column. All of Markets, Gainers, Losers,
 * New listings and Watchlist are this table; only the trailing column changes.
 */
export function CoinTable({
  trailing,
  rows,
  loading = false,
  skeletonRows = 6,
  empty,
  footer,
  changeLabel = '24h',
  accessibilityLabel,
  testID,
}: CoinTableProps) {
  const { colors } = useTheme();
  const hasSeries = rows.some((row) => row.series.length >= 2);
  const columns = useColumns(trailing, hasSeries);
  const showEmpty = !loading && rows.length === 0 && empty !== undefined;

  return (
    <Card testID={testID} accessibilityRole="list" accessibilityLabel={accessibilityLabel} style={styles.table}>
      {showEmpty ? null : (
        <View
          style={[
            styles.header,
            { borderBottomColor: colors.border },
            // A watch star or the edit controls sit flush with the card edge, so the header does too
            columns.controlWidth > 0 ? styles.headerFlush : null,
          ]}
        >
          <View style={styles.headerRow}>
            {columns.showRank ? (
              <Text variant="caption" color="textSecondary" style={styles.rank}>
                #
              </Text>
            ) : null}
            <Text variant="caption" color="textSecondary" style={styles.coin}>
              Coin
            </Text>
            <Text variant="caption" color="textSecondary" align="right" style={styles.price}>
              Price
            </Text>
            {columns.showSpark ? (
              <Text variant="caption" color="textSecondary" align="center" style={styles.spark} numberOfLines={1}>
                7d
              </Text>
            ) : null}
            {columns.showChange ? (
              <Text variant="caption" color="textSecondary" align="right" style={styles.change}>
                {changeLabel}
              </Text>
            ) : null}
            <Text
              variant="caption"
              color="textSecondary"
              align={trailing === 'volume' || trailing === 'listed' ? 'right' : 'center'}
              numberOfLines={1}
              style={trailing === 'watch' ? styles.starHead : trailing === 'edit' ? styles.editHead : styles.trailing}
            >
              {TRAILING_LABEL[trailing]}
            </Text>
          </View>
        </View>
      )}

      {loading ? (
        <SkeletonRows count={skeletonRows} trailing={trailing} />
      ) : showEmpty ? (
        empty
      ) : (
        rows.map((row, index) => (
          <RankedCoinRow key={row.key} row={row} last={index === rows.length - 1} columns={columns} />
        ))
      )}
      {!loading && rows.length > 0 && footer ? (
        <View style={[styles.footer, { borderTopColor: colors.border }]}>{footer}</View>
      ) : null}
    </Card>
  );
}

type Columns = ReturnType<typeof useColumns>;

/** The whole sentence a screen reader reads for the row. */
function rowLabel(row: RankedCoinRowData): string {
  const parts = [row.name, row.spokenPrice, formatSpokenChange(row.change)];
  const { trailing } = row;
  if (trailing.kind === 'watch' && trailing.watched) parts.push('in your watchlist');
  if (trailing.kind === 'volume') parts.push(`24 hour volume ${trailing.text}`);
  if (trailing.kind === 'listed')
    parts.push(trailing.isNew ? `new, listed ${trailing.text}` : `listed ${trailing.text}`);
  return parts.join(', ');
}

function RankedCoinRow({ row, last, columns }: { row: RankedCoinRowData; last: boolean; columns: Columns }) {
  const { colors } = useTheme();
  const { trailing } = row;
  const hasControl = trailing.kind === 'watch' || trailing.kind === 'edit';

  return (
    <View
      style={[
        styles.row,
        !last ? { borderBottomColor: colors.border, borderBottomWidth: layout.hairline } : null,
        { paddingRight: hasControl ? 0 : COL.sidePad },
      ]}
    >
      <Pressable
        testID={row.testID}
        accessibilityRole="button"
        accessibilityLabel={rowLabel(row)}
        onPress={row.onPress}
        style={({ pressed }) => [styles.main, pressed ? { backgroundColor: colors.surfaceLight } : null]}
      >
        {columns.showRank ? (
          <Text
            variant="caption"
            color="textSecondary"
            tabular
            numberOfLines={1}
            style={styles.rank}
            importantForAccessibility="no"
          >
            {row.rank === null ? '–' : String(row.rank)}
          </Text>
        ) : null}

        <View style={styles.coin} importantForAccessibility="no-hide-descendants">
          <Image source={{ uri: row.logoUri }} style={styles.logo} contentFit="contain" />
          <View style={styles.names}>
            <Text variant="bodyStrong" numberOfLines={1}>
              {row.name}
            </Text>
            <View style={styles.tickerRow}>
              <Text variant="caption" color="textSecondary" numberOfLines={1} style={styles.ticker}>
                {row.ticker}
              </Text>
              {trailing.kind === 'listed' && trailing.isNew ? <NewBadge /> : null}
            </View>
          </View>
        </View>

        <Text
          variant="body"
          tabular
          align="right"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          style={styles.price}
          importantForAccessibility="no"
        >
          {row.price}
        </Text>

        {columns.showSpark ? (
          <View style={styles.spark} importantForAccessibility="no-hide-descendants">
            {row.series.length >= 2 ? (
              <Sparkline data={row.series} color={seriesTone(row.series)} style={styles.sparkline} />
            ) : null}
          </View>
        ) : null}

        {columns.showChange ? <ChangeCell change={row.change} /> : null}

        {trailing.kind === 'volume' || trailing.kind === 'listed' ? (
          <Text
            variant="caption"
            color="textSecondary"
            tabular
            align="right"
            numberOfLines={1}
            style={styles.trailing}
            importantForAccessibility="no"
          >
            {trailing.text}
          </Text>
        ) : null}
      </Pressable>

      {trailing.kind === 'watch' ? (
        <WatchStar watched={trailing.watched} coinName={row.name} onToggle={trailing.onToggle} />
      ) : trailing.kind === 'edit' ? (
        <EditControls name={row.name} trailing={trailing} />
      ) : null}
    </View>
  );
}

/** Green or red from the series itself (first to last), not the 24h pill: a coin can be up on the week and down on the day. */
function seriesTone(series: readonly number[]): 'success' | 'danger' {
  return series[series.length - 1] >= series[0] ? 'success' : 'danger';
}

/** A signed change pill. The sign is the non-colour cue in a table; the soft fill reinforces it. */
function ChangeCell({ change }: { change: number | null }) {
  const { colors } = useTheme();
  const text = formatSignedPercent(change);
  const flat = change === null || text === '0.00%' || text === '–';
  const up = change !== null && change > 0;
  return (
    <View style={styles.change} importantForAccessibility="no-hide-descendants">
      <View style={[styles.pill, flat ? null : { backgroundColor: up ? colors.successSoft : colors.dangerSoft }]}>
        <Text
          variant="captionStrong"
          numberOfLines={1}
          style={{ color: flat ? colors.textSecondary : up ? colors.success : colors.danger }}
        >
          {text}
        </Text>
      </View>
    </View>
  );
}

function EditControls({ name, trailing }: { name: string; trailing: Extract<RowTrailing, { kind: 'edit' }> }) {
  const { colors } = useTheme();
  const control = (
    label: string,
    Icon: typeof ArrowUp,
    onPress: (() => void) | null,
    tone: 'textSecondary' | 'danger' = 'textSecondary',
  ) => (
    <PressableScale
      accessibilityLabel={label}
      accessibilityState={{ disabled: onPress === null }}
      disabled={onPress === null}
      onPress={onPress ?? (() => undefined)}
      style={styles.control}
      contentStyle={[styles.controlInner, onPress === null ? styles.controlOff : null]}
    >
      <Icon size={18} color={colors[tone]} strokeWidth={1.75} />
    </PressableScale>
  );
  return (
    <View style={styles.controls}>
      {control(`Move ${name} up`, ArrowUp, trailing.onMoveUp)}
      {control(`Move ${name} down`, ArrowDown, trailing.onMoveDown)}
      {control(`Remove ${name} from watchlist`, X, trailing.onRemove, 'danger')}
    </View>
  );
}

function SkeletonRows({ count, trailing }: { count: number; trailing: CoinTableTrailing }) {
  const { colors } = useTheme();
  const columns = useColumns(trailing, false);
  return (
    <View accessibilityRole="progressbar" accessibilityLabel="Loading coins">
      {Array.from({ length: count }, (_, index) => (
        <View
          key={index}
          style={[
            styles.row,
            styles.skeletonRow,
            index < count - 1 ? { borderBottomColor: colors.border, borderBottomWidth: layout.hairline } : null,
          ]}
        >
          {columns.showRank ? <Skeleton width={COL.rank - 4} height={10} style={styles.rank} /> : null}
          <View style={styles.coin}>
            <Skeleton width={layout.coinLogo} height={layout.coinLogo} radius={radii.full} />
            <View style={styles.names}>
              <Skeleton width="80%" height={12} />
              <Skeleton width="45%" height={10} style={styles.skeletonSub} />
            </View>
          </View>
          <Skeleton width={COL.price - 14} height={12} style={styles.price} />
          {columns.showSpark ? <Skeleton width={COL.spark} height={12} /> : null}
          {columns.showChange ? <Skeleton width={COL.change - 8} height={20} radius={radii.full} /> : null}
          <Skeleton width={COL.trailing - 10} height={12} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  table: { borderRadius: radii.card },
  header: { height: 28, justifyContent: 'center', paddingHorizontal: COL.sidePad, borderBottomWidth: layout.hairline },
  headerFlush: { paddingRight: 0 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: COL.gap },
  row: {
    height: layout.tableRowHeight,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: COL.sidePad,
  },
  skeletonRow: { gap: COL.gap, paddingRight: COL.sidePad },
  main: {
    flex: 1,
    height: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: COL.gap,
    minWidth: 0,
    paddingRight: COL.gap,
  },
  rank: { width: COL.rank },
  coin: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: COL.gap },
  logo: { width: layout.coinLogo, height: layout.coinLogo, borderRadius: radii.full },
  names: { flex: 1, minWidth: 0 },
  tickerRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  // The ticker is the identifier: it never truncates, the name gives way first
  ticker: { flexShrink: 0 },
  skeletonSub: { marginTop: 4 },
  price: { width: COL.price },
  spark: { width: COL.spark, height: 20, alignItems: 'center', justifyContent: 'center' },
  sparkline: { width: COL.spark, height: 20 },
  change: { width: COL.change, alignItems: 'flex-end' },
  pill: { paddingHorizontal: 4, paddingVertical: 2, borderRadius: radii.full },
  trailing: { width: COL.trailing },
  starHead: { width: COL.star },
  editHead: { width: COL.edit },
  footer: { borderTopWidth: layout.hairline },
  controls: { flexDirection: 'row', width: COL.edit },
  control: { width: layout.touchTarget, height: layout.touchTarget },
  controlInner: {
    width: layout.touchTarget,
    height: layout.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlOff: { opacity: 0.3 },
});
