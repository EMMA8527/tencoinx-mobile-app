import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { QrCode } from '@/components/ui/QrCode';
import { Text } from '@/components/ui/Text';
import { spacing } from '@/constants/layout';
import type { Invitation } from './shareLinks';

const QR_SIZE = 232;

export interface QrSheetProps {
  visible: boolean;
  onClose: () => void;
  invitation: Invitation;
}

/** The personal link as a QR code, for a friend standing next to you. Drawn on the phone; nothing is sent anywhere. */
export function QrSheet({ visible, onClose, invitation }: QrSheetProps) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title="Scan to join" contentStyle={styles.content}>
      <View style={styles.code}>
        <QrCode value={invitation.link} size={QR_SIZE} accessibilityLabel={`QR code for your referral link, code ${Array.from(invitation.code).join(' ')}`} />
      </View>
      <Text variant="bodyStrong" align="center" accessibilityLabel={`Referral code ${Array.from(invitation.code).join(' ')}`}>
        {invitation.code}
      </Text>
      <Text variant="body" color="textSecondary" align="center">
        Your friend scans this with their camera to open your link.
      </Text>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md, alignItems: 'stretch', paddingBottom: spacing.lg },
  code: { alignItems: 'center', paddingVertical: spacing.sm },
});
