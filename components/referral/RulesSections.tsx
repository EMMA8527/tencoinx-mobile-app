import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowUpFromLine, Info, Infinity as InfinityIcon, Layers, Percent, ShieldCheck, Wallet, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, spacing } from '@/constants/layout';
import { Card } from '@/components/ui/Card';
import { IconWell } from '@/components/ui/IconWell';
import { StatStrip, type StatCell } from '@/components/ui/StatStrip';
import { StepFlow } from '@/components/ui/StepFlow';
import { Text } from '@/components/ui/Text';
import { CommissionTrack } from './CommissionTrack';
import { ValueChip } from './ValueChip';
import { friendsFact, rulesCopy, trackLabel, type ProgrammeFacts, type RuleIcon } from './programme';

const RULE_ICONS: Record<RuleIcon, LucideIcon> = {
  rate: Percent,
  limit: Layers,
  friends: InfinityIcon,
  eligibility: ShieldCheck,
  earnings: Wallet,
  withdrawal: ArrowUpFromLine,
};

export interface FactsStripProps {
  facts: ProgrammeFacts;
  /** A skeleton per figure while the server's figures load. */
  loading?: boolean;
}

/** The programme at a glance: the rate, commissions per friend and, when the server states one, how many friends. */
export function FactsStrip({ facts, loading = false }: FactsStripProps) {
  const friends = friendsFact(facts.friends);
  const cells: StatCell[] = [
    { label: 'Commission rate', value: `${facts.ratePercent}%`, icon: Percent },
    { label: 'Commissions per friend', value: String(facts.perFriend), icon: Layers },
  ];
  // While the server's answer is on its way the third cell is there as a skeleton, so the strip does not change shape
  if (friends || loading) cells.push({ label: 'Friends you can invite', value: friends?.value ?? null, icon: InfinityIcon });
  return <StatStrip cells={cells} loading={loading} accessibilityLabel="Programme at a glance" />;
}

export interface RulesSectionsProps {
  facts: ProgrammeFacts;
}

/** How it works, the key rules, the commission example and the note that matters. Static text from the programme policy. */
export function RulesSections({ facts }: RulesSectionsProps) {
  const { colors } = useTheme();
  const copy = rulesCopy(facts);

  return (
    <View style={styles.stack}>
      <Card style={styles.card}>
        <Text variant="section" accessibilityRole="header" style={styles.cardTitle}>
          How it works
        </Text>
        <StepFlow steps={copy.steps} accessibilityLabel="How it works" />
      </Card>

      <Card style={styles.card}>
        <Text variant="section" accessibilityRole="header" style={styles.cardTitle}>
          Key referral rules
        </Text>
        <View style={[styles.titleRule, { backgroundColor: colors.border }]} />
        {copy.rules.map((rule, index) => (
          <View key={rule.id}>
            {index > 0 ? <View style={[styles.rule, { backgroundColor: colors.border }]} /> : null}
            <View accessible accessibilityLabel={`${rule.title}. ${rule.body}`} style={styles.ruleRow}>
              <IconWell icon={RULE_ICONS[rule.id]} />
              <View style={styles.ruleText} importantForAccessibility="no-hide-descendants">
                <Text variant="bodyStrong">{rule.title}</Text>
                <Text variant="body" color="textSecondary">
                  {rule.body}
                </Text>
              </View>
              {rule.chip ? (
                <View style={styles.chip}>
                  <ValueChip value={rule.chip} />
                </View>
              ) : null}
            </View>
          </View>
        ))}
      </Card>

      <CommissionTrack
        facts={facts}
        caption={copy.exampleCaption}
        example={copy.exampleSentence}
        accessibilityLabel={trackLabel(facts)}
      />

      <Card style={styles.note}>
        <View accessible accessibilityLabel={`Important. ${copy.important}`} style={styles.noteRow}>
          <IconWell icon={Info} />
          <View style={styles.ruleText} importantForAccessibility="no-hide-descendants">
            <Text variant="section">Important</Text>
            <Text variant="body" color="textSecondary">
              {copy.important}
            </Text>
          </View>
        </View>
      </Card>

      <Text variant="body" color="textSecondary" style={styles.finePrint}>
        {copy.finePrint}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.stackGap },
  card: { padding: layout.cardPadding },
  cardTitle: { marginBottom: spacing.md },
  titleRule: { height: layout.hairline },
  chip: { alignSelf: 'center' },
  rule: { height: layout.hairline, marginLeft: 32 + spacing.md },
  ruleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, paddingVertical: spacing.md },
  ruleText: { flex: 1, minWidth: 0, gap: 2 },
  note: { padding: layout.cardPadding },
  noteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  finePrint: { paddingHorizontal: spacing.xs },
});
