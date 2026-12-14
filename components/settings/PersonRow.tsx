import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, spacing } from '@/constants/layout';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { PressableScale } from '@/components/ui/PressableScale';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';

export interface PersonRowProps {
  /** `null` while the profile is loading. */
  person: { fullName: string; username: string | null; imageUri: string | null } | null;
  onPress: () => void;
}

/** The first thing on Settings: who is signed in, and the way into the profile. */
export function PersonRow({ person, onPress }: PersonRowProps) {
  const { colors } = useTheme();

  if (person === null) {
    return (
      <Card testID="settings-person-loading" accessible accessibilityLabel="Loading your profile" accessibilityState={{ busy: true }}>
        <View style={styles.row}>
          <Skeleton width={56} height={56} radius={28} />
          <View style={styles.copy}>
            <Skeleton width="55%" height={15} radius={4} />
            <Skeleton width="35%" height={11} radius={4} />
          </View>
        </View>
      </Card>
    );
  }

  const handle = person.username ? `@${person.username}` : null;
  return (
    <Card>
      <PressableScale
        testID="settings-person"
        accessibilityLabel={[person.fullName, handle, 'Personal details, password, PIN and devices'].filter(Boolean).join(', ')}
        onPress={onPress}
        contentStyle={styles.row}
      >
        <Avatar name={person.fullName} imageUri={person.imageUri} size="lg" decorative />
        <View style={styles.copy}>
          <Text variant="headline" numberOfLines={1} importantForAccessibility="no">
            {person.fullName}
          </Text>
          {handle ? (
            <Text variant="caption" color="textSecondary" numberOfLines={1} importantForAccessibility="no">
              {handle}
            </Text>
          ) : null}
          <Text variant="caption" color="textSecondary" numberOfLines={1} importantForAccessibility="no">
            Personal details, password, PIN and devices
          </Text>
        </View>
        <ChevronRight size={18} color={colors.textSecondary} strokeWidth={1.75} />
      </PressableScale>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 72, padding: layout.cardPadding },
  copy: { flex: 1, minWidth: 0, gap: 2 },
});
