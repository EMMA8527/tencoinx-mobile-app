import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Clock, Globe, PauseCircle, Phone, ShieldCheck, Wallet, type LucideIcon } from 'lucide-react-native';
import { useIdentityGate } from '@/components/pay/methods/usePayout';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { spacing } from '@/constants/layout';
import { EmptyState } from '@/components/ui/EmptyState';

export interface SellBlock {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: { label: string; href: Href };
}

export const COUNTRY_BLOCK: SellBlock = {
  icon: Globe,
  title: "Selling isn't open in your country yet",
  body: 'You can still hold, send and receive your crypto.',
};

export function nothingToSell(listed: readonly { symbol: string }[]): SellBlock {
  return listed.length === 0
    ? { icon: PauseCircle, title: 'No coin is open for sale right now', body: 'Check again later.' }
    : {
        icon: Wallet,
        title: 'You have no coins to sell yet',
        body: `You can sell ${listed.map(({ symbol }) => symbol).join(', ')} once you have a balance on a network we support.`,
        action: { label: 'Receive crypto', href: '/crypto/receive' },
      };
}

/** Why this customer cannot start a sale, or null. The server checks all of it again on every sale. */
export function useSellBlock(): SellBlock | null {
  const { getRestriction } = useFeatureAccess();
  const identity = useIdentityGate();

  // A sale is a trade and a crypto withdrawal: the server needs both switches on (RequirePlatformFeature on /crypto/sell)
  const restriction = getRestriction('tradingEnabled') ?? getRestriction('cryptoWithdrawalsEnabled');
  if (restriction) {
    switch (restriction.scope) {
      case 'maintenance':
        return { icon: PauseCircle, title: "We're doing maintenance", body: restriction.message };
      case 'platform':
        return { icon: PauseCircle, title: 'Selling is paused', body: 'Your crypto is safe in your wallet. Try again later.' };
      case 'account':
        return {
          icon: PauseCircle,
          title: 'Selling is restricted on your account',
          body: restriction.message,
          action: { label: 'Contact support', href: '/support/contact-support' },
        };
      default: {
        const unreachable: never = restriction.scope;
        throw new Error(`Unhandled restriction ${String(unreachable)}`);
      }
    }
  }
  switch (identity) {
    case 'identity':
      return {
        icon: ShieldCheck,
        title: 'Verify your identity first',
        body: 'A sale is paid only to a bank account in your verified name.',
        action: { label: 'Verify identity', href: '/kyc-verification/verification' },
      };
    case 'identity_pending':
      return {
        icon: Clock,
        title: 'Your identity is being reviewed',
        body: 'You can sell once the review is finished.',
        action: { label: 'See verification', href: '/kyc-verification/verification' },
      };
    case 'phone':
      return {
        icon: Phone,
        title: 'Verify your phone number first',
        body: 'A verified number is needed before you can sell.',
        action: { label: 'Verify phone number', href: { pathname: '/profile/verify-phone', params: { isEmail: 'phone' } } },
      };
    case null:
      return null;
    default: {
      const unreachable: never = identity;
      throw new Error(`Unhandled identity gate ${String(unreachable)}`);
    }
  }
}

export function SellGate({ block }: { block: SellBlock }) {
  const router = useRouter();
  const { action } = block;
  return (
    <View style={styles.root}>
      <EmptyState
        icon={block.icon}
        title={block.title}
        body={block.body}
        actionLabel={action?.label}
        onAction={action ? () => router.push(action.href) : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({ root: { paddingTop: spacing.xxxl } });
