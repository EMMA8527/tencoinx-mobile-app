import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowDown, CircleCheck, CircleX, FileQuestion, Lock, Receipt, WifiOff } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { useKeyboardOpen } from '@/hooks/useKeyboardOpen';
import { useOffline } from '@/hooks/useOffline';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useToast } from '@/hooks/useToast';
import { Button } from '@/components/ui/Button';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { PressableScale } from '@/components/ui/PressableScale';
import { requestErrorText } from '@/components/ui/requestError';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { Text } from '@/components/ui/Text';
import { detailLink } from '@/components/transaction/links';
import { ConversationSkeleton, ConversationTimeline, MESSAGE_WINDOW } from '@/components/support/ConversationTimeline';
import { MessageComposer } from '@/components/support/MessageComposer';
import { isTicketId, STAFF_NAME, TRANSACTION_KIND_LABEL, type SupportTransactionKind, type TransactionRef } from '@/components/support/supportModel';
import { composerMode, isNotFoundError, newFromStaff } from '@/components/support/ticketRules';
import { useComposer } from '@/components/support/useSupportDrafts';
import { useConversation, useSupportApi, useSupportCache, useSupportSession } from '@/components/support/useSupportData';

/** Nearer the end than this, the conversation follows new messages; further, it stays where the customer is reading. */
const FOLLOW_DISTANCE = 96;

const HISTORY_KIND = { FIAT: 'money', CRYPTO: 'crypto', TRADE: 'trade' } as const satisfies Record<SupportTransactionKind, string>;

export default function RequestScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const ticketId = (Array.isArray(id) ? id[0] : id) ?? '';
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/support/requests' as never));

  // The id comes from an address, a notice or a push: only one of ours is looked up
  if (!isTicketId(ticketId)) return <NotFound onBack={goBack} onList={() => router.replace('/support/requests' as never)} />;
  return <Conversation key={ticketId} id={ticketId} goBack={goBack} />;
}

function NotFound({ onBack, onList }: { onBack: () => void; onList: () => void }) {
  return (
    <Screen header={<ScreenBar title="Request" onBack={onBack} />} testID="request-not-found">
      <EmptyState
        icon={FileQuestion}
        title="We couldn't find this request"
        body="It may not be yours, or the link is out of date. Your requests list everything you have asked us."
        actionLabel="Your requests"
        onAction={onList}
      />
    </Screen>
  );
}

function Conversation({ id, goBack }: { id: string; goBack: () => void }) {
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const reduceMotion = useReduceMotion();
  const keyboardOpen = useKeyboardOpen();

  const { userId, supportOnly } = useSupportSession();
  const { conversation, error, refetch } = useConversation(id);
  const offline = useOffline(error);
  const cache = useSupportCache();
  const server = useSupportApi();

  const composer = useComposer(
    userId,
    id,
    (key, text) => server.write(id, key, text),
    (written) => cache.afterWrite(id, written),
  );

  const [shown, setShown] = useState(MESSAGE_WINDOW);
  const [confirmClose, setConfirmClose] = useState(false);
  const [newBelow, setNewBelow] = useState(false);
  const [footerHeight, setFooterHeight] = useState(0);
  const closed = useRef(false);

  // --- Where the conversation is scrolled
  const scroller = useRef<ScrollView>(null);
  /** True while the customer is at the end, or has just written: new messages then scroll into view. */
  const following = useRef(true);
  const scrollToEnd = useCallback(
    (animated: boolean) => {
      scroller.current?.scrollToEnd({ animated: animated && !reduceMotion });
      following.current = true;
      setNewBelow(false);
    },
    [reduceMotion],
  );
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    following.current = contentSize.height - (contentOffset.y + layoutMeasurement.height) < FOLLOW_DISTANCE;
    if (following.current) setNewBelow(false);
  };
  const onContentSizeChange = () => {
    if (following.current) scroller.current?.scrollToEnd({ animated: false });
  };

  // --- New answers: said once, and a way down when the customer is reading higher up
  const messages = conversation?.messages;
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!messages) return;
    if (seen.current === null) {
      seen.current = new Set(messages.map((message) => message.id));
      return;
    }
    const fresh = newFromStaff(seen.current, messages);
    for (const message of messages) seen.current.add(message.id);
    if (fresh.length === 0) return;
    AccessibilityInfo.announceForAccessibility(fresh.length === 1 ? `New message from ${STAFF_NAME}` : `${fresh.length} new messages from ${STAFF_NAME}`);
    if (!following.current) setNewBelow(true);
  }, [messages]);

  const send = async () => {
    following.current = true;
    const result = await composer.send();
    // The server may have closed it or lost it since the last look: look again, so the screen says so
    if (result?.kind === 'refused' && (result.status === 409 || result.status === 404)) cache.lookAgain(id);
  };
  const retry = async (key: string) => {
    following.current = true;
    const result = await composer.retry(key);
    if (result?.kind === 'refused' && (result.status === 409 || result.status === 404)) cache.lookAgain(id);
  };

  // Read on every render: it only decides whether a day says "Today"
  const now = Date.now();

  const ticket = conversation?.ticket ?? null;
  const mode = ticket ? composerMode(ticket.status) : null;
  const transaction = ticket?.transaction ?? null;

  const openTransaction = (about: TransactionRef) => router.push(detailLink(HISTORY_KIND[about.kind], about.reference) as never);
  const openNew = () =>
    router.push({ pathname: '/support/new', params: transaction ? { kind: transaction.kind, id: transaction.id, reference: transaction.reference } : {} } as never);

  const header = (
    <ScreenBar
      title={ticket?.subject ?? 'Request'}
      subtitle={ticket?.number}
      onBack={goBack}
      action={
        ticket && mode !== 'closed'
          ? { icon: CircleX, accessibilityLabel: 'Close this request', onPress: () => setConfirmClose(true), testID: 'request-close' }
          : undefined
      }
    />
  );

  // First look: nothing to show yet
  if (!conversation) {
    return (
      <Screen header={header} testID="request-screen">
        {error ? (
          isNotFoundError(error) ? (
            <EmptyState
              icon={FileQuestion}
              title="We couldn't find this request"
              body="It may not be yours, or the link is out of date. Your requests list everything you have asked us."
              actionLabel="Your requests"
              onAction={() => router.replace('/support/requests' as never)}
            />
          ) : (
            <EmptyState
              icon={offline ? WifiOff : FileQuestion}
              title={offline ? "You're offline" : "Couldn't open this request"}
              body={offline ? 'Connect to the internet to read this conversation.' : requestErrorText(error, 'Check your connection, then try again.')}
              actionLabel="Try again"
              onAction={() => void refetch()}
            />
          )
        ) : (
          <ConversationSkeleton />
        )}
      </Screen>
    );
  }

  const footerBottom = keyboardOpen ? spacing.sm : Math.max(insets.bottom, spacing.lg);

  return (
    <Screen header={header} scroll={false} bottomInset={0} contentStyle={styles.noPadding} testID="request-screen">
      <KeyboardAvoidingView style={styles.fill} behavior="padding" keyboardVerticalOffset={0}>
        <ScrollView
          ref={scroller}
          style={styles.fill}
          contentContainerStyle={styles.body}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          scrollEventThrottle={16}
          onScroll={onScroll}
          onContentSizeChange={onContentSizeChange}
        >
          {error ? (
            offline ? (
              <OfflineBanner error={error} message="You're offline. New messages will show when you're back." />
            ) : (
              <ErrorBanner message="Couldn't check for new messages. Showing what we have." onRetry={() => void refetch()} />
            )
          ) : null}

          {transaction ? (
            <ListGroup separatorInset={12}>
              <ListRow
                icon={Receipt}
                title="About this transaction"
                subtitle={`${TRANSACTION_KIND_LABEL[transaction.kind]}, ${transaction.reference}`}
                // Shown, but closed to somebody who is signed in to support only
                onPress={supportOnly ? undefined : () => openTransaction(transaction)}
                testID="request-transaction"
              />
            </ListGroup>
          ) : null}

          {mode === 'reopens' ? (
            <NoticeCard
              icon={CircleCheck}
              title="Marked as resolved"
              body="If you still need help, write below and it opens again. It closes by itself 7 days after it was resolved."
              testID="request-resolved"
            />
          ) : null}

          <ConversationTimeline
            messages={conversation.messages}
            shown={shown}
            onShowEarlier={() => setShown((count) => count + MESSAGE_WINDOW)}
            unsent={composer.unsent}
            sending={composer.sending}
            onRetry={(key) => void retry(key)}
            onRemove={composer.remove}
            now={now}
          />

          {conversation.catchingUp ? (
            <Text variant="caption" color="textSecondary" align="center">
              This is a long conversation. The newest messages are still loading.
            </Text>
          ) : null}
        </ScrollView>

        {newBelow ? (
          <View style={[styles.pillWrap, { bottom: footerHeight + spacing.sm }]} pointerEvents="box-none">
            <PressableScale
              accessibilityLabel="Go to the new message"
              onPress={() => scrollToEnd(true)}
              contentStyle={[styles.pill, { backgroundColor: colors.surfaceLight, borderColor: colors.borderStrong }]}
              testID="request-new-message"
            >
              <ArrowDown size={16} color={colors.text} strokeWidth={1.75} />
              <Text variant="bodyStrong">New message</Text>
            </PressableScale>
          </View>
        ) : null}

        <View
          onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}
          style={[styles.footer, { backgroundColor: colors.background, borderTopColor: colors.border, paddingBottom: footerBottom }]}
        >
          {mode === 'closed' ? (
            <View style={styles.closed} testID="request-closed">
              <View style={styles.closedCopy}>
                <Lock size={16} color={colors.textSecondary} strokeWidth={1.75} />
                <Text variant="bodyStrong" accessibilityRole="header">
                  This request is closed
                </Text>
              </View>
              <Text variant="caption" color="textSecondary">
                If you still need help, open a new request and we will pick it up there.
              </Text>
              <Button label="Open a new request" onPress={openNew} testID="request-open-new" />
            </View>
          ) : (
            <MessageComposer
              text={composer.text}
              onChangeText={composer.setText}
              onSend={() => void send()}
              sending={composer.sending.size > 0 || !composer.ready}
              placeholder={mode === 'reopens' ? 'Write to reopen this request' : `Write to ${STAFF_NAME}`}
              testID="request-composer"
            />
          )}
        </View>
      </KeyboardAvoidingView>

      <ConfirmSheet
        visible={confirmClose}
        onClose={() => setConfirmClose(false)}
        onClosed={() => {
          if (closed.current) {
            closed.current = false;
            toast('Request closed');
          }
        }}
        title="Close this request?"
        body="You won't be able to write in it again. If you need help later, you can open a new request."
        confirmLabel="Close request"
        destructive
        onConfirm={async () => {
          cache.afterClose(id, await server.close(id));
          closed.current = true;
          setConfirmClose(false);
        }}
        testID="request-close-sheet"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  noPadding: { paddingHorizontal: 0 },
  body: { paddingHorizontal: layout.screenPadding, paddingTop: spacing.sm, paddingBottom: spacing.xl, gap: layout.sectionGap },
  footer: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.md,
    borderTopWidth: layout.hairline,
  },
  closed: { gap: spacing.sm },
  closedCopy: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  pillWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: layout.touchTarget,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.full,
    borderWidth: layout.hairline,
  },
});
