import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Check, Clock, User } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { Card } from '@/components/ui/Card';
import { IconWell } from '@/components/ui/IconWell';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusChip, type StatusChipProps } from '@/components/ui/StatusChip';
import { Text } from '@/components/ui/Text';
import type { FriendStatus, ReferralFriend } from './api';
import { formatDay, spokenDay } from './dates';
import { progressText } from './programme';

/** Most pips drawn: a sane ceiling if the server ever sends a very large limit. */
const MAX_PIPS = 12;
const PIP_HEIGHT = 6;

export interface CommissionBarProps {
  earned: number;
  limit: number;
  /** The five are earned: the pips go quiet, because nothing more can be earned from this friend. */
  completed: boolean;
}

/** One pip per commission a friend can earn. On means earned. The "3 of 5" beside it carries the meaning, not the colour. */
export function CommissionBar({ earned, limit, completed }: CommissionBarProps) {
  const { colors } = useTheme();
  const pips = Math.max(1, Math.min(limit, MAX_PIPS));
  const filled = Math.max(0, Math.min(earned, pips));
  return (
    <View style={styles.bar}>
      {Array.from({ length: pips }, (_, index) => (
        <View
          key={index}
          style={[
            styles.pip,
            index < filled
              ? { backgroundColor: completed ? colors.textMuted : colors.tint }
              : { backgroundColor: colors.borderStrong, opacity: 0.45 },
          ]}
        />
      ))}
    </View>
  );
}

const STATUS_CHIP: Record<FriendStatus, StatusChipProps> = {
  active: { label: 'Active', tone: 'success' },
  completed: { label: 'Completed', tone: 'neutral', icon: Check },
  not_verified: { label: 'Not verified yet', tone: 'warning', icon: Clock },
  unknown: { label: 'Status unavailable', tone: 'neutral' },
};

export interface FriendRowProps {
  friend: ReferralFriend;
  /** Commissions per friend, from the server. */
  limit: number;
}

/** One friend: a masked handle, when they joined, how far their commissions are and the server's status. Not a control. */
export function FriendRow({ friend, limit }: FriendRowProps) {
  const progress = progressText(friend.commissionsEarned, limit);
  const status = STATUS_CHIP[friend.status];
  const joined = formatDay(friend.joinedAt);
  const spoken = [
    friend.handle,
    joined ? `joined ${spokenDay(friend.joinedAt)}` : null,
    `${progress} commissions`,
    status.label,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <View accessible accessibilityLabel={spoken} style={styles.row}>
      <IconWell icon={User} />
      <View style={styles.main}>
        <View style={styles.top}>
          <View style={styles.who}>
            <Text variant="bodyStrong" numberOfLines={1} importantForAccessibility="no">
              {friend.handle}
            </Text>
            {joined ? (
              <Text variant="caption" color="textSecondary" importantForAccessibility="no">
                {`Joined ${joined}`}
              </Text>
            ) : null}
          </View>
          <View importantForAccessibility="no-hide-descendants">
            <StatusChip {...status} />
          </View>
        </View>
        <View style={styles.progress} importantForAccessibility="no-hide-descendants">
          <CommissionBar earned={friend.commissionsEarned} limit={limit} completed={friend.status === 'completed'} />
          <Text variant="captionStrong" tabular>
            {progress}
          </Text>
        </View>
      </View>
    </View>
  );
}

/** The same layout while the list loads: a well, two lines, a chip and a bar. */
export function FriendRowSkeleton() {
  return (
    <View style={styles.row}>
      <Skeleton width={32} height={32} radius={radii.full} />
      <View style={styles.main}>
        <View style={styles.top}>
          <View style={styles.who}>
            <Skeleton width={96} height={13} radius={4} />
            <Skeleton width={64} height={11} radius={4} />
          </View>
          <Skeleton width={56} height={18} radius={radii.full} />
        </View>
        <Skeleton width="100%" height={PIP_HEIGHT} radius={radii.full} />
      </View>
    </View>
  );
}

export interface FriendListSkeletonProps {
  rows?: number;
}

export function FriendListSkeleton({ rows = 3 }: FriendListSkeletonProps) {
  const { colors } = useTheme();
  return (
    <Card accessible accessibilityLabel="Loading your friends" accessibilityState={{ busy: true }}>
      {Array.from({ length: rows }, (_, index) => (
        <View key={index}>
          {index > 0 ? <View style={[styles.rule, { backgroundColor: colors.border }]} /> : null}
          <FriendRowSkeleton />
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  bar: { flex: 1, flexDirection: 'row', gap: 3 },
  pip: { flex: 1, height: PIP_HEIGHT, borderRadius: radii.full },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: layout.cardPadding,
  },
  main: { flex: 1, minWidth: 0, gap: spacing.sm },
  top: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm },
  who: { flex: 1, minWidth: 0, gap: 2 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  rule: { height: layout.hairline, marginLeft: layout.cardPadding + 32 + spacing.md },
});
