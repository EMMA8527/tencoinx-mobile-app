import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Check, X } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import type { ThemeColors } from '@/constants/colors';
import { layout, radii, spacing } from '@/constants/layout';
import { Text } from './Text';

/** `done`: finished. `current`: happening now. `waiting`: not started. `failed`: stopped here. */
export type StepState = 'done' | 'current' | 'waiting' | 'failed';

export interface Step {
  /** Two or three words, a verb or a short noun phrase. */
  title: string;
  /** One line of explanation. */
  description?: string;
  /** A time or a reference under the description ("14:32"), already formatted. */
  meta?: string;
  /**
   * Leave out on every step for a plain numbered sequence ("How it works"). Set it on every step to show progress,
   * such as an order moving through its stages.
   */
  state?: StepState;
}

export interface StepFlowProps {
  steps: readonly Step[];
  /** Spoken name of the list: "How it works", "Order progress". */
  accessibilityLabel: string;
  testID?: string;
}

const CIRCLE = 24;

const STATE_WORD: Record<StepState, string> = {
  done: 'done',
  current: 'in progress',
  waiting: 'waiting',
  failed: 'failed',
};

function stepLabel(step: Step, index: number, total: number): string {
  const parts = [`Step ${index + 1} of ${total}`, step.title];
  if (step.description) parts.push(step.description);
  if (step.meta) parts.push(step.meta);
  if (step.state) parts.push(STATE_WORD[step.state]);
  return parts.join(', ');
}

/**
 * A numbered, vertical sequence joined by a thin line. The digit circles are decorative and hidden from screen
 * readers; each step is read once as "Step 2 of 4, title, description, state". It does not animate.
 */
export function StepFlow({ steps, accessibilityLabel, testID }: StepFlowProps) {
  return (
    <View testID={testID} accessibilityRole="list" accessibilityLabel={accessibilityLabel}>
      {steps.map((step, index) => (
        <StepRow
          // Steps are a fixed sequence: the position is the identity
          key={`${index}-${step.title}`}
          step={step}
          index={index}
          total={steps.length}
          last={index === steps.length - 1}
        />
      ))}
    </View>
  );
}

function StepRow({ step, index, total, last }: { step: Step; index: number; total: number; last: boolean }) {
  const { colors } = useTheme();
  const state = step.state;
  const lineColor = state === 'done' ? colors.success : colors.borderStrong;
  const titleColor = state === 'waiting' ? 'textSecondary' : state === 'failed' ? 'danger' : 'text';

  return (
    <View accessible accessibilityRole="text" accessibilityLabel={stepLabel(step, index, total)} style={styles.row}>
      <View style={styles.rail} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <StepMark index={index} state={state} colors={colors} />
        {last ? null : <View style={[styles.line, { backgroundColor: lineColor }]} />}
      </View>
      <View style={[styles.copy, last ? null : styles.copyGap]} importantForAccessibility="no-hide-descendants">
        <Text variant="bodyStrong" color={titleColor}>
          {step.title}
        </Text>
        {step.description ? (
          <Text variant="caption" color="textSecondary">
            {step.description}
          </Text>
        ) : null}
        {step.meta ? (
          <Text variant="caption" color="textSecondary" tabular>
            {step.meta}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** The 24 pt circle. Gold wash with the digit (a plain sequence or the current step), a check, a cross, or a hollow ring. */
function StepMark({ index, state, colors }: { index: number; state: StepState | undefined; colors: ThemeColors }) {
  if (state === 'done') {
    return (
      <View style={[styles.circle, { backgroundColor: colors.successSoft, borderColor: colors.success }]}>
        <Check size={14} color={colors.success} strokeWidth={2.25} />
      </View>
    );
  }
  if (state === 'failed') {
    return (
      <View style={[styles.circle, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}>
        <X size={14} color={colors.danger} strokeWidth={2.25} />
      </View>
    );
  }
  if (state === 'waiting') {
    return (
      <View style={[styles.circle, { borderColor: colors.borderStrong }]}>
        <Text variant="bodyStrong" color="textSecondary" tabular maxFontSizeMultiplier={1}>
          {index + 1}
        </Text>
      </View>
    );
  }
  // Plain sequence, or the current step: the wash sits over `surface` so the gold digit keeps its contrast
  return (
    <View style={[styles.circle, { backgroundColor: colors.surface, borderColor: colors.primaryBorder }]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.primarySoft }]} />
      <Text variant="bodyStrong" color="primaryLight" tabular maxFontSizeMultiplier={1}>
        {index + 1}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  rail: { width: CIRCLE, alignItems: 'center' },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: radii.full,
    borderWidth: layout.hairline,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  line: { width: layout.hairline, flex: 1, marginTop: 2, marginBottom: 2 },
  copy: { flex: 1, gap: 2, paddingTop: 3 },
  copyGap: { paddingBottom: spacing.md },
});
