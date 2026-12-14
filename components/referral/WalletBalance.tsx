import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, spacing } from '@/constants/layout';
import { HeroCard } from '@/components/ui/HeroCard';
import { IconButton } from '@/components/ui/IconButton';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import type { ReferralSummary } from './api';
import { HIDDEN_FIGURE, UNKNOWN_FIGURE, formatMoney, spokenMoney } from './money';

export interface WalletBalanceProps {
  /** Undefined until the first answer: a skeleton while loading, an en dash if it failed. Never 0. */
  summary: ReferralSummary | undefined;
  loading: boolean;
  hidden: boolean;
  onToggleHidden: () => void;
  /** The last figures are on screen but the refresh failed: they are dimmed. */
  stale: boolean;
}

/** The screen's one gold-bordered card: what can be withdrawn, over what has been earned and what is still pending. */
export function WalletBalance({ summary, loading, hidden, onToggleHidden, stale }: WalletBalanceProps) {
  const { colors } = useTheme();
  const show = (money: ReferralSummary['available'] | undefined): string =>
    hidden ? HIDDEN_FIGURE : money && summary ? formatMoney(money, summary.amountDecimals) : UNKNOWN_FIGURE;
  const spoken = (label: string, money: ReferralSummary['available'] | undefined): string =>
    hidden ? `${label}, hidden` : `${label}, ${money && summary ? spokenMoney(money, summary.amountDecimals) : 'not available'}`;

  return (
    <HeroCard testID="referral-wallet-balance" style={stale ? styles.stale : undefined}>
      <View style={styles.top}>
        <View style={styles.titleRow}>
          <Text variant="headline">Available to withdraw</Text>
          <IconButton
            icon={hidden ? EyeOff : Eye}
            variant="plain"
            color="textSecondary"
            accessibilityLabel={hidden ? 'Show balances' : 'Hide balances'}
            onPress={onToggleHidden}
            style={styles.eye}
          />
        </View>
        {loading ? (
          <Skeleton width={180} height={32} radius={6} style={styles.skeletonFigure} />
        ) : (
          <Text
            variant="display"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
            accessibilityLabel={spoken('Available to withdraw', summary?.available)}
          >
            {show(summary?.available)}
          </Text>
        )}
      </View>
      <View style={[styles.halves, { borderTopColor: colors.border }]}>
        <Half
          label="Total earned"
          caption="All your commissions"
          value={loading ? null : show(summary?.totalEarned)}
          spoken={spoken('Total earned', summary?.totalEarned)}
          loading={loading}
          divider={false}
        />
        <Half
          label="Pending"
          caption="Not available yet"
          value={loading ? null : show(summary?.pending)}
          spoken={spoken('Pending', summary?.pending)}
          loading={loading}
          divider
        />
      </View>
    </HeroCard>
  );
}

interface HalfProps {
  label: string;
  caption: string;
  value: string | null;
  spoken: string;
  loading: boolean;
  divider: boolean;
}

function Half({ label, caption, value, spoken, loading, divider }: HalfProps) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${spoken}. ${caption}`}
      style={[styles.half, divider ? { borderLeftColor: colors.border, borderLeftWidth: layout.hairline } : null]}
    >
      <Text variant="bodyStrong" importantForAccessibility="no">
        {label}
      </Text>
      {loading ? (
        <Skeleton width={80} height={15} radius={4} style={styles.skeletonSmall} />
      ) : (
        <Text variant="figure" color="primaryLight" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} importantForAccessibility="no">
          {value ?? UNKNOWN_FIGURE}
        </Text>
      )}
      {loading ? null : (
        <Text variant="caption" color="textSecondary" importantForAccessibility="no">
          {caption}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stale: { opacity: 0.6 },
  top: { padding: layout.heroPadding, gap: spacing.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  // The 44 pt hit area overlaps the row, so the icon sits snug against the title
  eye: { marginVertical: -12, marginLeft: -4 },
  halves: { flexDirection: 'row', borderTopWidth: layout.hairline },
  half: { flex: 1, minWidth: 0, gap: 2, padding: layout.heroPadding },
  skeletonFigure: { marginVertical: 3 },
  skeletonSmall: { marginVertical: 2 },
});
