import React, { useMemo } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AtSign, Clock, Mail, MessageCircle, Phone, ShieldAlert, type LucideIcon } from 'lucide-react-native';
import { CONTACT_INFO } from '@/constants/contact-info';
import { spacing } from '@/constants/layout';
import { Card } from '@/components/ui/Card';
import { CopyField } from '@/components/ui/CopyField';
import { InfoLine } from '@/components/ui/InfoLine';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { Text } from '@/components/ui/Text';
import { showToast } from '@/components/ui/Toast';
import { buildSupportChannels, cleanReference, type SupportChannelKey } from '@/components/settings/supportChannels';

const CHANNEL_ICONS: Record<SupportChannelKey, LucideIcon> = {
  email: Mail,
  whatsapp: MessageCircle,
  phone: Phone,
  x: AtSign,
};

export default function ContactSupportScreen() {
  const router = useRouter();
  // `txRef` comes from the transaction screens. It reaches links and messages, so it is checked first.
  const { txRef } = useLocalSearchParams<{ txRef?: string | string[] }>();
  const reference = cleanReference(txRef);
  const channels = useMemo(() => buildSupportChannels(CONTACT_INFO, reference), [reference]);
  const hours = CONTACT_INFO.supportHours.trim();

  const open = (title: string, url: string) => {
    Linking.openURL(url).catch(() => showToast(`Couldn't open ${title} on this phone.`, { tone: 'error' }));
  };

  return (
    <Screen header={<ScreenBar title="Contact support" onBack={() => router.back()} />}>
      <View style={styles.stack}>
        {reference ? (
          <Card style={styles.reference}>
            <Text variant="headline">About this transaction</Text>
            <CopyField value={reference} copyLabel="Copy transaction reference" copiedMessage="Reference copied" testID="support-reference" />
            <Text variant="caption" color="textSecondary">
              Quote this reference when you contact us. The email and WhatsApp messages below already include it.
            </Text>
          </Card>
        ) : null}

        {channels.length > 0 ? (
          <ListGroup header="Reach us">
            {channels.map((channel) => (
              <ListRow
                key={channel.key}
                icon={CHANNEL_ICONS[channel.key]}
                title={channel.title}
                subtitle={channel.detail}
                onPress={() => open(channel.title, channel.url)}
                accessibilityLabel={`${channel.title}, ${channel.detail}`}
                testID={`support-${channel.key}`}
              />
            ))}
          </ListGroup>
        ) : (
          <InfoLine text="Support contact details aren't available right now. Try again later." tone="warning" />
        )}

        <View style={styles.notes}>
          {hours ? <InfoLine icon={Clock} text={`Support hours: ${hours}`} /> : null}
          <InfoLine icon={ShieldAlert} text="We will never ask for your PIN, password or verification codes." />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.xl },
  reference: { gap: spacing.md, padding: spacing.lg },
  notes: { gap: spacing.sm },
});
