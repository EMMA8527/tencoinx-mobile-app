import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';
import { Check, Search, SearchX, X } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { typography } from '@/constants/typography';
import { BottomSheet } from './BottomSheet';
import { EmptyState } from './EmptyState';
import { ErrorBanner } from './ErrorBanner';
import { IconButton } from './IconButton';
import { PressableScale } from './PressableScale';
import { Skeleton } from './Skeleton';
import { Text } from './Text';

export interface PickerSheetProps<T> {
  visible: boolean;
  onClose: () => void;
  /** Runs after the sheet has left the screen (open the next sheet here). */
  onClosed?: () => void;
  /** "Choose a bank". */
  title: string;
  items: readonly T[];
  keyOf: (item: T) => string;
  titleOf: (item: T) => string;
  subtitleOf?: (item: T) => string | undefined;
  /** A logo, flag or icon well, up to 32 pt. Decorative: the row is read by its title. */
  leadingOf?: (item: T) => React.ReactNode;
  /** Extra words that find a row but are not shown (a country's dial code, a bank's short name). */
  keywordsOf?: (item: T) => string;
  /** Key of the current choice. */
  selectedKey?: string | null;
  /** The sheet closes itself after a choice. */
  onSelect: (item: T) => void;
  /** Off for short lists. Default true. */
  searchable?: boolean;
  /** Label and placeholder of the search field: "Search banks". */
  searchLabel?: string;
  loading?: boolean;
  /** Names the cause and the fix. Shown with Retry, above any rows already loaded. */
  error?: string | null;
  onRetry?: () => void;
  /** When `items` itself is empty. */
  emptyTitle?: string;
  emptyBody?: string;
  testID?: string;
}

const SKELETON_ROWS = 6;

/** A single-choice list in a sheet, virtualised, with search. */
export function PickerSheet<T>({ visible, onClose, onClosed, title, searchable = true, testID, ...body }: PickerSheetProps<T>) {
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      onClosed={onClosed}
      title={title}
      scroll={false}
      size={searchable ? 'tall' : 'auto'}
      contentStyle={styles.body}
      testID={testID}
    >
      {/* Its own component, so the search text starts empty every time the sheet opens */}
      <PickerBody {...body} title={title} searchable={searchable} onClose={onClose} testID={testID} />
    </BottomSheet>
  );
}

/** Lower case without accents, so "cote" finds "Côte d'Ivoire". */
function fold(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

type PickerBodyProps<T> = Omit<PickerSheetProps<T>, 'visible' | 'onClosed'>;

function PickerBody<T>({
  onClose,
  title,
  items,
  keyOf,
  titleOf,
  subtitleOf,
  leadingOf,
  keywordsOf,
  selectedKey,
  onSelect,
  searchable,
  searchLabel = 'Search',
  loading = false,
  error,
  onRetry,
  emptyTitle = 'Nothing to choose from yet',
  emptyBody,
  testID,
}: PickerBodyProps<T>) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const needle = fold(query.trim());

  // O(total text) per keystroke; the lists are hundreds of rows at most
  const matches = useMemo(() => {
    if (needle.length === 0) return items;
    return items.filter((item) =>
      fold(`${titleOf(item)} ${subtitleOf?.(item) ?? ''} ${keywordsOf?.(item) ?? ''}`).includes(needle),
    );
  }, [items, needle, titleOf, subtitleOf, keywordsOf]);

  const choose = (item: T) => {
    onSelect(item);
    onClose();
  };

  const showSkeleton = loading && items.length === 0;

  const empty =
    items.length > 0 ? (
      <EmptyState icon={SearchX} title={`No match for "${query.trim()}"`} body="Check the spelling, or try a shorter word." />
    ) : error ? null : (
      <EmptyState icon={SearchX} title={emptyTitle} body={emptyBody} />
    );

  return (
    <>
      {searchable ? (
        <SheetSearchField
          value={query}
          onChangeText={setQuery}
          label={searchLabel}
          testID={testID ? `${testID}-search` : undefined}
        />
      ) : null}
      {error ? <ErrorBanner message={error} onRetry={onRetry} /> : null}
      {showSkeleton ? (
        <View accessible accessibilityLabel="Loading" accessibilityState={{ busy: true }}>
          {Array.from({ length: SKELETON_ROWS }, (_unused, index) => (
            <View key={index} style={styles.row}>
              <Skeleton width={layout.coinLogoRow} height={layout.coinLogoRow} radius={radii.full} />
              <Skeleton width={index % 2 === 0 ? '55%' : '40%'} height={spacing.md} />
            </View>
          ))}
        </View>
      ) : (
        <FlatList
          data={matches}
          keyExtractor={keyOf}
          accessibilityRole="radiogroup"
          accessibilityLabel={title}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          initialNumToRender={14}
          style={styles.list}
          ListEmptyComponent={empty}
          renderItem={({ item }) => {
            const key = keyOf(item);
            const selected = key === selectedKey;
            const subtitle = subtitleOf?.(item);
            return (
              <PressableScale
                accessibilityRole="radio"
                accessibilityLabel={subtitle ? `${titleOf(item)}, ${subtitle}` : titleOf(item)}
                accessibilityState={{ checked: selected }}
                onPress={() => choose(item)}
                contentStyle={[styles.row, styles.divider, { borderBottomColor: colors.border }]}
                testID={testID ? `${testID}-${key}` : undefined}
              >
                {leadingOf ? <View style={styles.leading}>{leadingOf(item)}</View> : null}
                <View style={styles.copy}>
                  <Text variant="bodyStrong" numberOfLines={1}>
                    {titleOf(item)}
                  </Text>
                  {subtitle ? (
                    <Text variant="caption" color="textSecondary" numberOfLines={1}>
                      {subtitle}
                    </Text>
                  ) : null}
                </View>
                {selected ? <Check size={20} color={colors.tint} strokeWidth={2} /> : null}
              </PressableScale>
            );
          }}
        />
      )}
    </>
  );
}

interface SheetSearchFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  label: string;
  testID?: string;
}

function SheetSearchField({ value, onChangeText, label, testID }: SheetSearchFieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={[
        styles.search,
        { backgroundColor: colors.inputBg, borderColor: focused ? colors.tint : colors.borderStrong },
        focused ? styles.searchFocused : null,
      ]}
    >
      <Search size={18} color={colors.textSecondary} strokeWidth={1.75} />
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel={label}
        placeholder={label}
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.tint}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        inputMode="search"
        maxLength={60}
        style={[typography.body, styles.searchInput, { color: colors.text }]}
      />
      {value.length > 0 ? (
        <IconButton
          icon={X}
          variant="plain"
          color="textSecondary"
          accessibilityLabel="Clear search"
          onPress={() => onChangeText('')}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md },
  list: { flexGrow: 0, flexShrink: 1 },
  row: { minHeight: layout.listRowHeight, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  divider: { borderBottomWidth: layout.hairline },
  leading: { width: layout.coinLogoRow, minHeight: layout.coinLogoRow, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  search: {
    height: layout.inputHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.md,
    borderRadius: radii.input,
    borderWidth: layout.hairline,
  },
  searchFocused: { borderWidth: 1.5 },
  // The field's own gold outline is the focus ring
  searchInput: { flex: 1, height: '100%', minWidth: 0, outlineStyle: 'solid', outlineWidth: 0 },
});
