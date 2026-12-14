import React from 'react';
import { Redirect } from 'expo-router';
import { WalletScreen } from '@/components/referral/WalletScreen';
import { REFERRALS_LIVE } from '@/components/referral/live';

/** The referral wallet. Not open until the programme is: it leads back to Refer & earn. */
export default function ReferralWalletRoute() {
  return REFERRALS_LIVE ? <WalletScreen /> : <Redirect href="/invite" />;
}
