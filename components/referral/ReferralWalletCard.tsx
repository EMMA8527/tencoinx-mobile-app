import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronRight, Wallet } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, spacing } from '@/constants/layout';
import { HeroCard } from '@/components/ui/HeroCard';
import { IconWell } from '@/components/ui/IconWell';
import { PressableScale } from '@/components/ui/PressableScale';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import type { Money } from './api';
import { HIDDEN_FIGURE, UNKNOWN_FIGURE, formatMoney, spokenMoney } from './money';

export type ReferralWalletCardState =
  | { readonly kind: 'loading' }
  /** The balance is unknown: an en dash, never 0. The card still opens the wallet, which has the Retry. */
  | { readonly kind: 'unknown' }
  | { readonly kind: 'ready'; readonly available: Money; readonly decimals: number; readonly isZero: boolean };

export interface ReferralWalletCardProps {
  state: ReferralWalletCardState;
  /** The app-wide hide-balances setting. */
  hidden: boolean;
  onPress: () => void;
}

/** The screen's one gold-bordered card: what can be withdrawn. The whole card opens the wallet, where Withdraw lives. */
export function ReferralWalletCard({ state, hidden, onPress }: ReferralWalletCardProps) {
  const { colors } = useTheme();
  const ready = state.kind === 'ready' ? state : null;
  const subtitle = ready?.isZero ? 'Nothing to withdraw yet' : 'Available to withdraw';
  const figure = hidden ? HIDDEN_FIGURE : ready ? formatMoney(ready.available, ready.decimals) : UNKNOWN_FIGURE;
  const spoken = hidden
    ? 'Referral wallet, balance hidden'
    : ready
      ? `Referral wallet, ${ready.isZero ? 'nothing to withdraw yet' : `available to withdraw, ${spokenMoney(ready.available, ready.decimals)}`}`
      : state.kind === 'loading'
        ? 'Referral wallet, loading'
        : 'Referral wallet, balance not available';

  return (
    <HeroCard>
      <PressableScale accessibilityLabel={spoken} onPress={onPress} contentStyle={styles.row}>
        <IconWell icon={Wallet} tone="gold" size="lg" />
        <View style={styles.copy} importantForAccessibility="no-hide-descendants">
          <Text variant="headline">Referral wallet</Text>
          <Text variant="caption" color="textSecondary">
            {subtitle}
          </Text>
        </View>
        {state.kind === 'loading' ? (
          <Skeleton width={96} height={20} radius={4} />
        ) : (
          <Text
            variant="title"
            color={ready?.isZero || !ready ? 'textSecondary' : 'primaryLight'}
            tabular
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            style={styles.amount}
            importantForAccessibility="no"
          >
            {figure}
          </Text>
        )}
        <ChevronRight size={18} color={colors.textSecondary} strokeWidth={1.75} />
      </PressableScale>
    </HeroCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 64,
    paddingHorizontal: layout.cardPadding,
    paddingVertical: spacing.md,
  },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  amount: { flexShrink: 1, maxWidth: '45%', textAlign: 'right' },
});
