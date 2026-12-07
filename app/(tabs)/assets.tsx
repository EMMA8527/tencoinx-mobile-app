import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Search, Eye, EyeOff, Bell, Sun, Moon, Loader } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/contexts/ThemeContext';
import { useApi } from '@/contexts/ApiContext';
import FeatureRestrictionNotice from '@/components/FeatureRestrictionNotice';
import { assetsTabStyles } from "@/styles/assets/assets-tab.styles";
import { useCryptoApi } from '@/contexts/app/CryptoApiContext';
import { CryptoWalletAsset } from '@/types/crypto';
import { CryptoLogo } from '@/utils/crypto';

export default function CoinsScreen() {

  const [walletAssets, setWalletAssets] = useState<CryptoWalletAsset[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const { colors, mode, formatUsd, balanceVisible, toggleBalanceVisible, toggleTheme } = useTheme();
  const { refetchOverview } = useApi();
  const { getWalletAssets } = useCryptoApi();

  const fetchAssets = useCallback(async () => {
    try {
      const res = await getWalletAssets();
      setWalletAssets(res?.assets || []);
    } catch (e) {
      console.error("Failed to fetch wallet assets:", e);
    }
  }, [getWalletAssets]);

  useEffect(() => {
    setIsLoading(true);
    fetchAssets().finally(() => {
      setIsLoading(false);
    });
  }, [fetchAssets]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await Promise.allSettled([
        fetchAssets(),
        refetchOverview?.(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [fetchAssets, refetchOverview]);

  const formatAmount = formatUsd;
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return walletAssets;
    const q = search.toLowerCase();
    return walletAssets.filter(c => c.tokenName.toLowerCase().includes(q) || c.tokenSymbol.toLowerCase().includes(q));
  }, [search, walletAssets]);

  const handleCoinPress = useCallback((token: CryptoWalletAsset) => {
    router.push({ pathname: '/crypto/coin-detail', params: { assetId: token.tokenSymbol } } as any);
  }, [router]);

  const formatCryptoAmount = useCallback((amount: number): string => {
    if (amount === 0) return '0';
    if (amount >= 1) return amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
    return amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 8 });
  }, []);

  const renderItem = useCallback(({ item }: { item: CryptoWalletAsset }) => {
    const balance = Number(item.balance);
    const usdValue = item.balanceInUsd;
    const logo = CryptoLogo(item.tokenSymbol)

    return (
      <TouchableOpacity
        key={item.tokenSymbol}
        style={[styles.coinRow, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPress={() => handleCoinPress(item)}
        activeOpacity={0.7}
      >
        <Image source={{ uri: logo }} style={[styles.logo, { backgroundColor: colors.surfaceLight }]} contentFit="contain" />
        <View style={styles.info}>
          <Text style={[styles.name, { color: colors.text }]}>{item.tokenName}</Text>
          <Text style={[styles.symbol, { color: colors.textSecondary }]}>{item.tokenSymbol}</Text>
        </View>
        <View style={styles.priceCol}>
          <Text style={[styles.price, { color: colors.text }]}>
            {balanceVisible ? `${formatCryptoAmount(balance)}` : '••••'}
          </Text>
          <Text style={[styles.change, { color: colors.textSecondary }]}>
            {balanceVisible ? `≈ $${formatAmount(Number(usdValue))}` : '••••'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  }, [colors, formatAmount, formatCryptoAmount, handleCoinPress, balanceVisible]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Assets</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={toggleBalanceVisible} style={[styles.iconBtn, { backgroundColor: colors.surfaceLight }]}>
            {balanceVisible ? <Eye size={18} color={colors.textSecondary} /> : <EyeOff size={18} color={colors.textSecondary} />}
          </TouchableOpacity>
          <TouchableOpacity onPress={toggleTheme} style={[styles.iconBtn, { backgroundColor: (mode === 'dark' ? colors.warning : colors.info) + '20' }]} testID="theme-toggle">
            {mode === 'dark' ? <Sun size={18} color={colors.warning} /> : <Moon size={18} color={colors.info} />}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push('/notifications' as any)} style={[styles.iconBtn, { backgroundColor: colors.surfaceLight }]}>
            <Bell size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      <FeatureRestrictionNotice feature="tradingEnabled" style={{ marginHorizontal: 20, marginBottom: 10 }} />

      <View style={styles.listHeader}>
        <View style={[styles.searchBox, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
          <Search size={18} color={colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search Assets..."
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
          />
        </View>
        <View style={styles.colHeaders}>
          <Text style={[styles.colText, { color: colors.textMuted }]}>Asset</Text>
          <View style={styles.colRight}>
            <Text style={[styles.colText, { color: colors.textMuted, textAlign: 'right' as const }]}>Holdings</Text>
          </View>
        </View>
      </View>

      {isLoading ? (
        <View style={{ flex: 1, justifyContent: 'flex-start', alignItems: 'center', paddingTop: insets.top + 0 }}>
          <Loader size={40} color={colors.text} strokeWidth={2.5} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.tokenName || item.tokenSymbol}
          renderItem={renderItem}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.list, { flexGrow: 1 }]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        />)}
    </View>
  );
}

const styles = assetsTabStyles

