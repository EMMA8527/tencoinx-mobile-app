import React, { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Search, X } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';
import { typography } from '@/constants/typography';
import { IconButton } from '@/components/ui/IconButton';

export interface SearchFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  /** Also the accessible name: a placeholder never stands in for a label. */
  label: string;
  autoFocus?: boolean;
  testID?: string;
}

/** A search input: 48 tall, `inputBg`, a `borderStrong` outline that turns to a 1.5 pt gold one on focus. */
export function SearchField({ value, onChangeText, label, autoFocus = false, testID }: SearchFieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View
      style={[
        styles.field,
        { backgroundColor: colors.inputBg, borderColor: focused ? colors.tint : colors.borderStrong },
        focused ? styles.focused : null,
      ]}
    >
      <Search size={18} color={colors.textSecondary} strokeWidth={1.75} />
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoFocus={autoFocus}
        accessibilityLabel={label}
        placeholder={label}
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.tint}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        inputMode="search"
        maxLength={40}
        style={[styles.input, typography.body, { color: colors.text }]}
      />
      {value.length > 0 ? (
        <IconButton
          icon={X}
          variant="plain"
          color="textSecondary"
          accessibilityLabel="Clear search"
          onPress={() => onChangeText('')}
          style={styles.clear}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    height: layout.inputHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 12,
    borderRadius: radii.input,
    borderWidth: layout.hairline,
  },
  focused: { borderWidth: 1.5 },
  input: { flex: 1, height: '100%', minWidth: 0, outlineStyle: 'none' as never },
  clear: { marginRight: 0 },
});
