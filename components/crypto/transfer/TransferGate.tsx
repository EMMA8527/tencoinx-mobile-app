import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PauseCircle, ShieldCheck } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { spacing } from '@/constants/layout';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListSkeleton } from '@/components/ui/ListSkeleton';

export type TransferKind = 'send' | 'receive';

const COPY = {
  send: {
    feature: 'cryptoWithdrawalsEnabled',
    paused: 'Crypto sends are paused',
    restricted: 'Crypto sends are restricted on your account',
    verify: 'Verify your identity before you send crypto. It takes a few minutes.',
  },
  receive: {
    feature: 'cryptoDepositsEnabled',
    paused: 'Crypto deposits are paused',
    restricted: 'Crypto deposits are restricted on your account',
    verify: 'Verify your identity before you receive crypto. It takes a few minutes.',
  },
} as const;

export type TransferBlock = 'loading' | 'unavailable' | 'unverified' | null;

/** Why this customer cannot send or receive right now, or null. The server checks the feature switches again. */
export function useTransferBlock(kind: TransferKind): TransferBlock {
  const { isLoading, isVerified } = useAuth();
  const { getRestriction } = useFeatureAccess();
  if (getRestriction(COPY[kind].feature)) return 'unavailable';
  if (isVerified) return null;
  return isLoading ? 'loading' : 'unverified';
}

/** What is shown instead of the form while `useTransferBlock` gives a reason. */
export function TransferGate({ kind, block }: { kind: TransferKind; block: Exclude<TransferBlock, null> }) {
  const router = useRouter();
  const { getRestriction } = useFeatureAccess();
  const copy = COPY[kind];

  if (block === 'loading') return <ListSkeleton variant="list" rows={2} />;

  const restriction = block === 'unavailable' ? getRestriction(copy.feature) : null;
  return (
    <View style={styles.wrap}>
      <Card>
        {restriction ? (
          <EmptyState
            icon={PauseCircle}
            title={
              restriction.scope === 'maintenance'
                ? "We're doing maintenance"
                : restriction.scope === 'account'
                  ? copy.restricted
                  : copy.paused
            }
            body={
              restriction.scope === 'platform' ? 'Try again later.' : restriction.message
            }
            actionLabel={restriction.scope === 'account' ? 'Contact support' : 'Go back'}
            onAction={() => {
              if (restriction.scope === 'account') router.push('/support/contact-support');
              else if (router.canGoBack()) router.back();
              else router.replace('/(tabs)');
            }}
          />
        ) : (
          <EmptyState
            icon={ShieldCheck}
            title="Verify your identity first"
            body={copy.verify}
            actionLabel="Verify identity"
            onAction={() => router.push('/kyc-verification/verification')}
          />
        )}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { paddingTop: spacing.sm } });
