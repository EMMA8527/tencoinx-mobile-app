import { useMemo } from 'react';
import { useRouter } from 'expo-router';

/** Where the referral screens lead. `/invite` stays the entry (Settings opens it). */
export interface ReferralNav {
  back: () => void;
  openInvite: () => void;
  openRules: () => void;
  openFriends: () => void;
  openWallet: () => void;
  openSupport: () => void;
  openVerification: () => void;
}

export function useReferralNav(): ReferralNav {
  const router = useRouter();
  return useMemo<ReferralNav>(
    () => ({
      // A screen opened by a link has nothing behind it: go home instead of doing nothing
      back: () => (router.canGoBack() ? router.back() : router.replace('/(tabs)' as never)),
      openInvite: () => router.push('/invite' as never),
      openRules: () => router.push('/referral/rules' as never),
      openFriends: () => router.push('/referral/friends' as never),
      openWallet: () => router.push('/referral/wallet' as never),
      openSupport: () => router.push('/support/contact-support' as never),
      openVerification: () => router.push('/kyc-verification/verification' as never),
    }),
    [router],
  );
}
