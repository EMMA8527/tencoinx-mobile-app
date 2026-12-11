import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Bell, BadgeCheck, Check, ChevronRight, Clock, Copy, Moon, Sun } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';
import { IconButton } from '@/components/ui/IconButton';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';

export type KycState = 'verified' | 'pending' | 'unverified';

export interface HomeHeaderProps {
  /** The customer's full name (D-013). */
  fullName: string;
  /** The @handle, shown under the name with a copy button. Null until the customer picks one. */
  username: string | null;
  kyc: KycState;
  unreadCount: number;
  onOpenProfile: () => void;
  onOpenKyc: () => void;
  onToggleTheme: () => void;
  onOpenNotifications: () => void;
}

/** How long the copy button shows its tick after copying the username. */
const COPIED_FEEDBACK_MS = 1500;

/**
 * Welcome line, full name with the verified check, then @username with a copy button: the reference header (D-013).
 * Balance visibility lives on the hero card, so the header carries only theme and notifications.
 */
export function HomeHeader({
  fullName,
  username,
  kyc,
  unreadCount,
  onOpenProfile,
  onOpenKyc,
  onToggleTheme,
  onOpenNotifications,
}: HomeHeaderProps) {
  const { colors, mode } = useTheme();
  const initial = (fullName.trim().charAt(0) || 'T').toUpperCase();

  return (
    <View style={styles.header}>
      <PressableScale accessibilityLabel={`Profile, ${fullName}`} onPress={onOpenProfile} style={styles.avatarHit}>
        <View style={[styles.avatar, { backgroundColor: colors.surfaceLight, borderColor: colors.primaryBorder }]}>
          <Text variant="headline" color="primaryLight">
            {initial}
          </Text>
        </View>
      </PressableScale>

      <View style={styles.info}>
        <Text variant="caption" color="textSecondary">
          Welcome back,
        </Text>
        <View style={styles.nameRow}>
          <Text variant="headline" numberOfLines={1} style={styles.name}>
            {fullName}
          </Text>
          <KycMark kyc={kyc} onPress={onOpenKyc} />
        </View>
        {username ? <UsernameCopy username={username} /> : null}
      </View>

      <View style={styles.actions}>
        <IconButton
          icon={mode === 'dark' ? Sun : Moon}
          accessibilityLabel={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          onPress={onToggleTheme}
          testID="theme-toggle"
        />
        <IconButton
          icon={Bell}
          accessibilityLabel={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
          onPress={onOpenNotifications}
          badge={unreadCount}
        />
      </View>
    </View>
  );
}

/** "@handle" plus a copy button; the icon turns into a tick for a moment and screen readers hear "Username copied". */
function UsernameCopy({ username }: { username: string }) {
  const { colors } = useTheme();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const copy = useCallback(async () => {
    await Clipboard.setStringAsync(`@${username}`);
    AccessibilityInfo.announceForAccessibility('Username copied');
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
  }, [username]);

  const Icon = copied ? Check : Copy;
  return (
    <PressableScale
      accessibilityLabel={`Copy username @${username}`}
      onPress={copy}
      hitSlop={{ top: 12, bottom: 12, left: 8, right: 16 }}
      style={styles.handleHit}
      testID="copy-username"
    >
      <View style={styles.handleRow}>
        <Text variant="caption" color="textSecondary" numberOfLines={1} style={styles.handle}>
          @{username}
        </Text>
        <Icon size={12} color={copied ? colors.tint : colors.textSecondary} strokeWidth={2} />
      </View>
    </PressableScale>
  );
}

/** Verified: the gold check beside the name. Under review (warning) or Verify identity (opens KYC) stay as pills. */
function KycMark({ kyc, onPress }: { kyc: KycState; onPress: () => void }) {
  const { colors } = useTheme();

  if (kyc === 'verified') {
    return (
      <View accessible accessibilityLabel="Identity verified" testID="kyc-verified">
        <BadgeCheck size={16} color={colors.onPrimary} fill={colors.tint} strokeWidth={2} />
      </View>
    );
  }

  const pending = kyc === 'pending';
  return (
    <PressableScale
      accessibilityLabel={pending ? 'Identity under review. View status' : 'Verify identity'}
      onPress={onPress}
      hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
    >
      <View
        style={[
          styles.pill,
          pending
            ? { borderColor: colors.warning, backgroundColor: colors.surfaceLight }
            : { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
        ]}
      >
        {pending ? (
          <Clock size={14} color={colors.warning} strokeWidth={2} />
        ) : null}
        <Text variant="captionStrong" color={pending ? 'warning' : 'primaryLight'} importantForAccessibility="no">
          {pending ? 'Under review' : 'Verify identity'}
        </Text>
        {pending ? null : <ChevronRight size={14} color={colors.tint} strokeWidth={2} />}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: layout.screenPadding,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 12,
  },
  avatarHit: { width: layout.touchTarget, height: layout.touchTarget, alignItems: 'center', justifyContent: 'center' },
  avatar: {
    width: layout.avatar,
    height: layout.avatar,
    borderRadius: radii.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, minWidth: 0 },
  nameRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 8 },
  name: { flexShrink: 1 },
  handleHit: { alignSelf: 'flex-start', marginTop: 1 },
  handleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  handle: { flexShrink: 1, minWidth: 0 },
  actions: { flexDirection: 'row', alignItems: 'center', marginRight: -4 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
    borderWidth: layout.hairline,
  },
});
