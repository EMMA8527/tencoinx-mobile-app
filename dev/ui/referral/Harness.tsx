import React, { useMemo } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { FriendsScreen } from '@/components/referral/FriendsScreen';
import { ReferEarnScreen } from '@/components/referral/ReferEarnScreen';
import { ReferralApiProvider } from '@/components/referral/ReferralApiContext';
import { WalletScreen } from '@/components/referral/WalletScreen';
import { createFixtureApi, type Scenario } from './fixtures';

/**
 * Dev only: mounts one live referral screen on a fixture API, so the screens can be looked at while the app itself
 * still has `REFERRALS_LIVE` off. `?screen=home|friends|wallet&s=<scenario>`.
 */
export function ReferralHarness() {
  const { screen = 'home', s = 'ready' } = useLocalSearchParams<{ screen?: string; s?: string }>();
  // Typed as a Scenario by the dev scripts that open it; an unknown name just gets the ready data
  const api = useMemo(() => createFixtureApi(s as Scenario), [s]);

  return (
    <ReferralApiProvider api={api}>
      {screen === 'friends' ? <FriendsScreen /> : screen === 'wallet' ? <WalletScreen /> : <ReferEarnScreen />}
    </ReferralApiProvider>
  );
}
