// TEMPORARY, never committed: shows the live referral screens on dev/ui/referral fixtures for screenshots
// (REFERRALS_LIVE stays false in the app). Deleted by the Lead with the other zz- dev routes.
import React from 'react';
import { ReferralHarness } from '@/dev/ui/referral/Harness';

export default function ReferralDevRoute() {
  return <ReferralHarness />;
}
