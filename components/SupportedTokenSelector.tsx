import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  FlatList,
  TextInput,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { Search, X } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { DisplayToken } from '@/types/crypto';

interface TokenSelectorProps {
  tokens: DisplayToken[];
  visible: boolean;
  onClose: () => void;
  onSelect: (coin: DisplayToken) => void;
  title?: string;
  loading?: boolean;
  emptyMessage?: string;
}

export default React.memo(function TokenSelector({
  tokens,
  visible,
  onClose,
  onSelect,
  title = 'Select Token',
  loading = false,
  emptyMessage = 'No assets available.',
}: TokenSelectorProps) {
  const { colors } = useTheme();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return tokens;
    const q = search.toLowerCase();
    return tokens.filter(c =>
      c.name.toLowerCase().includes(q) || c.symbol.toLowerCase().includes(q)
    );
  }, [search, tokens]);

  const handleSelect = useCallback((token: DisplayToken) => {
    onSelect(token);
    setSearch('');
    onClose();
  }, [onSelect, onClose]);

  const renderItem = useCallback(({ item }: { item: DisplayToken }) => (
    <TouchableOpacity
      style={[styles.coinItem, { borderBottomColor: colors.border }]}
      onPress={() => handleSelect(item)}
      activeOpacity={0.7}
    >
      <View style={styles.coinLeft}>
        <Image source={{ uri: item.logo }} style={styles.coinLogo} contentFit="contain" />
        <View>
          <Text style={[styles.coinName, { color: colors.text }]}>{item.name}</Text>
          <Text style={[styles.coinSymbol, { color: colors.textSecondary }]}>{item.symbol}</Text>
        </View>
      </View>
    </TouchableOpacity>
  ), [colors, handleSelect]);

  return (
    <Modal visible={visible} animationType="slide" transparent={Platform.OS === 'web'}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          <TouchableOpacity onPress={() => { setSearch(''); onClose(); }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <X size={24} color={colors.text} />
          </TouchableOpacity>
        </View>
        <View style={[styles.searchBox, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
          <Search size={18} color={colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search cryptocurrencies..."
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
          />
        </View>
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              {loading ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  {emptyMessage}
                </Text>
              )}
            </View>
          }
        />
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 50 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  title: { fontSize: 20, fontWeight: '700' as const },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    height: 48,
    gap: 10,
  },
  searchInput: { flex: 1, fontSize: 15 },
  list: { paddingHorizontal: 16 },
  emptyState: { minHeight: 100, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 14, textAlign: 'center' },
  coinItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 0.5,
  },
  coinLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  coinLogo: { width: 40, height: 40, borderRadius: 20 },
  coinName: { fontSize: 15, fontWeight: '600' as const },
  coinSymbol: { fontSize: 13, marginTop: 2 },
  coinRight: { alignItems: 'flex-end' as const },
  coinPrice: { fontSize: 15, fontWeight: '600' as const },
  coinChange: { fontSize: 13, marginTop: 2 },
});
