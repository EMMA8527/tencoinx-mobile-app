import React, { useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Download, Minus, Plus, Send, type LucideIcon } from 'lucide-react-native';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { useToast } from '@/hooks/useToast';
import { layout } from '@/constants/layout';
import type { PlatformFeature } from '@/types/platform';
import { ActionTile } from '@/components/ui/ActionTile';

export type TradeActionKey = 'buy' | 'sell' | 'send' | 'receive';

interface TradeActionDef {
  key: TradeActionKey;
  label: string;
  icon: LucideIcon;
  path: string;
  /** The platform and account switch that governs it (`useFeatureAccess`). */
  feature: PlatformFeature;
  /** Whether the action only makes sense for a coin the customer holds. */
  needsHolding: boolean;
}

const ACTIONS: readonly TradeActionDef[] = [
  { key: 'buy', label: 'Buy', icon: Plus, path: '/crypto/buy', feature: 'tradingEnabled', needsHolding: false },
  { key: 'sell', label: 'Sell', icon: Minus, path: '/crypto/sell', feature: 'tradingEnabled', needsHolding: true },
  { key: 'send', label: 'Send', icon: Send, path: '/crypto/send', feature: 'cryptoWithdrawalsEnabled', needsHolding: true },
  { key: 'receive', label: 'Receive', icon: Download, path: '/crypto/receive', feature: 'cryptoDepositsEnabled', needsHolding: false },
];

export interface TradeActionsOptions {
  /** The coin the actions are for (Buy, Sell and Send open with it chosen). Omit on the Assets tab. */
  coin?: { symbol: string; name: string };
  /** Whether the customer holds the coin: `true` or `false`, `null` while that is not known yet. */
  holds?: boolean | null;
  offline: boolean;
}

export interface TradeAction extends Pick<TradeActionDef, 'key' | 'label' | 'icon'> {
  /** Why the action is unavailable right now, or `null` when it works. */
  reason: string | null;
}

/**
 * Buy, Sell, Send and Receive with their reasons. Each action respects the platform and account switches
 * (`useFeatureAccess`), the offline state and, on a coin screen, whether the coin is held.
 * `run` opens the flow, or says why it cannot in a toast: an unavailable action never goes quiet.
 */
export function useTradeActions({ coin, holds = null, offline }: TradeActionsOptions) {
  const router = useRouter();
  const toast = useToast();
  const { getRestriction } = useFeatureAccess();
  const symbol = coin?.symbol;
  const name = coin?.name;

  const actions = useMemo<TradeAction[]>(
    () =>
      ACTIONS.map(({ key, label, icon, feature, needsHolding }) => {
        let reason: string | null = null;
        if (offline) reason = "You're offline. Reconnect to use this.";
        else {
          reason = getRestriction(feature)?.message ?? null;
          if (reason === null && needsHolding && holds === false) reason = `You don't hold ${name ?? 'this coin'} yet.`;
        }
        return { key, label, icon, reason };
      }),
    [getRestriction, holds, name, offline],
  );

  const run = useCallback(
    (key: TradeActionKey) => {
      const action = actions.find((candidate) => candidate.key === key);
      const def = ACTIONS.find((candidate) => candidate.key === key);
      if (!action || !def) return;
      if (action.reason !== null) {
        toast(action.reason);
        return;
      }
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      // Receive picks its coin on its own screen; the others open with the coin chosen
      const query = symbol && key !== 'receive' ? `?coinId=${encodeURIComponent(symbol)}` : '';
      router.push(`${def.path}${query}` as never);
    },
    [actions, router, symbol, toast],
  );

  return { actions, run };
}

export interface TradeActionRowProps {
  actions: readonly TradeAction[];
  run: (key: TradeActionKey) => void;
  testIDPrefix?: string;
}

/** Four equal tiles, as on Home. A tile that cannot be used dims to 40% and explains itself when tapped. */
export function TradeActionRow({ actions, run, testIDPrefix = 'action' }: TradeActionRowProps) {
  return (
    <View style={styles.row}>
      {actions.map((action) => (
        <ActionTile
          key={action.key}
          testID={`${testIDPrefix}-${action.key}`}
          icon={action.icon}
          label={action.label}
          disabled={action.reason !== null}
          accessibilityHint={action.reason ?? undefined}
          onPress={() => run(action.key)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: layout.rowGap },
});
