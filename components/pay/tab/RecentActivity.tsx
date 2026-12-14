import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ReceiptText } from 'lucide-react-native';
import { layout } from '@/constants/layout';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Text } from '@/components/ui/Text';
import { TransactionRow } from '@/components/ui/TransactionRow';
import { requestErrorText } from '@/components/ui/requestError';
import { activityDirection, activityStatus, type PayActivityItem } from './payActivity';

const ROWS = 5;

export interface RecentActivityProps {
  items: readonly PayActivityItem[];
  /** Nothing has arrived yet. */
  loading: boolean;
  loaded: boolean;
  error: unknown;
  /** The offline banner above already says why; this section then stays quiet. */
  offline: boolean;
  hidden: boolean;
  onOpen: (item: PayActivityItem) => void;
  onViewAll: () => void;
  onRetry: () => void;
}

/** The latest wallet transactions, newest first, as the server words them. */
export function RecentActivity(props: RecentActivityProps) {
  const { items, loading, loaded, error, offline, hidden, onOpen, onViewAll, onRetry } = props;

  return (
    <View>
      <SectionHeader title="Recent activity" onViewAll={onViewAll} viewAllLabel="View all wallet transactions" />
      <View style={styles.stack}>
        {error && !offline ? (
          <ErrorBanner
            message={requestErrorText(
              error,
              loaded ? "Couldn't refresh your activity. Showing the last saved list." : "Your activity didn't load. Check your connection.",
            )}
            onRetry={onRetry}
          />
        ) : null}
        {offline && !loaded ? (
          <Card style={styles.note}>
            <Text variant="caption" color="textSecondary">
              Your activity loads when you are back online.
            </Text>
          </Card>
        ) : null}
        {loading && !offline ? <ListSkeleton rows={3} /> : null}
        {items.length > 0 ? (
          <ListGroup>
            {items.slice(0, ROWS).map((item) => (
              <TransactionRow
                key={item.id}
                direction={activityDirection(item)}
                title={item.title}
                time={item.time}
                amount={hidden ? '••••' : item.formattedAmount}
                status={activityStatus(item)}
                onPress={() => onOpen(item)}
              />
            ))}
          </ListGroup>
        ) : null}
        {loaded && items.length === 0 ? (
          <Card>
            <EmptyState
              icon={ReceiptText}
              title="No activity yet"
              body="Money you add, send or withdraw shows up here."
            />
          </Card>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.stackGap },
  note: { padding: layout.cardPadding },
});
