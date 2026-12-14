import React from 'react';
import { StyleSheet, View } from 'react-native';
import { layout, spacing } from '@/constants/layout';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { REFERRALS_LIVE } from './live';
import { FactsStrip, RulesSections } from './RulesSections';
import { ReferralBar } from './ReferralBar';
import { useReferralNav } from './navigation';
import { rulesCopy } from './programme';
import { useProgrammeFacts, useReferralSummary } from './useReferralData';

/**
 * The reading screen: what the programme is, in plain words. Always available. The figures are the server's when the
 * programme is live and its summary has arrived; until then (and always while it is not live) they are the two the
 * policy fixes, 20% and five commissions per friend, as text.
 */
export function RulesScreen() {
  const nav = useReferralNav();
  const summary = useReferralSummary(REFERRALS_LIVE);
  const facts = useProgrammeFacts(summary.data);

  return (
    <Screen header={<ReferralBar title="Referral rules" nav={nav} />} testID="referral-rules">
      <View style={styles.stack}>
        <Text variant="body" color="textSecondary" style={styles.intro}>
          {rulesCopy(facts).intro}
        </Text>
        <FactsStrip facts={facts} />
        <RulesSections facts={facts} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.stackGap + 2, paddingTop: layout.rowGap },
  intro: { paddingHorizontal: spacing.xs },
});
