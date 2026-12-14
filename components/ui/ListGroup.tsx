import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, spacing } from '@/constants/layout';
import { Card } from './Card';
import { Text } from './Text';

export interface ListGroupProps {
  /** A small title above the card ("Security", "Preferences"). Sentence case. */
  header?: string;
  /** A helper line under the card, in `caption`. */
  footer?: string;
  /**
   * Left inset of the hairlines between rows. 56 lines up after a 32 pt icon well (12 padding + 32 + 12 gap).
   * Use 12 for rows without an icon, 0 for edge to edge.
   */
  separatorInset?: number;
  /** The rows. Direct children only: a fragment counts as one row. `null` and `false` are skipped. */
  children: React.ReactNode;
  testID?: string;
}

const ICON_INSET = layout.cardPadding + 32 + spacing.md;

/** A `surface` card holding rows, with hairlines between them inset to the text. Use one group per topic. */
export function ListGroup({ header, footer, separatorInset = ICON_INSET, children, testID }: ListGroupProps) {
  const { colors } = useTheme();
  const rows = React.Children.toArray(children);

  return (
    <View testID={testID}>
      {header ? (
        <Text variant="bodyStrong" color="textSecondary" accessibilityRole="header" style={styles.header}>
          {header}
        </Text>
      ) : null}
      <Card>
        {rows.map((row, index) => (
          // toArray gives every child a stable key
          <React.Fragment key={React.isValidElement(row) ? row.key : index}>
            {index > 0 ? (
              <View style={[styles.rule, { marginLeft: separatorInset, backgroundColor: colors.border }]} />
            ) : null}
            {row}
          </React.Fragment>
        ))}
      </Card>
      {footer ? (
        <Text variant="caption" color="textSecondary" style={styles.footer}>
          {footer}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: spacing.sm, paddingHorizontal: spacing.xs },
  footer: { marginTop: spacing.sm, paddingHorizontal: spacing.xs },
  rule: { height: layout.hairline },
});
