import { useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useApi } from '@/contexts/ApiContext';
import { usePayApi } from '@/contexts/app/PayApiContext';
import { useAuth } from '@/contexts/AuthContext';
import { parsePayoutAccounts, payoutRulesFor, type PayoutRules } from './payoutAccount';

/** The saved payout accounts, shared by the withdraw and payment methods screens. Keyed by user, so a second person
 * signing in on this phone never sees the first one's accounts. */
export function usePayoutAccounts() {
  const { userPayoutAccountsQuery } = usePayApi();
  const { userProfile } = useAuth();
  const queryClient = useQueryClient();
  const userId = userProfile?.id;
  const queryKey = useMemo(() => ['api', 'payout-accounts', userId], [userId]);

  const query = useQuery({
    queryKey,
    queryFn: async () => parsePayoutAccounts(await userPayoutAccountsQuery()),
    enabled: userId !== undefined,
    retry: 1,
  });

  const refresh = useCallback(() => queryClient.invalidateQueries({ queryKey }), [queryClient, queryKey]);

  return {
    /** Undefined until the first answer. The last good list stays while a refresh fails. */
    accounts: query.data,
    error: query.error,
    refetch: query.refetch,
    refresh,
  };
}

export interface PayoutCountry {
  rules: PayoutRules | null;
  /** The wallet's currency, as the server reports it. */
  currencyCode: string | undefined;
}

/** What the customer's country allows for payouts. */
export function usePayoutCountry(): PayoutCountry {
  const { fiatCurrencies, overview } = useApi();
  const { userProfile } = useAuth();
  const countryCode = userProfile?.profile?.countryCode;
  const currencyCode = overview?.wallet?.currency || userProfile?.profile?.currencyCode || undefined;
  const rules = useMemo(
    () => payoutRulesFor(fiatCurrencies, countryCode, currencyCode),
    [fiatCurrencies, countryCode, currencyCode],
  );
  return { rules, currencyCode };
}

export type IdentityGate = 'identity' | 'identity_pending' | 'phone' | null;

/**
 * What the server still needs before it will link or pay an account: a verified identity (the profile's own flag; an
 * approved status alone is refused) and a verified phone. Null when nothing is missing or the profile is not loaded.
 */
export function useIdentityGate(): IdentityGate {
  const { userProfile, verification } = useAuth();
  const profile = userProfile?.profile;
  if (!profile) return null;
  if (!profile.identityVerified) return verification.status === 'pending' ? 'identity_pending' : 'identity';
  return profile.phoneVerified ? null : 'phone';
}
