import React from 'react';
import { Redirect } from 'expo-router';
import { FriendsScreen } from '@/components/referral/FriendsScreen';
import { REFERRALS_LIVE } from '@/components/referral/live';

/** My referrals. Not open until the programme is: it leads back to Refer & earn. */
export default function ReferralFriendsRoute() {
  return REFERRALS_LIVE ? <FriendsScreen /> : <Redirect href="/invite" />;
}
