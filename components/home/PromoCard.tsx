import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Check, ChevronRight, Shield } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';

export interface PromoCardProps {
  onPress: () => void;
}

/** The screen's one promo card: copy on the left, a gold shield on the right (no wider than 28% of the card). */
export function PromoCard({ onPress }: PromoCardProps) {
  const { colors } = useTheme();
  return (
    <PressableScale
      accessibilityLabel="Trade smarter. Grow your assets securely. Open the market"
      onPress={onPress}
      contentStyle={[styles.card, { backgroundColor: colors.surfaceLight, borderColor: colors.border }]}
    >
      <View style={styles.copy}>
        <Text variant="headline">Trade smarter.</Text>
        <Text variant="headline">Grow your assets securely.</Text>
        <Text variant="caption" color="textSecondary" style={styles.body}>
          Advanced tools, real-time data and bank-grade security.
        </Text>
      </View>
      <View style={styles.art}>
        <View style={[styles.halo, { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }]} />
        {/* Gold fill with an onPrimary check: the one place illustration is allowed (DESIGN.md section 8) */}
        <Shield size={46} color={colors.primary} fill={colors.primary} strokeWidth={1.5} />
        <View style={styles.check}>
          <Check size={22} color={colors.onPrimary} strokeWidth={3} />
        </View>
      </View>
      <ChevronRight size={20} color={colors.textSecondary} strokeWidth={1.75} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: layout.cardPadding,
    paddingLeft: spacing.lg,
    paddingRight: layout.cardPadding,
    borderRadius: radii.card,
    borderWidth: layout.hairline,
    overflow: 'hidden',
  },
  copy: { flex: 1, gap: 2 },
  body: { marginTop: 6 },
  art: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center' },
  check: { position: 'absolute' },
  halo: { position: 'absolute', width: 72, height: 72, borderRadius: radii.full, borderWidth: layout.hairline },
});
