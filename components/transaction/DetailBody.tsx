import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, type LucideIcon } from 'lucide-react-native';
import { Card } from '@/components/ui/Card';
import { DetailRows } from '@/components/ui/DetailRows';
import { HeroCard } from '@/components/ui/HeroCard';
import { IconWell, type IconWellTone } from '@/components/ui/IconWell';
import { InfoLine } from '@/components/ui/InfoLine';
import { StatusChip } from '@/components/ui/StatusChip';
import { StepFlow } from '@/components/ui/StepFlow';
import { Text } from '@/components/ui/Text';
import type { ThemeColorKey } from '@/constants/colors';
import { layout, spacing } from '@/constants/layout';
import type { DetailModel } from './detail';
import type { StatusTone } from './types';

const DIRECTION_ICON: Record<DetailModel['direction'], LucideIcon> = {
  in: ArrowDownLeft,
  out: ArrowUpRight,
  exchange: ArrowLeftRight,
};

const WELL_TONE: Record<StatusTone, IconWellTone> = {
  success: 'success',
  warning: 'gold',
  danger: 'danger',
  neutral: 'neutral',
};

/** What the amount is drawn in: green only for money that arrived, grey for money that never moved. */
function amountColor(detail: DetailModel): ThemeColorKey {
  if (detail.status.tone === 'danger') return 'textSecondary';
  return detail.direction === 'in' && detail.status.tone === 'success' ? 'success' : 'text';
}

/** The hero: what it is, the signed amount, its status and when it happened. The screen's one gold border. */
export function DetailHero({ detail }: { detail: DetailModel }) {
  const { status } = detail;
  const spoken = [detail.kindLabel, detail.title, detail.amount, status.label, detail.time].filter(Boolean).join(', ');
  const showTitle = detail.title.trim().toLowerCase() !== detail.kindLabel.trim().toLowerCase();

  return (
    <HeroCard accessible accessibilityLabel={spoken} style={styles.hero} testID="detail-hero">
      {/* HeroCard's own content box does not centre its children */}
      <View style={styles.heroInner}>
        <IconWell icon={DIRECTION_ICON[detail.direction]} tone={WELL_TONE[status.tone]} size="lg" />
        <View style={styles.heroText}>
          <Text variant="caption" color="textSecondary" align="center" importantForAccessibility="no">
            {detail.kindLabel}
          </Text>
          {showTitle ? (
            <Text variant="headline" align="center" numberOfLines={2} importantForAccessibility="no">
              {detail.title}
            </Text>
          ) : null}
        </View>
        <Text
          variant="display"
          color={amountColor(detail)}
          align="center"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          importantForAccessibility="no"
          style={styles.amount}
        >
          {detail.amount}
        </Text>
        {/* The chip aligns itself to the start of its parent: a box around it lets the hero centre it */}
        <View>
          <StatusChip label={status.label} tone={status.tone} />
        </View>
        {detail.time ? (
          <Text variant="caption" color="textSecondary" align="center" importantForAccessibility="no">
            {detail.time}
          </Text>
        ) : null}
      </View>
    </HeroCard>
  );
}

/** What the status means and what happens next, in the words of `status.ts`. */
export function StatusExplainer({ detail }: { detail: DetailModel }) {
  const { status } = detail;
  return (
    <Card style={styles.explainer} testID="status-explainer">
      <View
        accessible
        accessibilityLabel={[status.meaning, status.next].filter(Boolean).join(' ')}
        style={styles.explainerText}
      >
        <Text variant="bodyStrong" importantForAccessibility="no">
          {status.meaning}
        </Text>
        {status.next ? (
          <Text variant="body" color="textSecondary" importantForAccessibility="no">
            {status.next}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}

/** Money taken back after the bank paid a withdrawal we had already returned: how much, and why. */
export function TakenBack({ detail: { takenBack } }: { detail: DetailModel }) {
  if (takenBack === null) return null;
  return (
    <View style={styles.section} testID="detail-taken-back">
      <DetailRows rows={[{ label: 'Taken back', value: takenBack.amount, emphasis: true }]} />
      <InfoLine text={takenBack.why} />
    </View>
  );
}

/** The stages of a trade, with where it is now. */
export function TradeProgress({ detail }: { detail: DetailModel }) {
  if (detail.steps.length === 0) return null;
  return (
    <View style={styles.section}>
      <Text variant="bodyStrong" color="textSecondary" accessibilityRole="header" style={styles.sectionHeader}>
        Progress
      </Text>
      <Card style={styles.steps}>
        <StepFlow
          accessibilityLabel="Order progress"
          steps={detail.steps.map((step) => ({
            title: step.title,
            description: step.description ?? undefined,
            state: step.state,
          }))}
        />
      </Card>
    </View>
  );
}

/** The label and value sections of the detail. */
export function DetailSections({ detail }: { detail: DetailModel }) {
  return (
    <>
      {detail.sections.map((section) => (
        <View key={section.header ?? 'main'} style={styles.section}>
          {section.header ? (
            <Text variant="bodyStrong" color="textSecondary" accessibilityRole="header" style={styles.sectionHeader}>
              {section.header}
            </Text>
          ) : null}
          <DetailRows rows={section.rows} />
        </View>
      ))}
      {detail.explorer === null &&
      detail.sections.some((s) => s.rows.some((r) => r.label === 'Transaction hash' && r.value)) ? (
        <InfoLine text="No block explorer link for this network. Copy the hash to look it up." />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  hero: { padding: layout.heroPadding },
  heroInner: { alignItems: 'center', gap: spacing.sm },
  heroText: { alignItems: 'center', gap: 2, alignSelf: 'stretch' },
  amount: { alignSelf: 'stretch' },
  explainer: { padding: layout.cardPadding },
  explainerText: { gap: spacing.xs },
  section: { gap: spacing.sm },
  sectionHeader: { paddingHorizontal: spacing.xs },
  steps: { padding: layout.cardPadding },
});
