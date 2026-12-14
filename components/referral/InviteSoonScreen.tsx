import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Clock } from 'lucide-react-native';
import { layout } from '@/constants/layout';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { Screen } from '@/components/ui/Screen';
import { InviteHeadline } from './InviteHeadline';
import { FactsStrip, RulesSections } from './RulesSections';
import { ReferralBar } from './ReferralBar';
import { useReferralNav } from './navigation';
import { POLICY_FACTS } from './programme';

/**
 * What `/invite` shows while `REFERRALS_LIVE` is false: the headline, how it works and the rules, and that the
 * programme is opening soon. No code, link, friends, balance or wallet: none of them exist yet, and nothing here is
 * read from the old mock context. The facts are the ones the policy fixes.
 */
export function InviteSoonScreen() {
  const nav = useReferralNav();

  return (
    <Screen header={<ReferralBar title="Refer & earn" nav={nav} />} testID="invite-soon">
      <View style={styles.stack}>
        <InviteHeadline facts={POLICY_FACTS} />
        <NoticeCard
          icon={Clock}
          title="Refer & earn is opening soon"
          body="Your referral code and link will show here when it opens. Until then, here is how it works."
        />
        <FactsStrip facts={POLICY_FACTS} />
        <RulesSections facts={POLICY_FACTS} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.stackGap + 2, paddingTop: layout.rowGap },
});
