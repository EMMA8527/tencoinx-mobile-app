import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { spacing } from '@/constants/layout';
import { Brand } from './SignupBrand';

/** The top of every sign-up state: a round back button, the brand, the title and one line under it. */
export function SignupTop({ onBack }: { onBack: () => void }) {
  return (
    <>
      <View style={styles.top}>
        <IconButton
          icon={ArrowLeft}
          shape="round"
          accessibilityLabel="Go back"
          onPress={onBack}
          style={styles.back}
          testID="signup-back"
        />
        <Brand />
      </View>
      <View style={styles.head}>
        <Text variant="display" align="center" accessibilityRole="header">
          Create your account
        </Text>
        <Text color="textSecondary" align="center">
          Join TENCOINX and enjoy secure crypto and fiat services across Africa.
        </Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center', paddingTop: spacing.sm },
  // The drawn circle, not its 44 pt target, lines up with the fields
  back: { position: 'absolute', left: -spacing.xs, top: spacing.xs, zIndex: 1 },
  head: { gap: spacing.xs, paddingHorizontal: spacing.sm, paddingBottom: spacing.xs },
});
