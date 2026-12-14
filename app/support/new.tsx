import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { FileText, Receipt, ShieldAlert, Tag } from 'lucide-react-native';
import { spacing } from '@/constants/layout';
import { useToast } from '@/hooks/useToast';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FormScreen } from '@/components/ui/FormScreen';
import { IconWell } from '@/components/ui/IconWell';
import { InfoLine } from '@/components/ui/InfoLine';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SelectField } from '@/components/ui/SelectField';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import {
  CATEGORY_HINT,
  CATEGORY_LABEL,
  MESSAGE_MAX,
  readAboutParams,
  SUBJECT_MAX,
  TICKET_CATEGORIES,
  TRANSACTION_KIND_LABEL,
  type TicketCategory,
} from '@/components/support/supportModel';
import { validateRequest, type RequestErrors, type SendOutcome } from '@/components/support/ticketRules';
import { useRequestForm } from '@/components/support/useSupportDrafts';
import { useSupportApi, useSupportCache, useSupportSession } from '@/components/support/useSupportData';

const SECRETS_WARNING = 'Never share your PIN, password, email codes or full card number.';
const SHOW_COUNT_FROM = 3500;
const NO_ANSWER = "We didn't hear back, so your request may have been sent. Send it again: we won't make it twice.";

/**
 * Ask for help. Opened from Help and support, or from a transaction ("Get help with this") with that transaction filled
 * in. What is typed stays on the phone, for this customer, until it is sent.
 */
export default function NewRequestScreen() {
  const router = useRouter();
  const toast = useToast();
  const params = useLocalSearchParams<{ kind?: string | string[]; id?: string | string[]; reference?: string | string[] }>();
  const about = readAboutParams(params);

  const { userId, supportOnly } = useSupportSession();
  const form = useRequestForm(userId, about);
  const server = useSupportApi();
  const cache = useSupportCache();

  const [errors, setErrors] = useState<RequestErrors>({});
  const [focusSignal, setFocusSignal] = useState(0);
  const [picking, setPicking] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<SendOutcome | null>(null);

  const { draft } = form;
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/support/contact-support' as never));

  const edit = (field: keyof RequestErrors, fields: Parameters<typeof form.change>[0]) => {
    form.change(fields);
    setProblem(null);
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submit = async () => {
    if (!draft || sending) return;
    setSending(true);
    setProblem(null);
    const result = await form.submit((key, details) =>
      server.open(key, {
        category: details.category,
        subject: details.subject,
        message: details.message,
        ...(details.transaction ? { transaction: { kind: details.transaction.kind, id: details.transaction.id } } : {}),
      }),
    );
    setSending(false);
    switch (result.kind) {
      case 'invalid':
        setErrors(result.errors);
        setFocusSignal((signal) => signal + 1);
        return;
      case 'sent':
        cache.afterOpen(result.answer);
        toast('Request sent');
        router.replace({ pathname: '/support/request', params: { id: result.answer.ticket.id } } as never);
        return;
      case 'unknown':
      case 'refused':
        setProblem(result);
        return;
    }
  };

  // What the server would refuse for length is said while typing: a pasted text is never cut off
  const live = draft ? validateRequest(draft) : {};
  const subjectError = errors.subject ?? (draft && draft.subject.trim().length > SUBJECT_MAX ? live.subject : undefined);
  const messageLength = draft?.message.trim().length ?? 0;
  const messageError = errors.message ?? (messageLength > MESSAGE_MAX ? live.message : undefined);

  const footer = (
    <>
      {problem ? (
        <>
          <ErrorBanner message={problem.kind === 'unknown' ? NO_ANSWER : problem.message} />
          {problem.kind === 'refused' && problem.status === 409 ? (
            <Button label="Your requests" variant="secondary" onPress={() => router.replace('/support/requests' as never)} testID="new-request-list" />
          ) : null}
        </>
      ) : null}
      <Button label="Send request" onPress={() => void submit()} loading={sending} disabled={!draft} testID="new-request-send" />
    </>
  );

  return (
    <FormScreen
      testID="new-request-screen"
      header={<ScreenBar title="Ask for help" onBack={goBack} />}
      footer={footer}
      errorFocusSignal={focusSignal}
    >
      <View style={styles.stack}>
        <Text color="textSecondary">
          {supportOnly
            ? "Tell us what happened. We answer here, and we'll email you when we do."
            : "Tell us what happened. We answer here in the app, and we'll send you a notice when we do."}
        </Text>

        {!draft ? (
          <View style={styles.stack} accessible accessibilityLabel="Loading" accessibilityRole="progressbar">
            <Skeleton height={48} />
            <Skeleton height={48} />
            <Skeleton height={140} />
          </View>
        ) : (
          <>
            {draft.transaction ? (
              <Card style={styles.about} testID="new-request-about">
                <IconWell icon={Receipt} tone="gold" />
                <View style={styles.aboutCopy}>
                  <Text variant="bodyStrong">About this transaction</Text>
                  <Text variant="caption" color="textSecondary" numberOfLines={1}>
                    {TRANSACTION_KIND_LABEL[draft.transaction.kind]}, {draft.transaction.reference}
                  </Text>
                </View>
                <Button
                  label="Remove"
                  variant="text"
                  onPress={() => form.change({ transaction: null })}
                  accessibilityLabel="Remove the transaction from this request"
                  testID="new-request-about-remove"
                />
              </Card>
            ) : (
              <InfoLine
                icon={Receipt}
                text={
                  supportOnly
                    ? 'Asking about a payment? Say when it was and how much.'
                    : 'Asking about a payment? Open it in your transactions and tap Get help with this.'
                }
              />
            )}

            <SelectField
              label="What is it about?"
              required
              icon={Tag}
              value={draft.category ? CATEGORY_LABEL[draft.category] : undefined}
              placeholder="Choose one"
              error={errors.category}
              onPress={() => setPicking(true)}
              testID="new-request-category"
            />
            <TextField
              label="Subject"
              required
              icon={FileText}
              value={draft.subject}
              onChangeText={(subject) => edit('subject', { subject })}
              placeholder="For example: Deposit not credited"
              returnKeyType="next"
              error={subjectError}
              testID="new-request-subject"
            />
            <TextField
              label="Message"
              required
              value={draft.message}
              onChangeText={(message) => edit('message', { message })}
              multiline
              numberOfLines={6}
              placeholder="What happened, and when?"
              helper={
                messageLength >= SHOW_COUNT_FROM && messageLength <= MESSAGE_MAX
                  ? `${messageLength.toLocaleString('en-US')} of ${MESSAGE_MAX.toLocaleString('en-US')} characters`
                  : undefined
              }
              error={messageError}
              testID="new-request-message"
            />
            <InfoLine icon={ShieldAlert} text={SECRETS_WARNING} />
          </>
        )}
      </View>

      <PickerSheet<TicketCategory>
        visible={picking}
        onClose={() => setPicking(false)}
        title="What is it about?"
        items={TICKET_CATEGORIES}
        keyOf={(category) => category}
        titleOf={(category) => CATEGORY_LABEL[category]}
        subtitleOf={(category) => CATEGORY_HINT[category]}
        selectedKey={draft?.category ?? null}
        onSelect={(category) => edit('category', { category })}
        searchable={false}
        testID="new-request-category-sheet"
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.lg },
  about: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  aboutCopy: { flex: 1, minWidth: 0, gap: 2 },
});
