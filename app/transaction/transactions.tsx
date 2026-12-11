import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Search, X, FileDown } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/services/api';
import PayTransactions from '@/components/pay/pay-transactions';
import CryptoTransactions from '@/components/crypto/crypto-transactions';
import TradeTransactions from '@/components/crypto/trade-transactions';
import TransactionAnalyticsCard from '@/components/transaction/transaction-analytics';
import TransactionFilters from '@/components/transaction/transaction-filters';
import {
  CryptoTransactionResponseItem,
  DatePeriod,
  DEFAULT_TRANSACTION_ANALYTICS,
  PayTransactionResponseItem,
  STATUS_FILTERS,
  TransactionAnalytics,
  TradeTransactionResponseItem,
  TxCategory,
  TxStatusFilter,
} from '@/types/transactions.types';
import {
  transformCryptoTransactions,
  transformFiatTransactions,
  transformTradeTransactions,
} from '@/utils/transactions.util';
import { handleExportTransactions } from '@/utils/transaction-export';
import { statusConfig } from '@/types/general';

const PAGE_SIZE = 20;

export default function TransactionsScreen() {
  const { colors, currency, formatLocal } = useTheme();
  const { getToken } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string; status?: string }>();

  const initialCategory: TxCategory = ['fiat', 'trade'].includes(params.category as any)
    ? (params.category as TxCategory)
    : 'crypto';
  const [category, setCategory] = useState<TxCategory>(initialCategory);
  // Home's status shortcuts link here with ?status=pending|processing|completed|failed
  const [statusFilter, setStatusFilter] = useState<TxStatusFilter>(() =>
    STATUS_FILTERS.some(({ key }) => key === params.status) ? (params.status as TxStatusFilter) : 'all',
  );
  // A status shortcut asks "what is still pending?", so it looks back as far as the screen allows: a pending item from
  // last month must not be hidden by the default one-month window. 'year' is the widest period the API accepts.
  const [datePeriod, setDatePeriod] = useState<DatePeriod>(() =>
    STATUS_FILTERS.some(({ key }) => key === params.status && key !== 'all') ? 'year' : 'month',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);

  const [debouncedSearch, setDebouncedSearch] = useState(searchQuery);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Paginated items states
  const [fiatItems, setFiatItems] = useState<PayTransactionResponseItem[]>([]);
  const [cryptoItems, setCryptoItems] = useState<CryptoTransactionResponseItem[]>([]);
  const [tradeItems, setTradeItems] = useState<TradeTransactionResponseItem[]>([]);

  const [currentPage, setCurrentPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);

  const analyticsHeight = useRef(new Animated.Value(0)).current;
  const analyticsOpacity = useRef(new Animated.Value(0)).current;
  const searchWidth = useRef(new Animated.Value(0)).current;
  const txLoadingAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(txLoadingAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(txLoadingAnim, {
          toValue: 0,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [txLoadingAnim]);

  const txLoadingOpacity = txLoadingAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  // Query page 1 for Fiat
  const {
    data: fiatData,
    isLoading: fiatLoading,
    refetch: refetchFiat,
  } = useQuery({
    queryKey: [
      'api',
      'pay-transactions-server',
      datePeriod,
      statusFilter,
      debouncedSearch,
    ],
    queryFn: async () => {
      const token = await getToken();
      if (!token) return { items: [], analytics: DEFAULT_TRANSACTION_ANALYTICS, total: 0 };
      const res = await api.pay.getTransactions(token, {
        period: datePeriod,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        search: debouncedSearch.trim() || undefined,
        limit: PAGE_SIZE,
        page: 1,
      });
      return res?.data || { items: [], analytics: DEFAULT_TRANSACTION_ANALYTICS, total: 0 };
    },
    enabled: category === 'fiat' && Boolean(getToken),
    staleTime: 1000 * 20,
  });

  // Query page 1 for Crypto
  const {
    data: cryptoData,
    isLoading: cryptoLoading,
    refetch: refetchCrypto,
  } = useQuery({
    queryKey: [
      'api',
      'crypto-transactions-server',
      datePeriod,
      statusFilter,
      debouncedSearch,
    ],
    queryFn: async () => {
      const token = await getToken();
      if (!token) return { items: [], analytics: DEFAULT_TRANSACTION_ANALYTICS, total: 0 };
      const res = await api.crypto.getTransactions(token, {
        period: datePeriod,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        search: debouncedSearch.trim() || undefined,
        limit: PAGE_SIZE,
        page: 1,
      });
      return res?.data || { items: [], analytics: DEFAULT_TRANSACTION_ANALYTICS, total: 0 };
    },
    enabled: category === 'crypto' && Boolean(getToken),
    staleTime: 1000 * 20,
  });

  // Query page 1 for Trade (Single filter for both Buy and Sell)
  const {
    data: tradeData,
    isLoading: tradeLoading,
    refetch: refetchTrade,
  } = useQuery({
    queryKey: [
      'api',
      'trade-transactions-server',
      datePeriod,
      statusFilter,
      debouncedSearch,
    ],
    queryFn: async () => {
      const token = await getToken();
      if (!token) return { items: [], analytics: DEFAULT_TRANSACTION_ANALYTICS, total: 0 };
      const res = await api.crypto.getTradeTransactions(token, {
        period: datePeriod,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        search: debouncedSearch.trim() || undefined,
        limit: PAGE_SIZE,
        page: 1,
      });
      return res?.data || { items: [], analytics: DEFAULT_TRANSACTION_ANALYTICS, total: 0 };
    },
    enabled: category === 'trade' && Boolean(getToken),
    staleTime: 1000 * 20,
  });

  // Sync initial page 1 items when data changes
  useEffect(() => {
    if (category === 'fiat' && fiatData?.items) {
      setFiatItems(fiatData.items);
      setCurrentPage(1);
      setHasMore(fiatData.items.length >= PAGE_SIZE);
    }
  }, [category, fiatData]);

  useEffect(() => {
    if (category === 'crypto' && cryptoData?.items) {
      setCryptoItems(cryptoData.items);
      setCurrentPage(1);
      setHasMore(cryptoData.items.length >= PAGE_SIZE);
    }
  }, [category, cryptoData]);

  useEffect(() => {
    if (category === 'trade' && tradeData?.items) {
      setTradeItems(tradeData.items);
      setCurrentPage(1);
      setHasMore(tradeData.items.length >= PAGE_SIZE);
    }
  }, [category, tradeData]);

  // Load next page
  const handleLoadMore = useCallback(async () => {
    if (isLoadingMore || !hasMore) return;
    const isInitialLoading =
      category === 'fiat' ? fiatLoading : category === 'crypto' ? cryptoLoading : tradeLoading;
    if (isInitialLoading) return;

    setIsLoadingMore(true);
    try {
      const token = await getToken();
      if (!token) return;
      const nextPage = currentPage + 1;
      let newBatch: any[] = [];

      if (category === 'fiat') {
        const res = await api.pay.getTransactions(token, {
          period: datePeriod,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          search: debouncedSearch.trim() || undefined,
          limit: PAGE_SIZE,
          page: nextPage,
        });
        newBatch = res?.data?.items || [];
        if (newBatch.length > 0) {
          setCurrentPage(nextPage);
          setFiatItems((prev) => {
            const existing = new Set(prev.map((i) => i.id || i.reference));
            const filtered = newBatch.filter((i: any) => !existing.has(i.id || i.reference));
            return [...prev, ...filtered];
          });
          if (newBatch.length < PAGE_SIZE) setHasMore(false);
        } else {
          setHasMore(false);
        }
      } else if (category === 'crypto') {
        const res = await api.crypto.getTransactions(token, {
          period: datePeriod,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          search: debouncedSearch.trim() || undefined,
          limit: PAGE_SIZE,
          page: nextPage,
        });
        newBatch = res?.data?.items || [];
        if (newBatch.length > 0) {
          setCurrentPage(nextPage);
          setCryptoItems((prev) => {
            const existing = new Set(prev.map((i) => i.id || i.refId || i.reference));
            const filtered = newBatch.filter((i: any) => !existing.has(i.id || i.refId || i.reference));
            return [...prev, ...filtered];
          });
          if (newBatch.length < PAGE_SIZE) setHasMore(false);
        } else {
          setHasMore(false);
        }
      } else if (category === 'trade') {
        const res = await api.crypto.getTradeTransactions(token, {
          period: datePeriod,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          search: debouncedSearch.trim() || undefined,
          limit: PAGE_SIZE,
          page: nextPage,
        });
        newBatch = res?.data?.items || [];
        if (newBatch.length > 0) {
          setCurrentPage(nextPage);
          setTradeItems((prev) => {
            const existing = new Set(prev.map((i) => i.id || i.refId || i.reference));
            const filtered = newBatch.filter((i: any) => !existing.has(i.id || i.refId || i.reference));
            return [...prev, ...filtered];
          });
          if (newBatch.length < PAGE_SIZE) setHasMore(false);
        } else {
          setHasMore(false);
        }
      }
    } catch (err) {
      console.warn('Pagination load error:', err);
    } finally {
      setIsLoadingMore(false);
    }
  }, [
    isLoadingMore,
    hasMore,
    category,
    fiatLoading,
    cryptoLoading,
    tradeLoading,
    getToken,
    currentPage,
    datePeriod,
    statusFilter,
    debouncedSearch,
  ]);

  const loadTransactions = useCallback(() => {
    setCurrentPage(1);
    setHasMore(true);
    if (category === 'crypto') {
      void refetchCrypto();
    } else if (category === 'fiat') {
      void refetchFiat();
    } else if (category === 'trade') {
      void refetchTrade();
    }
  }, [category, refetchCrypto, refetchFiat, refetchTrade]);

  useFocusEffect(
    useCallback(() => {
      loadTransactions();
    }, [loadTransactions]),
  );

  const toggleSearch = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const next = !showSearch;
    setShowSearch(next);
    if (!next) setSearchQuery('');
    Animated.spring(searchWidth, {
      toValue: next ? 1 : 0,
      tension: 80,
      friction: 12,
      useNativeDriver: false,
    }).start();
  }, [showSearch, searchWidth]);

  const toggleAnalytics = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const next = !showAnalytics;
    setShowAnalytics(next);
    Animated.parallel([
      Animated.spring(analyticsHeight, {
        toValue: next ? 1 : 0,
        tension: 65,
        friction: 10,
        useNativeDriver: false,
      }),
      Animated.timing(analyticsOpacity, {
        toValue: next ? 1 : 0,
        duration: 250,
        useNativeDriver: false,
      }),
    ]).start();
  }, [showAnalytics, analyticsHeight, analyticsOpacity]);

  // Active items based on category
  const activeCryptoItems = useMemo(() => {
    if (category === 'trade') return tradeItems;
    return cryptoItems;
  }, [category, tradeItems, cryptoItems]);

  // Analytics
  const analytics: TransactionAnalytics = useMemo(() => {
    if (category === 'fiat') return fiatData?.analytics || DEFAULT_TRANSACTION_ANALYTICS;
    if (category === 'trade') return tradeData?.analytics || DEFAULT_TRANSACTION_ANALYTICS;
    return cryptoData?.analytics || DEFAULT_TRANSACTION_ANALYTICS;
  }, [category, cryptoData?.analytics, fiatData?.analytics, tradeData?.analytics]);

  const totalCount = category === 'fiat' ? fiatItems.length : activeCryptoItems.length;

  // Handle Fiat receipt press
  const handleFiatReceiptPress = useCallback(
    (tx: PayTransactionResponseItem) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const isDebit =
        tx.direction === 'debit' ||
        tx.type === 'withdraw' ||
        tx.type === 'send' ||
        tx.type === 'card_fund';

      router.push({
        pathname: '/pay/fiat-receipt' as any,
        params: {
          txId: tx.reference || tx.id,
          type:
            tx.type === 'request'
              ? 'deposit'
              : tx.type === 'receive'
                ? 'deposit'
                : tx.type === 'card_fund'
                  ? 'withdraw'
                  : tx.type,
          title: tx.title,
          amount: Math.abs(tx.amountLocal || 0).toString(),
          status: tx.status,
          date: tx.date,
          method: tx.method,
          sub: tx.sub,
          direction: tx.direction || (isDebit ? 'debit' : 'credit'),
          currencyCode: tx.currency || currency.code,
          currencySymbol: tx.symbol || currency.symbol,
          formattedAmount: tx.formattedAmount,
          statusLabel: tx.statusLabel,
          relativeTime: tx.time,
          hasReceipt:
            typeof tx.hasReceipt === 'boolean'
              ? String(tx.hasReceipt)
              : undefined,
        },
      } as any);
    },
    [currency.code, currency.symbol, router],
  );

  // Handle Crypto / Trade transaction details press
  const handleCryptoDetailPress = useCallback(
    (tx: CryptoTransactionResponseItem) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push({
        pathname: '/transaction/crypto-transaction-detail' as any,
        params: {
          id: tx.id,
          refId: tx.refId || tx.reference || tx.id,
          txHash: tx.txHash || tx.hash,
          fromAddress: tx.fromAddress || undefined,
          toAddress: tx.toAddress || undefined,
          tokenSymbol: tx.tokenSymbol || 'CRYPTO',
          tokenName: tx.tokenName,
          blockchain: tx.blockchain,
          network: tx.network || tx.blockchain,
          amount: tx.amount,
          fee: tx.fee,
          txType: tx.txType || 'incoming',
          status: tx.status,
          statusLabel: tx.statusLabel,
          formattedAmount: tx.formattedAmount,
          createdAt: tx.createdAt,
          note: tx.note,
          contractAddress: tx.contractAddress || undefined,
          confirmation: tx.confirmation,
        },
      } as any);
    },
    [router],
  );

  const handleTradeDetailPress = useCallback(
    (tx: TradeTransactionResponseItem) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push({
        pathname: '/transaction/trade-transaction-detail' as any,
        params: {
          id: tx.id,
          refId: tx.refId || tx.reference || tx.id,
          reference: tx.reference || tx.refId || tx.id,
          type: tx.type || 'buy',
          status: tx.status,
          statusLabel: tx.statusLabel,
          cryptoAmount: tx.cryptoAmount || tx.amount || '0',
          cryptoCurrency: tx.cryptoCurrency || tx.tokenSymbol || 'CRYPTO',
          fiatAmount: tx.fiatAmount || tx.amountLocal,
          fiatCurrency: tx.fiatCurrency || tx.currency,
          rate: tx.rate,
          network: tx.network || tx.blockchain,
          createdAt: tx.createdAt,
        },
      } as any);
    },
    [router],
  );

  const displayListForExport = useMemo(() => {
    if (category === 'fiat') return transformFiatTransactions(fiatItems);
    if (category === 'trade') return transformTradeTransactions(tradeItems);
    return transformCryptoTransactions(cryptoItems);
  }, [category, fiatItems, tradeItems, cryptoItems]);

  const onExportPress = useCallback(() => {
    handleExportTransactions({
      allTransactions: displayListForExport,
      filteredTransactions: displayListForExport,
      category,
      datePeriod,
      currencyCode: currency.code,
      formatLocal,
    });
  }, [displayListForExport, category, datePeriod, currency.code, formatLocal]);

  const searchAnimWidth = searchWidth.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const isLoading =
    category === 'fiat'
      ? fiatLoading
      : category === 'trade'
        ? tradeLoading
        : cryptoLoading;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.text,
          title: 'Transactions',
          headerRight: () => (
            <View style={styles.headerActions}>
              <TouchableOpacity onPress={toggleSearch} style={styles.headerBtn}>
                {showSearch ? (
                  <X size={20} color={colors.primary} />
                ) : (
                  <Search size={20} color={colors.textSecondary} />
                )}
              </TouchableOpacity>
              <TouchableOpacity onPress={onExportPress} style={styles.headerBtn}>
                <FileDown size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
          ),
        }}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        onScroll={({ nativeEvent }) => {
          const paddingToBottom = 60;
          const isClose =
            nativeEvent.layoutMeasurement.height + nativeEvent.contentOffset.y >=
            nativeEvent.contentSize.height - paddingToBottom;
          if (isClose) {
            void handleLoadMore();
          }
        }}
        scrollEventThrottle={400}
        refreshControl={
          <RefreshControl
            refreshing={isLoading && currentPage === 1}
            onRefresh={loadTransactions}
            tintColor={colors.primary}
          />
        }
      >
        <TransactionFilters
          category={category}
          onSelectCategory={(cat) => {
            setCategory(cat);
            setStatusFilter('all');
            setSearchQuery('');
            setCurrentPage(1);
            setHasMore(true);
          }}
          showSearch={showSearch}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          searchAnimWidth={searchAnimWidth}
          datePeriod={datePeriod}
          onSelectDatePeriod={(p) => {
            setDatePeriod(p);
            setCurrentPage(1);
            setHasMore(true);
          }}
          statusFilter={statusFilter}
          onSelectStatusFilter={(s) => {
            setStatusFilter(s);
            setCurrentPage(1);
            setHasMore(true);
          }}
          filteredCount={totalCount}
          isLoading={isLoading}
          onClearFilters={() => {
            setStatusFilter('all');
            setSearchQuery('');
            setCurrentPage(1);
            setHasMore(true);
          }}
          colors={colors}
        />

        <TransactionAnalyticsCard
          showAnalytics={showAnalytics}
          toggleAnalytics={toggleAnalytics}
          analyticsHeight={analyticsHeight}
          analyticsOpacity={analyticsOpacity}
          analytics={analytics}
          isTrade={category === 'trade'}
          datePeriod={datePeriod}
          colors={colors}
          formatLocal={formatLocal}
        />

        {category === 'fiat' ? (
          <PayTransactions
            payTransLoading={fiatLoading && fiatItems.length === 0}
            recentTransactions={fiatItems}
            handleViewReceipt={handleFiatReceiptPress}
            txLoadingOpacity={txLoadingOpacity}
            colors={colors}
            statusConfig={statusConfig}
            formatLocal={formatLocal}
          />
        ) : category === 'trade' ? (
          <TradeTransactions
            loading={tradeLoading && tradeItems.length === 0}
            transactions={tradeItems}
            onPress={handleTradeDetailPress}
            txLoadingOpacity={txLoadingOpacity}
            colors={colors}
          />
        ) : (
          <CryptoTransactions
            cryptoTransLoading={isLoading && activeCryptoItems.length === 0}
            transactions={activeCryptoItems}
            handleViewReceipt={handleCryptoDetailPress}
            txLoadingOpacity={txLoadingOpacity}
            colors={colors}
            statusConfig={statusConfig}
            formatLocal={formatLocal}
          />
        )}

        {/* Pagination Status / Footer */}
        {isLoadingMore && (
          <View style={styles.loadingMoreBox}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.loadingMoreText, { color: colors.textSecondary }]}>
              Loading more transactions...
            </Text>
          </View>
        )}

        {hasMore && totalCount >= PAGE_SIZE && !isLoadingMore && (
          <TouchableOpacity
            style={[styles.loadMoreBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={handleLoadMore}
          >
            <Text style={[styles.loadMoreBtnText, { color: colors.primary }]}>Load More</Text>
          </TouchableOpacity>
        )}

        {!hasMore && totalCount > 0 && (
          <View style={styles.noMoreBox}>
            <Text style={[styles.noMoreText, { color: colors.textMuted }]}>
              All transactions loaded
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 48,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerBtn: {
    padding: 8,
  },
  loadingMoreBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 18,
  },
  loadingMoreText: {
    fontSize: 13,
  },
  loadMoreBtn: {
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  loadMoreBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  noMoreBox: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  noMoreText: {
    fontSize: 12,
    fontStyle: 'italic',
  },
});
