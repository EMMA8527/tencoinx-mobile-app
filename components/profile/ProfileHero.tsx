import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BadgeCheck, Check, Copy } from 'lucide-react-native';
import { Avatar } from '@/components/ui/Avatar';
import { CopyButton, useCopyFeedback } from '@/components/ui/CopyField';
import { HeroCard } from '@/components/ui/HeroCard';
import { PressableScale } from '@/components/ui/PressableScale';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusChip, type StatusChipProps } from '@/components/ui/StatusChip';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import type { IdentityState } from './profileModel';

const IDENTITY_CHIP: Record<IdentityState, StatusChipProps> = {
  verified: { label: 'Identity verified', tone: 'success', icon: BadgeCheck },
  review: { label: 'Under review', tone: 'warning' },
  failed: { label: 'Verification failed', tone: 'danger' },
  none: { label: 'Not verified', tone: 'neutral' },
};

interface ProfileHeroProps {
  fullName: string;
  username: string | null;
  avatarUri: string | null;
  identity: IdentityState;
  /** "Personal account". */
  accountType: string | null;
  accountId: string | null;
}

/** Who this account belongs to: the screen's one gold-edged card. */
export function ProfileHero({ fullName, username, avatarUri, identity, accountType, accountId }: ProfileHeroProps) {
  const { colors } = useTheme();
  return (
    <HeroCard style={styles.card} testID="profile-hero">
      <View style={styles.top}>
        <Avatar name={fullName} imageUri={avatarUri} size="lg" decorative />
        <View style={styles.who}>
          <Text variant="title" numberOfLines={2} accessibilityRole="header">
            {fullName}
          </Text>
          {username ? <CopyUsername username={username} /> : null}
        </View>
      </View>
      <View style={styles.chip}>
        <StatusChip {...IDENTITY_CHIP[identity]} />
        {accountType ? (
          <Text variant="caption" color="textSecondary">
            {accountType}
          </Text>
        ) : null}
      </View>
      {accountId ? (
        <View style={[styles.id, { borderTopColor: colors.border }]}>
          <View style={styles.idText}>
            <Text variant="caption" color="textSecondary">
              Account ID
            </Text>
            <Text variant="bodyStrong" tabular numberOfLines={1}>
              {accountId}
            </Text>
          </View>
          <View style={styles.idCopy}>
            <CopyButton value={accountId} label="Copy account ID" copiedMessage="Account ID copied" />
          </View>
        </View>
      ) : null}
    </HeroCard>
  );
}

function CopyUsername({ username }: { username: string }) {
  const { colors } = useTheme();
  const handle = `@${username}`;
  const { copied, copy } = useCopyFeedback(handle, 'Username copied');
  return (
    <PressableScale
      accessibilityLabel={copied ? 'Username copied' : `Copy username, ${handle}`}
      onPress={() => void copy()}
      hitSlop={{ top: spacing.md, bottom: spacing.md, right: spacing.lg }}
      style={styles.handleHit}
      contentStyle={styles.handle}
    >
      <Text color="textSecondary" numberOfLines={1} style={styles.shrink}>
        {handle}
      </Text>
      {copied ? (
        <Check size={14} color={colors.success} strokeWidth={2} />
      ) : (
        <Copy size={14} color={colors.textSecondary} strokeWidth={1.75} />
      )}
    </PressableScale>
  );
}

export function ProfileHeroSkeleton() {
  const { colors } = useTheme();
  return (
    <HeroCard style={styles.card} accessible accessibilityLabel="Loading your profile">
      <View style={styles.top}>
        <Skeleton width={56} height={56} radius={radii.full} />
        <View style={[styles.who, styles.whoLoading]}>
          <Skeleton width="60%" height={18} />
          <Skeleton width="36%" height={13} />
        </View>
      </View>
      <View style={styles.chip}>
        <Skeleton width={112} height={18} radius={radii.full} />
      </View>
      <View style={[styles.id, { borderTopColor: colors.border }]}>
        <View style={[styles.idText, styles.idLoading]}>
          <Skeleton width={64} height={11} />
          <Skeleton width={104} height={13} />
        </View>
      </View>
    </HeroCard>
  );
}

const styles = StyleSheet.create({
  card: { paddingTop: layout.heroPadding, paddingHorizontal: layout.heroPadding },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  who: { flex: 1, minWidth: 0, gap: 2 },
  whoLoading: { gap: spacing.sm },
  handleHit: { alignSelf: 'flex-start', maxWidth: '100%' },
  handle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  shrink: { flexShrink: 1 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  id: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: layout.listRowHeight,
    marginTop: spacing.md,
    borderTopWidth: layout.hairline,
  },
  idText: { flex: 1, minWidth: 0 },
  // The icon, not its 44 pt target, lines up with the card's edge
  idCopy: { marginRight: -spacing.md },
  idLoading: { gap: 6 },
});
