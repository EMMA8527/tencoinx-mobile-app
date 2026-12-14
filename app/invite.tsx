import React from 'react';
import { InviteSoonScreen } from '@/components/referral/InviteSoonScreen';
import { ReferEarnScreen } from '@/components/referral/ReferEarnScreen';
import { REFERRALS_LIVE } from '@/components/referral/live';

/** Refer & earn. Settings opens this route. Until the referral backend exists it shows the rules and "opening soon". */
export default function InviteRoute() {
  return REFERRALS_LIVE ? <ReferEarnScreen /> : <InviteSoonScreen />;
}
