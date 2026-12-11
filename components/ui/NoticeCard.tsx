import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export interface NoticeCardProps {
  icon: LucideIcon;
  title: string;
  body: string;
  /** Adds the chevron and makes the card tappable. */
  onPress?: () => void;
  testID?: string;
}

/** For security notices, KYC prompts and feature restrictions. */
export function NoticeCard({ icon: Icon, title, body, onPress, testID }: NoticeCardProps) {
  const { colors } = useTheme();

  const content = (
    <>
      <View style={[styles.well, { backgroundColor: colors.surfaceLight }]}>
        <Icon size={18} color={colors.tint} strokeWidth={1.75} />
      </View>
      <View style={styles.copy}>
        <Text variant="headline">{title}</Text>
        <Text variant="caption" color="textSecondary">
          {body}
        </Text>
      </View>
      {onPress ? <ChevronRight size={18} color={colors.textSecondary} strokeWidth={1.75} /> : null}
    </>
  );

  const surface = { backgroundColor: colors.surface, borderColor: colors.border };

  if (!onPress) {
    return (
      <View testID={testID} accessible accessibilityLabel={`${title}. ${body}`} style={[styles.card, surface]}>
        {content}
      </View>
    );
  }

  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={`${title}. ${body}`}
      onPress={onPress}
      contentStyle={[styles.card, surface]}
    >
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: layout.cardPadding,
    borderRadius: radii.card,
    borderWidth: layout.hairline,
  },
  well: { width: 36, height: 36, borderRadius: radii.full, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, gap: 2 },
});
