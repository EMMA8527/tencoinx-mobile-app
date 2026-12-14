import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { QuickSendContact } from '@/types/general';
import { layout, spacing } from '@/constants/layout';
import { Avatar } from '@/components/ui/Avatar';
import { PressableScale } from '@/components/ui/PressableScale';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Text } from '@/components/ui/Text';

export interface QuickSendProps {
  contacts: readonly QuickSendContact[];
  /** The username as the server sends it ("@tunde"), or undefined when the member has none. */
  onSend: (username?: string) => void;
}

/** People this wallet recently sent to or received from. Render it only when there is at least one. */
export function QuickSend({ contacts, onSend }: QuickSendProps) {
  return (
    <View>
      <SectionHeader title="Send again" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.row}>
        {contacts.map((contact) => {
          const name = contact.name || contact.username || 'Member';
          return (
            <PressableScale
              key={contact.id}
              accessibilityLabel={`Send money to ${name}${contact.username ? `, ${contact.username}` : ''}`}
              onPress={() => onSend(contact.username ?? undefined)}
              contentStyle={styles.person}
            >
              <Avatar
                name={name}
                // Older profiles hold an emoji here, which is not a picture
                imageUri={contact.avatar?.startsWith('https://') ? contact.avatar : null}
                decorative
              />
              <Text variant="bodyStrong" numberOfLines={1} align="center">
                {name}
              </Text>
              {contact.username && contact.username !== name ? (
                <Text variant="caption" color="textSecondary" numberOfLines={1} align="center">
                  {contact.username}
                </Text>
              ) : null}
            </PressableScale>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Edge to edge, so a cut-off face shows there are more
  bleed: { marginHorizontal: -layout.screenPadding },
  row: { paddingHorizontal: layout.screenPadding, gap: spacing.sm },
  person: { width: 76, alignItems: 'center', gap: 2, paddingVertical: spacing.xs },
});
