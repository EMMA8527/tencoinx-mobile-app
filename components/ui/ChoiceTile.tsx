import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Check, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { useAnnounceError } from './FieldShell';
import { useFormFieldTarget } from './formFocus';
import { GoldWash } from './GoldWash';
import { IconWell } from './IconWell';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export interface ChoiceTileProps {
  label: string;
  /** A line under the label at 13: "Online payments only". */
  description?: string;
  /** A 32 pt neutral icon well at the left (type tiles). Network tiles leave it out. */
  icon?: LucideIcon;
  selected: boolean;
  onPress: () => void;
  /** Unavailable. Label, icon and ring drop to 40% and `disabledReason` stays at full strength. The tile stays focusable. */
  disabled?: boolean;
  /** What is true, neutral: "Not available for USD cards". Never "You can't". */
  disabledReason?: string;
  /** Called when a disabled tile is tapped (a toast saying `disabledReason`). */
  onPressDisabled?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** The radio ring is 20, like the checkbox box. */
const RING = 20;

/**
 * One option of a ChoiceGroup: `surface`, a hairline `border`, radius 12, at least 56 tall. Selected is the FilterChip's
 * "on" recipe: a `primarySoft` wash, `primaryBorder`, a `primaryLight` label, a `tint` check in the ring. Never a solid gold fill.
 * Use it inside `ChoiceGroup`, which makes the set a radiogroup.
 */
export function ChoiceTile({
  label,
  description,
  icon,
  selected,
  onPress,
  disabled = false,
  disabledReason,
  onPressDisabled,
  style,
  testID,
}: ChoiceTileProps) {
  const { colors } = useTheme();

  return (
    <PressableScale
      testID={testID}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityHint={disabled ? (disabledReason ?? description) : description}
      accessibilityState={{ checked: selected, disabled }}
      haptic={!disabled}
      onPress={disabled ? onPressDisabled : onPress}
      style={style}
      contentStyle={[
        styles.content,
        { backgroundColor: colors.surface, borderColor: selected && !disabled ? colors.primaryBorder : colors.border },
      ]}
    >
      {selected && !disabled ? <GoldWash /> : null}
      <View style={[styles.main, disabled ? styles.dim : null]}>
        {icon ? <IconWell icon={icon} tone={selected && !disabled ? 'gold' : 'neutral'} /> : null}
        <View style={styles.copy}>
          <Text variant="bodyStrong" color={selected && !disabled ? 'primaryLight' : 'text'} numberOfLines={2}>
            {label}
          </Text>
          {description && !(disabled && disabledReason) ? (
            <Text variant="body" color="textSecondary">
              {description}
            </Text>
          ) : null}
        </View>
        <View
          style={[
            styles.ring,
            { borderColor: selected && !disabled ? colors.tint : colors.borderStrong },
          ]}
        >
          {selected ? <Check size={14} color={colors.tint} strokeWidth={3} /> : null}
        </View>
      </View>
      {disabled && disabledReason ? (
        <Text variant="caption" color="textSecondary">
          {disabledReason}
        </Text>
      ) : null}
    </PressableScale>
  );
}

export interface ChoiceOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  icon?: LucideIcon;
  disabled?: boolean;
  disabledReason?: string;
}

export interface ChoiceGroupProps<T extends string> {
  options: readonly ChoiceOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  /** Names the group for screen readers: "Card network". */
  accessibilityLabel: string;
  /** 2 puts tiles two to a row with an 8 gap (network tiles); 1 stacks full-width rows (type tiles). Default 1. */
  columns?: 1 | 2;
  /** A failed choice, shown under the group in `danger` `caption`. */
  error?: string;
  /** Called with the option when a disabled tile is tapped; show its reason in a toast. */
  onPressDisabled?: (option: ChoiceOption<T>) => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** A radiogroup of ChoiceTiles. Choosing one selects it and clears the others at once. Up to six options; more belong in a picker. */
export function ChoiceGroup<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
  columns = 1,
  error,
  onPressDisabled,
  style,
  testID,
}: ChoiceGroupProps<T>) {
  const targetRef = useFormFieldTarget(Boolean(error));
  useAnnounceError(error);

  return (
    <View ref={targetRef} style={style}>
      <View
        testID={testID}
        accessibilityRole="radiogroup"
        accessibilityLabel={accessibilityLabel}
        style={styles.group}
      >
        {options.map((option) => (
          <ChoiceTile
            key={option.value}
            label={option.label}
            description={option.description}
            icon={option.icon}
            selected={option.value === value}
            disabled={option.disabled}
            disabledReason={option.disabledReason}
            onPress={() => onChange(option.value)}
            onPressDisabled={onPressDisabled ? () => onPressDisabled(option) : undefined}
            style={columns === 2 ? styles.half : styles.full}
          />
        ))}
      </View>
      {error ? (
        <Text variant="caption" color="danger" accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { flexDirection: 'row', flexWrap: 'wrap', gap: layout.rowGap },
  // Two to a row: each takes just under half so the 8 gap fits
  half: { flexBasis: '48%', flexGrow: 1 },
  full: { flexBasis: '100%' },
  content: {
    minHeight: layout.listRowHeight,
    borderRadius: radii.card,
    borderWidth: layout.hairline,
    padding: layout.cardPadding,
    overflow: 'hidden',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  main: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  copy: { flex: 1, gap: 2 },
  ring: {
    width: RING,
    height: RING,
    borderRadius: radii.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dim: { opacity: 0.4 },
  error: { marginTop: spacing.xs },
});
