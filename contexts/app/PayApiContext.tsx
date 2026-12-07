import { useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import createContextHook from "@nkzw/create-context-hook";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { OVERVIEW_QUERY_KEY, useApi } from "@/contexts/ApiContext";
import { api } from "@/services/api";
import { PAY_TRANSACTION_REFRESH_MS } from "@/constants/query-constants";

export const [PayApiProvider, usePayApi] = createContextHook(() => {
  const { currency } = useTheme();
  const { overview, overviewLoading, refetchOverview } = useApi();
  const { getToken, isAuthenticated, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();

  const userPayoutAccountsQuery = useCallback(async () => {
    const token = await getToken();
    if (!token) return null;
    return await api.profile.getUserPayoutAccounts(token);
  }, [getToken]);

  const bankResolveMutation = useMutation({
    mutationFn: async (params: { accountNumber: string; bankCode: string }) => {
      const token = await getToken();
      if (!token) return [];
      return api.bank.bankResolve(token, params);
    },
    // onSuccess: () => {},
  });

  const { mutateAsync: addBankMutation, isPending: addBankLoading } = useMutation({
    mutationFn: async (params: {
      accountNumber: string;
      bankCode: string;
      bankName: string;
      accountName: string;
      currency: string;
      isDefault: boolean;
    }) => {
      const token = await getToken();
      if (!token) return [];
      return api.profile.addBank(token, params);
    },
  });

  const { mutateAsync: addMobileMoneyMutation, isPending: addMobileMoneyLoading } = useMutation({
    mutationFn: async (params: {
      network: string;
      phoneNumber: string;
      isDefault: boolean;
    }) => {
      const token = await getToken();
      if (!token) return [];
      return api.profile.addMobileMoney(token, params);
    },
  });

  const deleteBankMutation = useMutation({
    mutationFn: async (id: string) => {
      const token = await getToken();
      if (!token) return [];
      return api.profile.deleteBank(token, id);
    },
  });

  const depositQuery = useCallback(async () => {
    const token = await getToken();
    if (!token) return null;
    return await api.pay.deposit(token);
  }, [getToken]);

  const beneficiariesQuery = useCallback(async () => {
    const token = await getToken();
    if (!token) return [];
    return api.pay.getBeneficiaries(token);
  }, [getToken]);

  const { data: transactionsQuery, isLoading: transactionsQueryLoading } = useQuery({
    queryKey: ["api", "pay-transactions"],
    queryFn: async () => {
      const token = await getToken();
      if (!token) return [];
      return api.pay.getTransactions(token);
    },
    enabled: !authLoading && isAuthenticated,
    refetchInterval: PAY_TRANSACTION_REFRESH_MS,
    staleTime: PAY_TRANSACTION_REFRESH_MS / 2,
  });

  const { mutateAsync: withdrawMutation, isPending: payWithdrawing } = useMutation({
    mutationFn: async (params: { amount: string; payoutAccountId: string, pin: string }) => {
      const token = await getToken();
      if (!token) throw new Error("Not authenticated");
      return api.pay.withdraw(token, params);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["api", "pay-transactions"] });
    },
  });

  const findRecipientMutation = useMutation({
    mutationFn: async (params: { searchBy: string; query: string }) => {
      const token = await getToken();
      if (!token) throw new Error("Not authenticated");
      return api.pay.findRecipient(token, params);
    },
  });

  const { mutateAsync: sendMutation, isPending: sendPending } = useMutation({
    mutationFn: async (params: {
      receiverId: string;
      amount: string;
      note?: string;
      pin: string;
    }) => {
      const token = await getToken();
      if (!token) throw new Error("Not authenticated");
      return api.pay.send(token, params);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["api", "pay-transactions"] });
    },
  });

  const getTransaction = useCallback(
    async (reference: string) => {
      const token = await getToken();
      if (!token) return null;
      return api.pay.getTransaction(token, reference);
    },
    [getToken],
  );

  const getBanksList = useCallback(async () => {
    const token = await getToken();
    if (!token) return [];
    return api.bank.allBanks(token);
  }, [getToken]);

  const getMobileMoneyList = useCallback(async () => {
    const token = await getToken();
    if (!token) return [];
    return api.bank.mobileMoneyNetworks(token);
  }, [getToken]);


  const payBalance = Number(overview?.wallet?.availableBalance ?? overview?.wallet?.balance) || 0;

  return {

    getBanksList,
    getMobileMoneyList,
    banksResolve: bankResolveMutation,
    addBank: addBankMutation,
    addBankLoading,
    deleteBank: deleteBankMutation,
    userPayoutAccountsQuery,
    getUserPayoutAccounts: userPayoutAccountsQuery,

    addMobileMoney: addMobileMoneyMutation,
    addMobileMoneyLoading,

    // Pay — sourced from the shared user overview
    payBalance,
    payData: overview,
    payBalanceLoading: overviewLoading,
    payBalanceRefetch: refetchOverview,
    /** Local units per 1 USD used across the app; 0 until known. */
    usdToLocal: overview?.exchangeRate?.usdToLocal ?? currency.rate,

    depositQuery,
    getDeposit: depositQuery,

    beneficiariesQuery,
    getBeneficiaries: beneficiariesQuery,

    payTransactions: transactionsQuery?.data || [],
    payTransLoading: transactionsQueryLoading,
    payTransRefetch: transactionsQuery?.refetch,
    getPayTransaction: getTransaction,

    payWithdraw: withdrawMutation,
    payWithdrawing: payWithdrawing,

    findRecipient: findRecipientMutation,
    paySend: sendMutation,
    paySending: sendPending,

    termiiService: null,
  };
});


