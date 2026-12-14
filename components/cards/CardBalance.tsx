import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Eye, EyeOff, ShieldCheck, Snowflake, Wallet, CalendarDays, Clock } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, spacing } from '@/constants/layout';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { IconWell } from '@/components/ui/IconWell';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusChip } from '@/components/ui/StatusChip';
import { Text } from '@/components/ui/Text';
import { cardStatusWords } from './cardRules';
import { formatLimit, formatMoney } from './cardFormat';
import type { CardFigures, CardStatus } from './types';

const HIDDEN = '••••';
const UNKNOWN = '–';

export interface CardBalanceProps {
  figures: CardFigures | undefined;
  loading: boolean;
  /** The figures request failed: the balance shows a dash and an inline Retry, the rest of the screen stays. */
  failed: boolean;
  onRetry: () => void;
  status: CardStatus;
}

/** The card's USD balance with the eye that hides every balance in the app, then its limits and status. */
export function CardBalance({ figures, loading, failed, onRetry, status }: CardBalanceProps) {
  const { balanceVisible, toggleBalanceVisible } = useTheme();
  const shown = figures ? formatMoney(figures.balance) : null;
  const balance = balanceVisible ? (shown ?? UNKNOWN) : HIDDEN;

  return (
    <Card>
      <View style={styles.top}>
        <IconWell icon={Wallet} tone="gold" size="lg" />
        <View
          style={styles.copy}
          accessible
          accessibilityLabel={`Card balance, US dollars, ${loading ? 'loading' : balanceVisible ? (shown ?? 'not available') : 'hidden'}`}
        >
          <Text variant="caption" color="textSecondary" importantForAccessibility="no">
            Card balance (USD)
          </Text>
          {loading ? (
            <Skeleton width={120} height={24} radius={6} />
          ) : (
            <Text variant="title" tabular numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} importantForAccessibility="no">
              {balance}
            </Text>
          )}
        </View>
        {failed ? (
          <Button label="Retry" variant="text" onPress={onRetry} accessibilityLabel="Retry loading the card balance" />
        ) : (
          <IconButton
            icon={balanceVisible ? Eye : EyeOff}
            variant="plain"
            color="textSecondary"
            accessibilityLabel={balanceVisible ? 'Hide balances' : 'Show balances'}
            onPress={toggleBalanceVisible}
            testID="card-balance-eye"
          />
        )}
      </View>
      <LimitsStrip figures={figures} loading={loading} status={status} />
    </Card>
  );
}

interface LimitsStripProps {
  figures: CardFigures | undefined;
  loading: boolean;
  status: CardStatus;
}

/**
 * The strip under the balance: two limits and the card's status. It is laid out like the kit's StatStrip, but the
 * status cell holds a chip ("Active", "Frozen") as the design draws it, which the kit's text-only cells cannot.
 */
function LimitsStrip({ figures, loading, status }: LimitsStripProps) {
  const { colors } = useTheme();
  const words = cardStatusWords(status);
  const cells = [
    { label: 'Daily limit', value: figures ? formatLimit(figures.dailyLimit) : null, icon: Clock },
    { label: 'Monthly limit', value: figures ? formatLimit(figures.monthlyLimit) : null, icon: CalendarDays },
  ];
  const StatusIcon = status === 'frozen' ? Snowflake : ShieldCheck;

  return (
    <View
      accessibilityRole="summary"
      accessibilityLabel="Card limits and status"
      accessibilityState={{ busy: loading }}
      style={[styles.strip, { borderTopColor: colors.border, borderTopWidth: layout.hairline }]}
    >
      {cells.map(({ label, value, icon: Icon }) => (
        <View
          key={label}
          accessible
          accessibilityLabel={loading ? `${label}, loading` : `${label}, ${value ?? 'not available'}`}
          style={[styles.cell, { borderRightColor: colors.border, borderRightWidth: layout.hairline }]}
        >
          <Icon size={16} color={colors.textSecondary} strokeWidth={1.75} />
          {loading ? (
            <Skeleton width={56} height={15} radius={4} />
          ) : (
            <Text variant="figure" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} importantForAccessibility="no">
              {value ?? UNKNOWN}
            </Text>
          )}
          <Text variant="caption" color="textSecondary" numberOfLines={2} importantForAccessibility="no">
            {label}
          </Text>
        </View>
      ))}
      <View accessible accessibilityLabel={`Card status, ${words.label}`} style={styles.cell}>
        <StatusIcon size={16} color={colors.textSecondary} strokeWidth={1.75} />
        <View style={styles.chip} importantForAccessibility="no-hide-descendants">
          <StatusChip label={words.label} tone={words.tone} />
        </View>
        <Text variant="caption" color="textSecondary" importantForAccessibility="no">
          Card status
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', paddingVertical: layout.cardPadding },
  cell: { flex: 1, minWidth: 0, gap: 2, paddingLeft: layout.cardPadding, paddingRight: spacing.sm },
  chip: { alignSelf: 'flex-start', marginVertical: 2 },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: layout.cardPadding },
  copy: { flex: 1, minWidth: 0, gap: 2 },
});
