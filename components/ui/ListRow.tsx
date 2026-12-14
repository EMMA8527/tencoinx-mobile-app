import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import type { ThemeColorKey } from '@/constants/colors';
import { layout, spacing } from '@/constants/layout';
import { IconWell, type IconWellTone } from './IconWell';
import { PressableScale } from './PressableScale';
import { SwitchMark } from './SwitchMark';
import { StatusChip, type StatusChipProps } from './StatusChip';
import { Text } from './Text';

/** How a trailing value reads: `success` for credits, `gold` for a money highlight, `muted` for a value that did not happen. */
export type ListRowValueTone = 'default' | 'success' | 'gold' | 'muted';

export interface ListRowSwitch {
  value: boolean;
  onValueChange: (next: boolean) => void;
}

interface ListRowBaseProps {
  title: string;
  subtitle?: string;

  /** Leading icon in a 32 pt well. Ignored when `leading` is set. */
  icon?: LucideIcon;
  /** Defaults to `neutral`, or `danger` when `destructive`. */
  iconTone?: IconWellTone;
  /** A custom leading node (an Avatar, a coin logo) in place of the icon well. Keep it 32 pt wide so lines align. */
  leading?: React.ReactNode;

  /** Trailing figure, already formatted ("+₦5,000.00"). Tabular. */
  value?: string;
  valueTone?: ListRowValueTone;
  /** A caption under the value ("≈ $3.20"). Use it or `status`, not both: a row stays two lines tall. */
  subValue?: string;
  /** A status chip under the value. */
  status?: StatusChipProps;
  /** A custom trailing node in place of the value (a pill, a badge). */
  trailing?: React.ReactNode;

  /** Makes the row one touch target. Without it, and without `switch`, the row is read-only. */
  onPress?: () => void;
  /** Show the chevron. Defaults to on when the row has `onPress`, off for switch rows. */
  chevron?: boolean;
  /** A switch slot: the whole row toggles it (one target, announced as a switch). */
  switch?: ListRowSwitch;

  /** Red title and icon, for sign out, delete, close account. Confirm the action in a sheet. */
  destructive?: boolean;
  /** Overrides the spoken label. By default it reads title, subtitle, value, sub-value, status and the reason. */
  accessibilityLabel?: string;
  testID?: string;
}

/**
 * A row is either available, or disabled with a reason: the row never goes quiet without saying why.
 * `disabled` dims it to 40% and keeps `disabledReason` at full strength; `onPressDisabled` lets the screen explain in a toast.
 */
type ListRowAvailabilityProps =
  | { disabled?: false; disabledReason?: undefined; onPressDisabled?: undefined }
  | { disabled: true; disabledReason: string; onPressDisabled?: () => void };

export type ListRowProps = ListRowBaseProps & ListRowAvailabilityProps;

const DISABLED_OPACITY = 0.4;

const VALUE_COLOR: Record<ListRowValueTone, ThemeColorKey> = {
  default: 'text',
  success: 'success',
  gold: 'primaryLight',
  muted: 'textSecondary',
};

function spokenLabel(props: ListRowProps): string {
  const parts = [props.title];
  if (props.subtitle) parts.push(props.subtitle);
  if (props.value) parts.push(props.value);
  if (props.subValue) parts.push(props.subValue);
  if (props.status) parts.push(props.status.label);
  if (props.switch) parts.push(props.switch.value ? 'on' : 'off');
  if (props.disabled && props.disabledReason) parts.push(`unavailable. ${props.disabledReason}`);
  return parts.join(', ');
}

/**
 * One item in a list: 56 tall, a leading icon well, a title and subtitle, and on the right a value, a status, a
 * chevron or a switch. Put rows inside a `ListGroup`, which draws the card and the inset hairlines.
 * A row is one touch target with one spoken label.
 */
export function ListRow(props: ListRowProps) {
  const {
    title,
    subtitle,
    icon,
    iconTone,
    leading,
    value,
    valueTone = 'default',
    subValue,
    status,
    trailing,
    onPress,
    chevron,
    switch: toggle,
    destructive = false,
    disabled = false,
    disabledReason,
    onPressDisabled,
    accessibilityLabel,
    testID,
  } = props;
  const { colors } = useTheme();

  const dim = disabled ? styles.dim : null;
  const showChevron = chevron ?? (Boolean(onPress) && !toggle);
  const label = accessibilityLabel ?? spokenLabel(props);

  const body = (
    <>
      {leading ? (
        <View style={[styles.leading, dim]}>{leading}</View>
      ) : icon ? (
        <View style={dim}>
          <IconWell icon={icon} tone={iconTone ?? (destructive ? 'danger' : 'neutral')} />
        </View>
      ) : null}

      <View style={styles.main}>
        <View style={dim}>
          <Text variant="bodyStrong" color={destructive ? 'danger' : 'text'} numberOfLines={1} importantForAccessibility="no">
            {title}
          </Text>
          {subtitle ? (
            <Text variant="caption" color="textSecondary" numberOfLines={1} importantForAccessibility="no">
              {subtitle}
            </Text>
          ) : null}
        </View>
        {/* The reason stays at full strength: it is the one thing the user needs from a dimmed row */}
        {disabled && disabledReason ? (
          <Text variant="caption" color="textSecondary" importantForAccessibility="no">
            {disabledReason}
          </Text>
        ) : null}
      </View>

      {value || subValue || status ? (
        <View style={[styles.end, dim]} importantForAccessibility="no-hide-descendants">
          {value ? (
            <Text
              variant="figure"
              color={VALUE_COLOR[valueTone]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              align="right"
            >
              {value}
            </Text>
          ) : null}
          {status ? (
            <View style={styles.status}>
              <StatusChip {...status} />
            </View>
          ) : subValue ? (
            <Text variant="caption" color="textSecondary" tabular numberOfLines={1} align="right">
              {subValue}
            </Text>
          ) : null}
        </View>
      ) : null}

      {trailing ? <View style={dim}>{trailing}</View> : null}
      {toggle ? <SwitchMark on={toggle.value} disabled={disabled} /> : null}
      {showChevron ? (
        <ChevronRight size={18} color={colors.textSecondary} strokeWidth={1.75} style={dim} />
      ) : null}
    </>
  );

  if (!onPress && !toggle) {
    return (
      <View testID={testID} accessible accessibilityLabel={label} style={styles.row}>
        {body}
      </View>
    );
  }

  // A disabled row with an explainer stays tappable: it speaks its reason instead of doing the thing
  const explains = disabled && onPressDisabled !== undefined;
  const handlePress = disabled ? onPressDisabled : toggle ? () => toggle.onValueChange(!toggle.value) : onPress;

  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={label}
      accessibilityRole={toggle ? 'switch' : 'button'}
      accessibilityState={toggle ? { checked: toggle.value, disabled } : { disabled }}
      disabled={disabled && !explains}
      haptic={!disabled}
      onPress={handlePress}
      contentStyle={styles.row}
    >
      {body}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.listRowHeight,
    paddingVertical: spacing.sm,
    paddingHorizontal: layout.cardPadding,
  },
  leading: { width: 32, alignItems: 'center', justifyContent: 'center' },
  main: { flex: 1, minWidth: 0, gap: 2 },
  end: { alignItems: 'flex-end', gap: 2, flexShrink: 0, maxWidth: '50%' },
  dim: { opacity: DISABLED_OPACITY },
  status: { alignSelf: 'flex-end' },
});
