import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronRight, ShieldCheck } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';

export interface PromoCardProps {
  onPress: () => void;
}

/** The screen's one promo card: copy on the left, a gold shield on the right (no wider than 40% of the card). */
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
          Advanced tools • Real-time data • Bank-grade security
        </Text>
      </View>
      <View style={styles.art}>
        <View style={[styles.halo, { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }]} />
        <ShieldCheck size={44} color={colors.tint} strokeWidth={1.5} />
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
    paddingVertical: 16,
    paddingLeft: 16,
    paddingRight: 12,
    borderRadius: radii.card,
    borderWidth: layout.hairline,
    overflow: 'hidden',
  },
  copy: { flex: 1, gap: 2 },
  body: { marginTop: 6 },
  art: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: 72, height: 72, borderRadius: radii.full, borderWidth: layout.hairline },
});
