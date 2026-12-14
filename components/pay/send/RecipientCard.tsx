import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { InfoLine } from '@/components/ui/InfoLine';
import { StatusChip } from '@/components/ui/StatusChip';
import { Text } from '@/components/ui/Text';
import { layout, spacing } from '@/constants/layout';
import type { Recipient } from './sendData';

/** "@tunde · Nigeria". */
export function recipientSubtitle({ username, countryName }: Recipient): string {
  return [username ? `@${username}` : null, countryName].filter((part) => part !== null).join(' · ');
}

/** Who the money goes to, as the server names them before paying (masked, D-020): enough to spot the wrong person. */
export function RecipientCard({ recipient, onChange }: { recipient: Recipient; onChange: () => void }) {
  const { displayName, avatar, isVerified, verifiedName } = recipient;
  const subtitle = recipientSubtitle(recipient);
  return (
    <Card style={styles.card} testID="send-recipient">
      <View style={styles.row}>
        <Avatar name={displayName} imageUri={avatar} size="md" decorative />
        <View style={styles.copy}>
          <Text variant="caption" color="textSecondary">
            Sending to
          </Text>
          <Text variant="headline">{displayName}</Text>
          {subtitle ? (
            <Text variant="caption" color="textSecondary">
              {subtitle}
            </Text>
          ) : null}
        </View>
        <Button label="Change" variant="text" accessibilityLabel="Change recipient" onPress={onChange} testID="send-change-recipient" />
      </View>
      {isVerified ? (
        <View style={styles.verified}>
          <StatusChip tone="success" label="Verified" />
          {verifiedName ? (
            <Text variant="caption" color="textSecondary" style={styles.idName}>
              Name on their ID: {verifiedName}
            </Text>
          ) : null}
        </View>
      ) : (
        <InfoLine tone="warning" text="This person hasn't verified their identity. Make sure you know them." />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: layout.cardPadding, gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  copy: { flex: 1, minWidth: 0, gap: spacing.xs / 2 },
  verified: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  idName: { flexShrink: 1 },
});
