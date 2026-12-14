import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Search, UserRound, UserRoundX } from 'lucide-react-native';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FormScreen } from '@/components/ui/FormScreen';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { StatusChip } from '@/components/ui/StatusChip';
import { TextField } from '@/components/ui/TextField';
import { layout, spacing } from '@/constants/layout';
import { recipientSubtitle } from './RecipientCard';
import type { QuickPick, Recipient } from './sendData';
import type { QuickPicks } from './useQuickPicks';
import type { SearchState } from './useRecipientSearch';

export interface FindRecipientStepProps {
  text: string;
  onChangeText: (text: string) => void;
  search: SearchState;
  onSearchNow: () => void;
  /** A pick's username now finds another account. */
  pickChanged: boolean;
  /** Why this member cannot be paid from the sender's wallet; null when they can. */
  blockedReason: (recipient: Recipient) => string | null;
  onSelect: (recipient: Recipient) => void;
  picks: QuickPicks;
  onPick: (pick: QuickPick) => void;
  offlineError: unknown;
  /** Above the search. */
  notice?: React.ReactNode;
  onBack: () => void;
}

/** Step 1: who the money goes to. */
export function FindRecipientStep(props: FindRecipientStepProps) {
  const { text, onChangeText, search, onSearchNow, picks, onPick, offlineError, notice, onBack } = props;
  const typing = text.trim() !== '';
  const foundId = search.kind === 'found' ? search.recipient.id : null;
  const others = (typing ? [...picks.recent, ...picks.others].filter((pick) => matches(pick, text)) : picks.others).filter(
    (pick) => pick.id !== foundId,
  );
  const nobodyYet = !typing && !picks.loading && picks.recent.length === 0 && picks.others.length === 0;

  return (
    <FormScreen testID="send-fiat-screen" header={<ScreenBar title="Send money" subtitle="To a TENCOINX member" onBack={onBack} />} contentStyle={styles.content}>
      <OfflineBanner error={offlineError} message="You're offline. Connect to find someone." />
      {notice}
      <View>
        <TextField
          label="Who are you sending to?"
          value={text}
          onChangeText={onChangeText}
          icon={Search}
          clearable
          placeholder="Username, email, phone or UID"
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          autoComplete="off"
          returnKeyType="search"
          onSubmitEditing={onSearchNow}
          maxLength={120}
          error={search.kind === 'own' ? "That's you. Enter someone else's details." : undefined}
          helper={search.kind === 'incomplete' ? search.hint : undefined}
          testID="recipient-search-input"
        />
        <View accessibilityLiveRegion="polite" style={search.kind === 'idle' ? null : styles.result}>
          <SearchResult {...props} />
        </View>
      </View>

      {!typing && picks.recent.length > 0 ? <PickSection title="Recent" picks={picks.recent} onPick={onPick} /> : null}
      {!typing && picks.loading ? <ListSkeleton variant="list" rows={3} /> : null}
      {others.length > 0 ? <PickSection title={typing ? 'From your past transfers' : "People you've paid"} picks={others} onPick={onPick} /> : null}
      {nobodyYet ? (
        <View style={styles.empty}>
          <EmptyState icon={UserRound} title="No one here yet" body="People you send money to will show here, so next time takes one tap." />
        </View>
      ) : null}
    </FormScreen>
  );
}

/** Typed text also narrows the people already known, at no cost to the search limit. */
function matches(pick: QuickPick, text: string): boolean {
  const wanted = text.trim().toLowerCase().replace(/^@/, '');
  return wanted !== '' && (pick.username.toLowerCase().includes(wanted) || pick.name.toLowerCase().includes(wanted));
}

function SearchResult({ search, onSearchNow, pickChanged, blockedReason, onSelect }: FindRecipientStepProps) {
  if (pickChanged) {
    return (
      <NoticeCard
        icon={UserRoundX}
        title="This username now belongs to someone else"
        body="Ask the person you want to pay for their new username."
      />
    );
  }
  switch (search.kind) {
    case 'idle':
    case 'incomplete':
    case 'own':
      return null;
    case 'searching':
      return <ListSkeleton variant="list" rows={1} />;
    case 'not-found':
      return (
        <NoticeCard
          icon={UserRoundX}
          title="No one found"
          body="Check what you typed. A phone number only works once its owner has verified it."
        />
      );
    case 'throttled':
      return <ErrorBanner message="Too many searches. Wait a few minutes, then try again." onRetry={onSearchNow} />;
    case 'failed':
      return <ErrorBanner message={search.message} onRetry={onSearchNow} />;
    case 'found': {
      const { recipient } = search;
      const reason = blockedReason(recipient);
      const row = {
        title: recipient.displayName,
        subtitle: recipientSubtitle(recipient),
        leading: <Avatar name={recipient.displayName} imageUri={recipient.avatar} size="sm" decorative />,
        testID: 'send-found-recipient',
      };
      return (
        <ListGroup>
          {reason ? (
            <ListRow {...row} disabled disabledReason={reason} />
          ) : (
            <ListRow
              {...row}
              trailing={recipient.isVerified ? <StatusChip tone="success" label="Verified" /> : undefined}
              onPress={() => onSelect(recipient)}
              accessibilityLabel={`Send to ${recipient.displayName}, ${row.subtitle}${recipient.isVerified ? ', verified' : ', not verified'}`}
            />
          )}
        </ListGroup>
      );
    }
  }
}

function PickSection({ title, picks, onPick }: { title: string; picks: QuickPick[]; onPick: (pick: QuickPick) => void }) {
  return (
    <View style={styles.section}>
      <SectionHeader title={title} />
      <ListGroup>
        {picks.map((pick) => (
          <ListRow
            key={pick.id}
            title={pick.name}
            subtitle={`@${pick.username}`}
            leading={<Avatar name={pick.name} imageUri={pick.avatar} size="sm" decorative />}
            onPress={() => onPick(pick)}
            accessibilityLabel={`Send to ${pick.name}, @${pick.username}`}
          />
        ))}
      </ListGroup>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.md },
  result: { marginTop: layout.stackGap },
  section: { marginTop: spacing.sm },
  empty: { marginTop: spacing.xxxl },
});
