import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { FilterChip } from '@/components/ui/FilterChip';
import { Text } from '@/components/ui/Text';
import { spacing } from '@/constants/layout';
import { activeFilterCount, PERIOD_OPTIONS, statusOptions, typeOptions, type Filters } from './filters';
import type { TxKind } from './types';

export interface FilterSheetProps {
  visible: boolean;
  kind: TxKind;
  filters: Filters;
  onClose: () => void;
  /** Called with the chosen filters when "Show results" is pressed. The server does the filtering. */
  onApply: (filters: Filters) => void;
}

/** Type, status and date, as the chosen tab's endpoint supports them. Nothing changes until "Show results". */
export function FilterSheet({ visible, kind, filters, onClose, onApply }: FilterSheetProps) {
  const [draft, setDraft] = useState<Filters>(filters);

  // Every opening starts from the filters in force, not from what was left half chosen
  useEffect(() => {
    if (visible) setDraft(filters);
  }, [visible, filters]);

  const apply = (): void => {
    onApply(draft);
    onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Filter transactions"
      testID="filter-sheet"
      footer={
        <View style={styles.actions}>
          <Button label="Show results" onPress={apply} testID="filter-apply" />
          {activeFilterCount(draft) > 0 ? (
            <Button
              label="Reset filters"
              variant="text"
              fullWidth
              onPress={() => setDraft({ ...draft, type: null, status: null, period: 'all' })}
              testID="filter-reset"
            />
          ) : null}
        </View>
      }
    >
      <View style={styles.body}>
        <Group label="Type">
          {typeOptions(kind).map((option) => (
            <FilterChip
              key={option.label}
              label={option.label}
              role="radio"
              selected={draft.type === option.value}
              onPress={() => setDraft({ ...draft, type: option.value })}
            />
          ))}
        </Group>
        <Group label="Status">
          {statusOptions(kind).map((option) => (
            <FilterChip
              key={option.label}
              label={option.label}
              role="radio"
              selected={draft.status === option.value}
              onPress={() => setDraft({ ...draft, status: option.value })}
            />
          ))}
        </Group>
        <Group label="Date">
          {PERIOD_OPTIONS.map((option) => (
            <FilterChip
              key={option.value}
              label={option.label}
              role="radio"
              selected={draft.period === option.value}
              onPress={() => setDraft({ ...draft, period: option.value })}
            />
          ))}
        </Group>
      </View>
    </BottomSheet>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      <Text variant="bodyStrong" color="textSecondary" accessibilityRole="header">
        {label}
      </Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.chips}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.xl, paddingBottom: spacing.sm },
  group: { gap: spacing.sm },
  // Chips are drawn 32 tall and hit at 44, so rows sit 12 apart for their hit areas never to overlap
  chips: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.sm, rowGap: spacing.md },
  actions: { gap: spacing.xs },
});
