import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { layout } from '@/constants/layout';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';

export function SignUpLink({ disabled }: { disabled: boolean }) {
  const router = useRouter();
  return (
    <View style={styles.row}>
      <Text color="textSecondary">New to TENCOINX?</Text>
      <Button label="Create account" variant="text" onPress={() => router.push('/auth/signup')} disabled={disabled} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: layout.touchTarget },
});
