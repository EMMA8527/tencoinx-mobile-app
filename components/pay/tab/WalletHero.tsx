import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { HeroCard } from '@/components/ui/HeroCard';
import { IconButton } from '@/components/ui/IconButton';
import { InfoLine } from '@/components/ui/InfoLine';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';

export interface WalletHeroProps {
  loading: boolean;
  /** "Nigerian Naira". */
  currencyName: string;
  /** All figures arrive formatted from the server's strings; null means unknown and shows a dash. */
  balance: string | null;
  /** Only when it differs from the balance: the rest is on hold. */
  available: string | null;
  inUsd: string | null;
  /** What one US dollar is worth in this currency across the app. */
  usdRate: string | null;
  hidden: boolean;
  onToggleHidden: () => void;
}

const MASK = '••••••';
const MASK_SHORT = '••••';
const UNKNOWN = '–';

/** The fiat wallet, the Pay tab's one hero. The same shell, type and rhythm as Home's balance card. */
export function WalletHero(props: WalletHeroProps) {
  const { loading, currencyName, balance, available, inUsd, usdRate, hidden, onToggleHidden } = props;
  const { colors } = useTheme();

  return (
    <HeroCard testID="pay-hero">
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text variant="headline">Wallet balance</Text>
          <IconButton
            icon={hidden ? EyeOff : Eye}
            variant="plain"
            color="textSecondary"
            accessibilityLabel={hidden ? 'Show balances' : 'Hide balances'}
            onPress={onToggleHidden}
            style={styles.eye}
          />
        </View>
        <Text variant="caption" color="textSecondary">
          {currencyName}
        </Text>
        {loading ? (
          <View accessible accessibilityLabel="Loading balance" accessibilityState={{ busy: true }} style={styles.figure}>
            <Skeleton width={190} height={32} radius={radii.headerButton} />
          </View>
        ) : (
          <Text
            variant="display"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
            style={styles.figure}
            accessibilityLabel={hidden ? 'Wallet balance hidden' : `Wallet balance ${balance ?? 'unavailable'}`}
          >
            {hidden ? MASK : (balance ?? UNKNOWN)}
          </Text>
        )}
        {available !== null && !loading ? (
          <InfoLine text={`${hidden ? MASK_SHORT : available} available to use. The rest is on hold.`} />
        ) : null}
      </View>

      <View style={[styles.split, { borderTopColor: colors.border }]}>
        <Half label="In US dollars" value={inUsd === null ? UNKNOWN : `≈ ${hidden ? MASK_SHORT : inUsd}`} loading={loading} />
        <View style={[styles.rule, { backgroundColor: colors.border }]} />
        <Half label="1 US dollar" value={usdRate ?? UNKNOWN} loading={loading} />
      </View>
    </HeroCard>
  );
}

function Half({ label, value, loading }: { label: string; value: string; loading: boolean }) {
  return (
    <View style={styles.half} accessible accessibilityLabel={`${label}, ${loading ? 'loading' : value}`}>
      <Text variant="caption" color="textSecondary" importantForAccessibility="no">
        {label}
      </Text>
      {loading ? (
        <Skeleton width={88} height={20} />
      ) : (
        <Text variant="figure" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} importantForAccessibility="no">
          {value}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: layout.heroPadding },
  titleRow: { flexDirection: 'row', alignItems: 'center', minHeight: 36, gap: spacing.xs },
  // Drawn inline, hit at 44: the vertical overlap with the row is margin, not hit area
  eye: { marginVertical: -8 },
  figure: { marginTop: spacing.xs, marginBottom: spacing.xs },
  split: { flexDirection: 'row', borderTopWidth: layout.hairline },
  half: { flex: 1, minWidth: 0, paddingHorizontal: layout.heroPadding, paddingVertical: layout.cardPadding, gap: 2 },
  rule: { width: layout.hairline, marginVertical: layout.cardPadding },
});
