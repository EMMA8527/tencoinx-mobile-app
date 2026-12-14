import React from 'react';
import { StyleSheet, View } from 'react-native';
import { CheckCircle2, ShieldCheck } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { radii } from '@/constants/layout';
import { Button } from '@/components/ui/Button';
import { ModalWindow } from '@/components/ui/ModalWindow';
import { Text } from '@/components/ui/Text';

export interface VerificationReminderModalProps {
  visible: boolean;
  onVerify: () => void;
  onDismiss: () => void;
}

const BENEFITS = ['Higher transaction limits', 'Enhanced account security', 'Full platform access'] as const;

/** Shown once per Home visit to members who have not started identity verification. */
export function VerificationReminderModal({ visible, onVerify, onDismiss }: VerificationReminderModalProps) {
  const { colors } = useTheme();

  return (
    <ModalWindow visible={visible} animationType="fade" transparent onRequestClose={onDismiss}>
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <View
          accessibilityViewIsModal
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={[styles.ring, { borderColor: colors.tint, backgroundColor: colors.primarySoft }]}>
            <ShieldCheck size={30} color={colors.tint} strokeWidth={1.75} />
          </View>
          <Text variant="title" align="center">
            Verify your identity
          </Text>
          <Text variant="body" color="textSecondary" align="center">
            Verification unlocks deposits, withdrawals, trading and referral rewards.
          </Text>
          <View style={styles.benefits}>
            {BENEFITS.map((benefit) => (
              <View key={benefit} style={styles.benefit}>
                <CheckCircle2 size={18} color={colors.success} strokeWidth={1.75} />
                <Text variant="body">{benefit}</Text>
              </View>
            ))}
          </View>
          <Button label="Verify now" onPress={onVerify} />
          <Button label="Later" variant="secondary" onPress={onDismiss} />
        </View>
      </View>
    </ModalWindow>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  card: { width: '100%', maxWidth: 420, borderRadius: radii.hero, borderWidth: 1, padding: 24, gap: 12 },
  ring: {
    width: 64,
    height: 64,
    borderRadius: radii.full,
    borderWidth: 1.5,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  benefits: { gap: 10, marginVertical: 8 },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
