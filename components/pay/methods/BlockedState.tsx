import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Clock, Lock, Phone, ShieldCheck, Wrench, type LucideIcon } from 'lucide-react-native';
import { EmptyState } from '@/components/ui/EmptyState';
import { spacing } from '@/constants/layout';

export interface Blocked {
  reason: 'identity' | 'identity_pending' | 'phone' | 'locked' | 'paused';
  /** The reason in the server's or the platform's own words, when it has some. */
  title?: string;
  body?: string;
}

interface Copy {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: { label: string; href: Href };
}

const COPY: Record<Blocked['reason'], Copy> = {
  identity: {
    icon: ShieldCheck,
    title: 'Verify your identity first',
    body: 'Money only goes to accounts in your verified name.',
    action: { label: 'Verify identity', href: '/kyc-verification/verification' },
  },
  identity_pending: {
    icon: Clock,
    title: 'Your identity is being reviewed',
    body: 'You can do this once the review is finished.',
    action: { label: 'See verification', href: '/kyc-verification/verification' },
  },
  phone: {
    icon: Phone,
    title: 'Verify your phone number first',
    body: 'A verified number is needed before money can leave your wallet.',
    action: { label: 'Verify phone number', href: { pathname: '/profile/verify-phone', params: { isEmail: 'phone' } } },
  },
  locked: {
    icon: Lock,
    title: 'Your funds are locked',
    body: 'Unlock them in Settings to withdraw.',
    action: { label: 'Open settings', href: '/settings' },
  },
  paused: { icon: Wrench, title: 'Withdrawals are paused', body: 'Try again later.' },
};

/** Why this screen cannot be used yet, and the way out of it. */
export function BlockedState({ blocked }: { blocked: Blocked }) {
  const router = useRouter();
  const { icon, title, body, action } = COPY[blocked.reason];
  return (
    <View style={styles.root}>
      <EmptyState
        icon={icon}
        title={blocked.title ?? title}
        body={blocked.body ?? body}
        actionLabel={action?.label}
        onAction={action ? () => router.push(action.href) : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({ root: { paddingTop: spacing.xxxl } });
