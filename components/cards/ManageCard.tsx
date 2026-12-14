import React from 'react';
import { StyleSheet, View } from 'react-native';
import { CreditCard, KeyRound, ShieldCheck, SlidersHorizontal, type LucideIcon } from 'lucide-react-native';
import { spacing } from '@/constants/layout';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { showToast } from '@/components/ui/Toast';
import { explainNotAvailable } from './cardFlows';
import { manageAvailability, type ManageItem } from './cardRules';
import type { CardKind } from './types';

interface ManageRow {
  item: ManageItem;
  icon: LucideIcon;
  title: string;
  subtitle: string;
}

const ROWS: readonly ManageRow[] = [
  { item: 'details', icon: CreditCard, title: 'Card details', subtitle: 'Number, CVV and expiry. Needs your PIN.' },
  { item: 'pin', icon: KeyRound, title: 'Card PIN', subtitle: 'Set or change your card PIN.' },
  { item: 'limits', icon: SlidersHorizontal, title: 'Spending limits', subtitle: 'Set daily and monthly limits.' },
  { item: 'security', icon: ShieldCheck, title: 'Security', subtitle: 'Lock the card, report it or replace it.' },
];

export interface ManageCardProps {
  kind: CardKind;
  offline: boolean;
}

/** All four rows always show, so the list never jumps between cards; a row that is off says why. */
export function ManageCard({ kind, offline }: ManageCardProps) {
  return (
    <View style={styles.wrap}>
      <SectionHeader title="Manage card" />
      <ListGroup>
        {ROWS.map(({ item, icon, title, subtitle }) => {
          const availability = manageAvailability(item, { kind, offline });
          return availability.enabled ? (
            <ListRow key={item} icon={icon} title={title} subtitle={subtitle} onPress={explainNotAvailable} testID={`card-manage-${item}`} />
          ) : (
            <ListRow
              key={item}
              icon={icon}
              title={title}
              disabled
              disabledReason={availability.reason}
              onPressDisabled={() => showToast(availability.reason)}
              testID={`card-manage-${item}`}
            />
          );
        })}
      </ListGroup>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
});
