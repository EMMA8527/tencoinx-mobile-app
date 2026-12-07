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
} from 'react-native';
import { Image } from 'expo-image';
import { Search, X } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { Coin } from '@/constants/coins';

interface CoinSelectorProps {
  topCoins?: Coin[];
  coins?: Coin[];
  visible: boolean;
  onClose: () => void;
  onSelect: (coin: Coin) => void;
  title?: string;
}

export default React.memo(function CoinSelector({ topCoins, coins, visible, onClose, onSelect, title = 'Select Coin' }: CoinSelectorProps) {
  const { colors } = useTheme();
  const [search, setSearch] = useState('');

  const coinList = useMemo(() => coins || topCoins || [], [coins, topCoins]);

  const filtered = useMemo(() => {
    if (!search.trim()) return coinList;
    const q = search.toLowerCase();
    return coinList.filter(c =>
      c.name.toLowerCase().includes(q) || c.symbol.toLowerCase().includes(q)
    );
  }, [search, coinList]);

  const handleSelect = useCallback((coin: Coin) => {
    onSelect(coin);
    setSearch('');
    onClose();
  }, [onSelect, onClose]);

  const renderItem = useCallback(({ item }: { item: Coin }) => (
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
      <View style={styles.coinRight}>
        <Text style={[styles.coinPrice, { color: colors.text }]}>
          ${item.price < 0.01 ? item.price.toFixed(6) : item.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </Text>
        <Text style={[styles.coinChange, { color: item.change24h >= 0 ? colors.success : colors.danger }]}>
          {item.change24h >= 0 ? '+' : ''}{item.change24h.toFixed(2)}%
        </Text>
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
            placeholder="Search 100+ cryptocurrencies..."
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
