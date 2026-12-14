import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Coins, Copy, Snowflake, Upload } from 'lucide-react-native';
import { layout } from '@/constants/layout';
import { ActionTile } from '@/components/ui/ActionTile';
import { showToast } from '@/components/ui/Toast';
import { actionAvailability, type ActionContext, type CardAction } from './cardRules';
import { explainNotAvailable } from './cardFlows';

export interface CardActionsProps {
  context: ActionContext;
  /** A freeze or an unfreeze is on its way: the tile ignores presses until the server answers. */
  freezing: boolean;
  onToggleFreeze: () => void;
}

/** Fund, Withdraw, Freeze (Unfreeze on a frozen card) and Copy. A tile that is off still answers a press with its reason. */
export function CardActions({ context, freezing, onToggleFreeze }: CardActionsProps) {
  const frozen = context.card.status === 'frozen';

  const tile = (action: CardAction, run: () => void) => {
    const availability = actionAvailability(action, context);
    // A freeze in flight blocks a second press, and says so
    const busy = action === 'freeze' && freezing;
    return {
      disabled: !availability.enabled || busy,
      onPress: () => {
        if (!availability.enabled) showToast(availability.reason);
        else if (!busy) run();
      },
    };
  };

  const fund = tile('fund', explainNotAvailable);
  const withdraw = tile('withdraw', explainNotAvailable);
  const freeze = tile('freeze', onToggleFreeze);
  const copy = tile('copy', explainNotAvailable);

  return (
    <View style={styles.row}>
      <ActionTile icon={Coins} label="Fund" testID="card-fund" {...fund} />
      <ActionTile icon={Upload} label="Withdraw" testID="card-withdraw" {...withdraw} />
      <ActionTile
        icon={Snowflake}
        label={frozen ? 'Unfreeze' : 'Freeze'}
        accessibilityHint={freezing ? 'Waiting for the server' : undefined}
        testID="card-freeze"
        {...freeze}
      />
      <ActionTile icon={Copy} label="Copy" accessibilityHint="Copies the card number after your PIN" testID="card-copy" {...copy} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: layout.rowGap },
});
