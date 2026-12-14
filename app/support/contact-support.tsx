import React, { useMemo, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Activity, AtSign, Clock, LogOut, Mail, MessageCircle, MessageSquarePlus, MessagesSquare, Lock, Phone, ShieldAlert, type LucideIcon } from 'lucide-react-native';
import { CONTACT_INFO } from '@/constants/contact-info';
import { spacing } from '@/constants/layout';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { CopyField } from '@/components/ui/CopyField';
import { InfoLine } from '@/components/ui/InfoLine';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { Text } from '@/components/ui/Text';
import { showToast } from '@/components/ui/Toast';
import { buildSupportChannels, cleanReference, type SupportChannelKey } from '@/components/settings/supportChannels';
import { UnreadBadge } from '@/components/support/UnreadBadge';
import { useSupportSession, useUnreadAnswers } from '@/components/support/useSupportData';
import { supportDesk } from '@/services/supportDevice';

const CHANNEL_ICONS: Record<SupportChannelKey, LucideIcon> = {
  email: Mail,
  whatsapp: MessageCircle,
  phone: Phone,
  x: AtSign,
};

/**
 * Help and support: ask for help (the one main action), the requests already made, and the other ways to reach us.
 * The route keeps its old name, so every screen that points here still works.
 */
export default function ContactSupportScreen() {
  const router = useRouter();
  const { count: unread } = useUnreadAnswers();
  // `txRef` comes from the transaction screens. It reaches links and messages, so it is checked first.
  const { txRef } = useLocalSearchParams<{ txRef?: string | string[] }>();
  const reference = cleanReference(txRef);
  const { supportOnly, userId } = useSupportSession();
  const [leaving, setLeaving] = useState(false);
  const channels = useMemo(() => buildSupportChannels(CONTACT_INFO, reference), [reference]);
  const hours = CONTACT_INFO.supportHours.trim();

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const signOut = async () => {
    await supportDesk.signOut();
    // This screen is open to anybody, so the app's gate would leave them here
    router.replace('/auth/login');
  };

  const open = (title: string, url: string) => {
    Linking.openURL(url).catch(() => showToast(`Couldn't open ${title} on this phone.`, { tone: 'error' }));
  };

  return (
    <Screen header={<ScreenBar title="Help and support" onBack={supportOnly ? undefined : goBack} />} testID="support-home">
      <View style={styles.stack}>
        {supportOnly ? (
          <NoticeCard
            icon={Lock}
            title="You're signed in to support only"
            body="Your account is restricted. Our support team can help: read our answers and write to us here."
            testID="support-only-notice"
          />
        ) : null}

        {userId !== null ? (
          <>
            <Button label="Ask for help" icon={MessageSquarePlus} onPress={() => router.push('/support/new' as never)} testID="support-ask" />

            <ListGroup>
              <ListRow
                icon={MessagesSquare}
                title="Your requests"
                subtitle={unread ? (unread === 1 ? '1 new answer' : `${unread} new answers`) : 'Read answers and write back'}
                trailing={unread ? <UnreadBadge count={unread} /> : undefined}
                chevron
                onPress={() => router.push('/support/requests' as never)}
                accessibilityLabel={unread ? `Your requests, ${unread === 1 ? '1 new answer' : `${unread} new answers`}` : 'Your requests'}
                testID="support-requests"
              />
            </ListGroup>
          </>
        ) : (
          <InfoLine text="Log in to ask for help in the app and to read our answers." testID="support-signed-out" />
        )}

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

        {supportOnly ? null : (
          <ListGroup header="Before you ask">
            <ListRow
              icon={Activity}
              title="Service status"
              subtitle="What is paused right now"
              onPress={() => router.push('/support/service-status' as never)}
              testID="support-service-status"
            />
          </ListGroup>
        )}

        <View style={styles.notes}>
          {hours ? <InfoLine icon={Clock} text={`Support hours: ${hours}`} /> : null}
          <InfoLine icon={ShieldAlert} text="We will never ask for your PIN, password or verification codes." />
        </View>

        {supportOnly ? (
          <ListGroup>
            <ListRow icon={LogOut} title="Sign out" destructive chevron={false} onPress={() => setLeaving(true)} testID="support-sign-out" />
          </ListGroup>
        ) : null}
      </View>

      <ConfirmSheet
        visible={leaving}
        onClose={() => setLeaving(false)}
        title="Sign out of support?"
        body="You'll need your password and a new email code to come back. Anything you typed and didn't send stays on this phone."
        confirmLabel="Sign out"
        destructive
        onConfirm={signOut}
        testID="support-sign-out-sheet"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.xl },
  reference: { gap: spacing.md, padding: spacing.lg },
  notes: { gap: spacing.sm },
});
