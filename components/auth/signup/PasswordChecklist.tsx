import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Check, Circle } from 'lucide-react-native';
import { Text } from '@/components/ui/Text';
import { spacing } from '@/constants/layout';
import { useTheme } from '@/contexts/ThemeContext';
import { passwordRules } from './signupForm';

/** The server's password rule as a live checklist. The mark changes shape as well as colour. */
export function PasswordChecklist({ password }: { password: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      {passwordRules(password).map((rule) => (
        <View
          key={rule.id}
          accessible
          accessibilityLabel={`${rule.label}, ${rule.met ? 'done' : 'not yet'}`}
          style={styles.rule}
        >
          {rule.met ? (
            <Check size={14} color={colors.success} strokeWidth={2.5} />
          ) : (
            <Circle size={14} color={colors.textSecondary} strokeWidth={1.75} />
          )}
          <Text variant="caption" color={rule.met ? 'success' : 'textSecondary'}>
            {rule.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.lg, rowGap: spacing.xs },
  rule: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
