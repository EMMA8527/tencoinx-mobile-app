import React from 'react';
import { StyleSheet, View } from 'react-native';
import { CreditCard, FileClock } from 'lucide-react-native';
import { layout, spacing } from '@/constants/layout';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { IconWell } from '@/components/ui/IconWell';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { StatusChip } from '@/components/ui/StatusChip';
import { Text } from '@/components/ui/Text';
import { requestStatusWords } from './cardRules';
import { formatWhen, requestTitle } from './cardFormat';
import type { CardRequest } from './types';

/** What the row says under its title, from what the server sent. Nothing is promised that the server did not say. */
function describe(request: CardRequest): string {
  const lines = [`Requested ${formatWhen(request.requestedAt)}.`];
  switch (request.status) {
    case 'under_review':
      lines.push("We're checking your details.");
      break;
    case 'on_its_way':
      if (request.arrivalEstimate) lines.push(`Arrives in ${request.arrivalEstimate}.`);
      break;
    case 'declined':
      // The reason is a sentence of its own, as the design sets it
      if (request.declineReason) return `${lines.join(' ')}\nReason: ${request.declineReason}`;
      break;
  }
  return lines.join(' ');
}

export interface CardRequestsListProps {
  requests: readonly CardRequest[] | undefined;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  onRequestCard: () => void;
}

/** The user's card requests, newest first. A row is one spoken sentence: type, status, then the details. */
export function CardRequestsList({ requests, loading, failed, onRetry, onRequestCard }: CardRequestsListProps) {
  return (
    <View style={styles.wrap}>
      <SectionHeader title="Card requests" />
      {failed ? (
        <ErrorBanner message="Your card requests didn't load. Check your connection, then try again." onRetry={onRetry} />
      ) : null}
      {loading ? (
        <ListSkeleton variant="transaction" rows={3} />
      ) : requests === undefined ? null : requests.length === 0 ? (
        <EmptyState
          icon={FileClock}
          title="No requests yet"
          body="Physical cards you request show up here while they're reviewed and on their way."
          actionLabel="Request a card"
          onAction={onRequestCard}
        />
      ) : (
        <ListGroup>
          {requests.map((request) => (
            <RequestRow key={request.id} request={request} />
          ))}
        </ListGroup>
      )}
    </View>
  );
}

function RequestRow({ request }: { request: CardRequest }) {
  const words = requestStatusWords(request.status);
  const title = requestTitle(request.network, request.kind);
  const detail = describe(request);
  return (
    <View accessible accessibilityLabel={`${title}, ${words.label}. ${detail}`} style={styles.row} testID={`card-request-${request.id}`}>
      <IconWell icon={CreditCard} />
      <View style={styles.copy} importantForAccessibility="no-hide-descendants">
        <Text variant="bodyStrong">{title}</Text>
        <Text variant="caption" color="textSecondary">
          {detail}
        </Text>
      </View>
      <StatusChip label={words.label} tone={words.tone} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: layout.cardPadding,
    minHeight: layout.listRowHeight,
  },
  copy: { flex: 1, minWidth: 0, gap: 2 },
});
