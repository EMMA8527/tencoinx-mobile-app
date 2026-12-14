import { API_BASE_URL } from "@/constants/api";
import { ApiError, isSessionRefusal, refusalText } from "./apiError";
import type { DeviceToken } from "./pushRegistrar";
import { auth, bank, crypto as cryptoPaths, kyc, market as marketPaths, pay, platform, profile, user } from "./path";
import {
  AuthLoginResponse,
  AuthVerifyResponse,
  FiatCurrenciesInfo,
  MeResponse,
  StatusResponse,
  STORAGE_KEYS,
  WhiteBitWallet,
  WhiteBitMarketData,
  PaymentMethod,
  KYCCountriesResponse,
  OverviewResponse,
  AddMobileMoneyResponse,
} from "../types/general";
import secureStorage from "@/utils/secureStorage";
import { CryptoWithdrawFeeEstimate, TradeAsset } from "@/types/crypto";
import { PlatformStatus } from "@/types/platform";
import { MarketTickerDetailsResponse } from "@/types/market";

/** Backend response format: { status, data, message } */
interface ApiResponse<T = unknown> {
  status?: "success" | "error";
  data?: T;
  message?: string;
  error?: string; // legacy
}

interface AuthRefreshPayload {
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: string;
}

interface StoredAuthSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
}

export const SESSION_IDLE_TIMEOUT_MS = 5 * 60 * 1000; // 5minutes
const ACTIVITY_WRITE_THROTTLE_MS = 5000;
/** Money requests wait on payment providers, so they get longer than reads before the app stops waiting. */
const READ_TIMEOUT_MS = 30_000;
const WRITE_TIMEOUT_MS = 60_000;

let refreshSessionPromise: Promise<StoredAuthSession | null> | null = null;
let lastRecordedActivityAt = 0;

function getExpiryTimeMs(expiresAt?: string | null): number | null {
  if (!expiresAt) return null;

  const trimmed = expiresAt.trim();
  const numericValue = Number(trimmed);

  if (Number.isFinite(numericValue)) {
    return numericValue < 1_000_000_000_000
      ? numericValue * 1000
      : numericValue;
  }

  const parsedDate = Date.parse(trimmed);
  return Number.isNaN(parsedDate) ? null : parsedDate;
}

function hasSessionExpired(expiresAt?: string | null): boolean {
  const expiryTime = getExpiryTimeMs(expiresAt);
  return expiryTime !== null && expiryTime <= Date.now();
}

function unwrapApiResponse<T>(body: ApiResponse<T> | T): T {
  if (
    body &&
    typeof body === "object" &&
    (body as ApiResponse<T>).status === "success" &&
    "data" in body
  ) {
    return (body as ApiResponse<T>).data as T;
  }

  return body as T;
}

function normalizeRefreshPayload(
  payload: AuthRefreshPayload,
  currentRefreshToken: string,
): StoredAuthSession | null {
  const accessToken = payload.accessToken;
  const refreshToken = payload.refreshToken ?? currentRefreshToken;
  const expiresAt = payload.expiresAt;

  if (!accessToken || !refreshToken || !expiresAt) return null;

  return {
    accessToken,
    refreshToken,
    expiresAt: String(expiresAt),
  };
}

async function hasRecentSessionActivity(): Promise<boolean> {
  const lastActivityAt = await secureStorage.getItem(
    STORAGE_KEYS.LAST_ACTIVITY_AT,
  );
  if (!lastActivityAt) return false;

  const timestamp = Number(lastActivityAt);
  return (
    Number.isFinite(timestamp) &&
    Date.now() - timestamp <= SESSION_IDLE_TIMEOUT_MS
  );
}

export async function recordSessionActivity(): Promise<void> {
  const now = Date.now();
  if (now - lastRecordedActivityAt < ACTIVITY_WRITE_THROTTLE_MS) return;

  lastRecordedActivityAt = now;
  await secureStorage.setItem(STORAGE_KEYS.LAST_ACTIVITY_AT, String(now));
}

/** `fetch` that rejects with an AbortError when nothing came back in time. The server may still have acted on it. */
async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const isRead = (init.method ?? "GET").toUpperCase() === "GET";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), isRead ? READ_TIMEOUT_MS : WRITE_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function refreshAuthSessionOnce(): Promise<StoredAuthSession | null> {
  const currentRefreshToken = await secureStorage.getItem(
    STORAGE_KEYS.REFRESH_TOKEN,
  );
  if (!currentRefreshToken) return null;

  const refreshPaths = [auth.refreshToken, "/api/auth/refresh"];
  let lastError: ApiError | null = null;

  for (const refreshPath of refreshPaths) {
    const res = await fetchWithTimeout(`${API_BASE_URL}${refreshPath}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        refreshToken: currentRefreshToken,
      }),
    });

    const body = (await res
      .json()
      .catch(() => ({}))) as ApiResponse<AuthRefreshPayload>;

    if (!res.ok) {
      lastError = new ApiError(
        refusalText(body.message ?? body.error) ?? `Refresh failed: ${res.status}`,
        res.status,
      );
      if (res.status === 404) continue;
      throw lastError;
    }

    const nextSession = normalizeRefreshPayload(
      unwrapApiResponse<AuthRefreshPayload>(body),
      currentRefreshToken,
    );

    if (!nextSession) {
      throw new Error("Refresh response is missing token data.");
    }

    await Promise.all([
      secureStorage.setItem(STORAGE_KEYS.TOKEN, nextSession.accessToken),
      secureStorage.setItem(
        STORAGE_KEYS.REFRESH_TOKEN,
        nextSession.refreshToken,
      ),
      secureStorage.setItem(STORAGE_KEYS.EXP_AT, nextSession.expiresAt),
    ]);

    return nextSession;
  }

  if (lastError) throw lastError;
  return null;
}

export async function refreshAuthSession(): Promise<StoredAuthSession | null> {
  if (!refreshSessionPromise) {
    refreshSessionPromise = refreshAuthSessionOnce().finally(() => {
      refreshSessionPromise = null;
    });
  }

  return refreshSessionPromise;
}

async function getRequestToken(
  explicitToken?: string,
  canRefresh = true,
): Promise<string | undefined> {
  const [localToken, expAt] = await Promise.all([
    secureStorage.getItem(STORAGE_KEYS.TOKEN),
    secureStorage.getItem(STORAGE_KEYS.EXP_AT),
  ]);
  const token = localToken || explicitToken;

  if (!token || !canRefresh || !hasSessionExpired(expAt)) {
    return token ?? undefined;
  }

  if (!(await hasRecentSessionActivity())) {
    return token;
  }

  const refreshedSession = await refreshAuthSession();
  return refreshedSession?.accessToken ?? token;
}

async function request<T>(
  path: string,
  options: RequestInit & { token?: string } = {},
): Promise<T> {
  const { token, ...fetchOptions } = options;
  const canRefresh = path !== auth.refreshToken;
  const authToken = await getRequestToken(token, canRefresh);
  await recordSessionActivity();

  const url = `${API_BASE_URL}${path}`;
  const method = (fetchOptions.method || "GET").toUpperCase();
  if (typeof __DEV__ !== "undefined" && __DEV__) {
    console.log(`[API] ${method} ${url}`);
  }

  const buildHeaders = (nextToken?: string) => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(fetchOptions.headers as Record<string, string>),
    };
    if (nextToken) {
      headers.Authorization = `Bearer ${nextToken}`;
    }
    return headers;
  };

  const fetchRequest = (nextToken?: string) =>
    fetchWithTimeout(url, {
      ...fetchOptions,
      headers: buildHeaders(nextToken),
    });

  const readBody = async (response: Response) =>
    (await response.json().catch(() => ({}))) as ApiResponse<T>;

  let res = await fetchRequest(authToken);
  let body = await readBody(res);

  if (
    canRefresh &&
    isSessionRefusal(res.status, body.message ?? body.error) &&
    (await hasRecentSessionActivity())
  ) {
    const refreshedSession = await refreshAuthSession();
    if (refreshedSession?.accessToken) {
      res = await fetchRequest(refreshedSession.accessToken);
      body = await readBody(res);
    }
  }

  if (!res.ok) {
    throw new ApiError(
      refusalText(body.message ?? body.error) ?? `Request failed: ${res.status}`,
      res.status,
    );
  }

  return unwrapApiResponse<T>(body);
}

export const api = {
  platform: {
    getSettings: () =>
      request<{ data: PlatformStatus }>(platform.settings),

    getFiatCurrencies: () =>
      request<{ data: FiatCurrenciesInfo[] }>(platform.fiatCurrencies),

    /** Public. Read the body with `readTierLimits`. */
    getKycTierRules: (currencyConfigId: string) =>
      request<unknown>(
        `${platform.kycRules}/${encodeURIComponent(currencyConfigId)}`,
      ),
  },

  user: {
    me: (token: string) =>
      request<StatusResponse & MeResponse>(user.me, { token }),

    overview: (token: string) =>
      request<StatusResponse & OverviewResponse>(user.overview, { token }),

    /** Refused once the identity is verified, or while a check is running. */
    updateName: (token: string, fullName: string) =>
      request<StatusResponse>(user.name, {
        method: "PATCH",
        token,
        body: JSON.stringify({ fullName }),
      }),

    changePassword: (data: {
      currentPassword: string;
      newPassword: string;
      confirmNewPassword: string;
    }) =>
      request<StatusResponse>(user.changePassword, {
        method: "POST",
        body: JSON.stringify(data),
      }),

    changePIN: (data: {
      currentPin: string;
      newPin: string;
      confirmNewPin: string;
    }) =>
      request<StatusResponse>(user.changePIN, {
        method: "POST",
        body: JSON.stringify(data),
      }),

    forgotPin: (email: string) =>
      request<StatusResponse>(user.forgotPin, {
        method: "POST",
        body: JSON.stringify({ email }),
      }),

    resetPin: (data: {
      email: string;
      code: string;
      pin: string;
      confirmPin: string;
    }) =>
      request<StatusResponse>(user.resetPin, {
        method: "POST",
        body: JSON.stringify(data),
      }),

    logout: (token: string) =>
      request<StatusResponse>(user.logout, {
        method: "POST",
        token,
      }),

    /** Allowed once. */
    updateUsername: (token: string, username: string) =>
      request<StatusResponse>(user.username, {
        method: "PATCH",
        token,
        body: JSON.stringify({ username }),
      }),

    logoutDevice: (token: string, deviceId: string) =>
      request<StatusResponse>(user.deviceLogout, {
        method: "POST",
        token,
        body: JSON.stringify({ deviceId }),
      }),

    logoutAll: (token: string) =>
      request<StatusResponse>(user.logoutAll, { method: "POST", token }),

    deleteAccount: (
      token: string,
      params: { currentPassword: string; confirmDelete: boolean },
    ) =>
      request<StatusResponse>(user.delete, {
        method: "POST",
        token,
        body: JSON.stringify(params),
      }),
  },

  auth: {
    login: (email: string, password: string) =>
      request<StatusResponse & AuthLoginResponse>(auth.login, {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }),

    loginWithPin: (userId: string, pin: string) =>
      request<StatusResponse & AuthVerifyResponse>(auth.loginPin, {
        method: "POST",
        body: JSON.stringify({ userId, pin }),
      }),

    verifyLogin: (userId: string, code: string) =>
      request<StatusResponse & AuthVerifyResponse>(auth.verifyLogin, {
        method: "POST",
        body: JSON.stringify({ userId, code }),
      }),

    forgotPassword: (email: string) =>
      request<StatusResponse>(auth.forgotPassword, {
        method: "POST",
        body: JSON.stringify({ email }),
      }),

    resetPassword: (data: {
      email: string;
      code: string;
      newPassword: string;
      confirmNewPassword: string;
    }) =>
      request<StatusResponse>(auth.resetPassword, {
        method: "POST",
        body: JSON.stringify(data),
      }),
  },

  market: {
    getData: () => request<WhiteBitMarketData[]>("/api/market/tickers"),
    getTickers: (params?: { search?: string; symbol?: string; baseCurrency?: string; start?: number; limit?: number }) => {
      const searchParams = new URLSearchParams();
      if (params?.start) searchParams.append("start", String(params.start));
      if (params?.limit) searchParams.append("limit", String(params.limit));
      if (params?.search) searchParams.append("search", params.search);
      if (params?.symbol) searchParams.append("symbol", params.symbol);
      if (params?.baseCurrency) searchParams.append("baseCurrency", params.baseCurrency);
      const query = searchParams.toString();
      const url = query ? `${marketPaths.tickers}?${query}` : marketPaths.tickers;
      return request<any>(url, { method: "GET" });
    },
    getTickerDetails: (symbol: string, baseCurrency?: string) => {
      const searchParams = new URLSearchParams();
      if (baseCurrency) searchParams.append("baseCurrency", baseCurrency);
      const query = searchParams.toString();
      const url = `${marketPaths.tickerDetails.replace(":symbol", encodeURIComponent(symbol))}${query ? `?${query}` : ""}`;
      return request<MarketTickerDetailsResponse>(url, { method: "GET" });
    },
    getPrices: (baseCurrency?: string, coins?: string) => {
      const searchParams = new URLSearchParams();
      if (baseCurrency) searchParams.append("baseCurrency", baseCurrency);
      if (coins) searchParams.append("coins", coins);
      const query = searchParams.toString();
      const url = query ? `${marketPaths.prices}?${query}` : marketPaths.prices;
      return request<any>(url, { method: "GET" });
    },
  },

  balances: {
    get: (token: string) =>
      request<WhiteBitWallet[]>("/api/balances", { token }),

    getFiat: (token: string, currency: string) =>
      request<{ balance: number; currency: string }>(
        `/api/fiat-balance/${currency}`,
        { token },
      ),
  },

  pay: {
    deposit: (token: string) =>
      request<StatusResponse & any>(pay.deposit, {
        token,
      }),

    withdraw: (
      token: string,
      params: { idempotencyKey: string; amount: string; payoutAccountId: string; pin: string },
    ) =>
      request<StatusResponse & any>(pay.withdraw, {
        method: "POST",
        token,
        body: JSON.stringify(params),
      }),

    findRecipient: (
      token: string,
      params: { searchBy: string; query: string },
    ) =>
      request<StatusResponse & any>(pay.findRecipient, {
        method: "POST",
        token,
        body: JSON.stringify(params),
      }),

    send: (
      token: string,
      params: { idempotencyKey: string; receiverId: string; amount: string; note?: string; pin: string },
    ) =>
      request<StatusResponse & any>(pay.send, {
        method: "POST",
        token,
        body: JSON.stringify(params),
      }),

    getBeneficiaries: (token: string) =>
      request<StatusResponse & any>(pay.beneficiaries, {
        token,
      }),

    getTransactions: (token: string, options?: { limit?: number; page?: number; period?: string; status?: string; search?: string; type?: string }) => {
      const params = new URLSearchParams();
      if (options?.limit) params.append("limit", String(options.limit));
      if (options?.page) params.append("page", String(options.page));
      if (options?.period) params.append("period", options.period);
      if (options?.status && options.status !== 'all') params.append("status", options.status);
      if (options?.search) params.append("search", options.search);
      if (options?.type) params.append("type", options.type);
      const queryString = params.toString();
      const baseUrl = pay.transactions.split('?')[0];
      const url = queryString ? `${baseUrl}?${queryString}` : baseUrl;
      return request<StatusResponse & any>(url, {
        token,
      });
    },

    getTransaction: (token: string, reference: string) =>
      request<StatusResponse & any>(
        pay.transaction.replace(":reference", reference),
        {
          token,
        },
      ),
  },

  profile: {
    /** Opens the customer's own deposit account from their verified details. Asking again when one exists creates nothing. */
    createVirtualAccount: (token: string) =>
      request<StatusResponse>(profile.createVirtualAccount, { method: "POST", token }),

    saveAddress: (
      token: string,
      address: { address: string; city: string; state: string },
    ) =>
      request<StatusResponse>(profile.address, {
        method: "PUT",
        token,
        body: JSON.stringify(address),
      }),

    sendPhoneOtp: (token: string, phoneNumber: string) =>
      request<StatusResponse>(profile.phoneOTP, {
        method: "POST",
        token,
        body: JSON.stringify({ phoneNumber }),
      }),

    verifyPhoneOtp: (token: string, code: string) =>
      request<StatusResponse>(profile.verifyPhoneOTP, {
        method: "POST",
        token,
        body: JSON.stringify({ code }),
      }),

    getUserPayoutAccounts: (token: string) =>
      request<{ data: StatusResponse & PaymentMethod[] }>(
        profile.getUserPayoutAccounts,
        {
          token,
        },
      ),

    addBank: (
      token: string,
      params: {
        accountNumber: string;
        bankCode: string;
        bankName: string;
        accountName: string;
        currency: string;
        isDefault: boolean;
      },
    ) =>
      request<StatusResponse & PaymentMethod>(profile.addBankAccounts, {
        method: "POST",
        token,
        body: JSON.stringify(params),
      }),

    addMobileMoney: (
      token: string,
      params: {
        network: string;
        phoneNumber: string;
        isDefault: boolean;
      },
    ) =>
      request<StatusResponse & AddMobileMoneyResponse>(profile.addMobileMoney, {
        method: "POST",
        token,
        body: JSON.stringify(params),
      }),

    deleteBank: (token: string, id: string) =>
      request<StatusResponse & any>(`${profile.deleteBankAccounts}/${id}`, {
        method: "DELETE",
        token,
      }),

    updateNotification: (
      token: string,
      params: {
        pushNotificationEnable?: boolean;
        emailNotificationEnable?: boolean;
        transactionNotificationEnable?: boolean;
        loginNotificationEnable?: boolean;
      },
    ) =>
      request<StatusResponse & any>(profile.notification, {
        method: "PUT",
        token,
        body: JSON.stringify(params),
      }),

    /** Saves this phone's push token on the device the session runs on. 503 while the server cannot take one. */
    registerPushToken: (token: string, device: DeviceToken) =>
      request<StatusResponse>(profile.pushNotificationToken, {
        method: "PUT",
        token,
        body: JSON.stringify(device),
      }),

    getUserNotification: (token: string) =>
      request<StatusResponse>(profile.userNotifications, {
        token,
      }),

    getUserNotificationTypes: (token: string) =>
      request<StatusResponse & any>(profile.notificationTypes, {
        token,
      }),
  },

  bank: {
    allBanks: (token: string) =>
      request<StatusResponse & any>(bank.bankList, {
        method: "POST",
        token,
        body: JSON.stringify({}),
      }),

    mobileMoneyNetworks: (token: string) =>
      request<StatusResponse & any>(bank.mobileMoneyNetworks, {
        method: "POST",
        token,
        body: JSON.stringify({}),
      }),

    bankResolve: (
      token: string,
      params: { accountNumber: string; bankCode: string },
    ) =>
      request<StatusResponse & any>(bank.bankResolve, {
        method: "POST",
        token,
        body: JSON.stringify(params),
      }),
  },

  crypto: {
    getTokensWithChains: (token: string, params: { chain?: string; }) => {
      const url = `/api/crypto/tokens-with-chains${params.chain ? `?chain=${encodeURIComponent(params.chain)}` : ""}`

      return request<any>(url, {
        method: "GET",
        token,
      })
    },
    getWalletAssets: (token: string, params?: Partial<{ chain?: string; tokenSymbol?: string }>) => {
      const query = new URLSearchParams();
      if (params?.chain) query.set("chain", params.chain);
      if (params?.tokenSymbol) query.set("token", params.tokenSymbol);
      const search = query.toString();
      const url = search ? `/api/crypto/assets?${search}` : "/api/crypto/assets";
      return request<any>(url, {
        method: "GET",
        token
      })
    },
    getWalletDepositAddress: (token: string, params: { chain: string; }) => {
      const url = `/api/crypto/wallets?chain=${encodeURIComponent(params.chain)}`

      return request<any>(url, {
        method: "GET",
        token
      })
    },
    getWithdrawableAssets: (token: string, params?: Partial<{ tokenSymbol?: string }>) => {
      let url = `/api/crypto/withdraw/assets`
      if (params?.tokenSymbol) url += `?token=${encodeURIComponent(params.tokenSymbol)}`;
      return request<any>(url, {
        method: "GET",
        token
      })
    },
    estimateWithdrawFee: (token: string, params: { token: string; chain: string; address: string; amount: string }) => {
      const searchParams = new URLSearchParams(params);
      return request<{ data: CryptoWithdrawFeeEstimate }>(`${cryptoPaths.withdrawEstimateFee}?${searchParams.toString()}`, {
        method: "GET",
        token,
      });
    },
    getTradeQuote: (token: string, params: { action: 'buy' | 'sell'; token: string; amount: number; network?: string; amountType?: 'fiat' | 'crypto'; currency?: string }) => {
      const searchParams = new URLSearchParams();
      searchParams.append("action", params.action);
      searchParams.append("token", params.token);
      searchParams.append("amount", String(params.amount));
      if (params.network) searchParams.append("network", params.network);
      if (params.amountType) searchParams.append("amountType", params.amountType);
      if (params.currency) searchParams.append("currency", params.currency);
      return request<any>(`${cryptoPaths.tradeQuote}?${searchParams.toString()}`, {
        method: "GET",
        token,
      });
    },
    getTradeRates: (token: string, params?: { currency?: string }) => {
      const searchParams = new URLSearchParams();
      if (params?.currency) searchParams.append("currency", params.currency);
      const query = searchParams.toString();
      const url = query ? `${cryptoPaths.tradeRates}?${query}` : cryptoPaths.tradeRates;
      return request<any>(url, {
        method: "GET",
        token,
      });
    },
    getTradeTransactions: (token: string, options?: { limit?: number; page?: number; period?: string; status?: string; search?: string; type?: string }) => {
      const params = new URLSearchParams();
      if (options?.limit) params.append("limit", String(options.limit));
      if (options?.page) params.append("page", String(options.page));
      if (options?.period) params.append("period", options.period);
      if (options?.status && options.status !== 'all') params.append("status", options.status);
      if (options?.search) params.append("search", options.search);
      if (options?.type) params.append("type", options.type);
      const query = params.toString();
      const url = query ? `${cryptoPaths.tradeTransactions}?${query}` : cryptoPaths.tradeTransactions;
      return request<StatusResponse & any>(url, {
        method: "GET",
        token,
      });
    },
    getTradeAssets: (token: string, action: 'buy' | 'sell') => {
      return request<{ data: TradeAsset[] }>(`${cryptoPaths.tradeAssets}?action=${action}`, {
        method: "GET",
        token,
      });
    },
    buy: (token: string, params: { idempotencyKey: string; amount: number; token: string; network: string; pin: string; }) => {
      return request<any>("/api/crypto/buy", {
        method: "POST",
        token,
        body: JSON.stringify(params),
      })
    },
    /** One of the customer's buys, with how to pay it. Read the body with `parseBuyOrder`. */
    getBuy: (token: string, reference: string) =>
      request<unknown>(`/api/crypto/buy/${encodeURIComponent(reference)}`, { token }),
    /** Where a sale stands. Read the body with `readSale`. */
    getSale: (token: string, reference: string) =>
      request<unknown>(`/api/crypto/sell/${encodeURIComponent(reference)}`, { token }),
    sell: (token: string, params: { idempotencyKey: string; amount: number; token: string; network: string; pin: string; payoutAccountId: string; minFiatAmount: string; refundAddress?: string; }) => {
      return request<any>("/api/crypto/sell", {
        method: "POST",
        token,
        body: JSON.stringify(params),
      })
    },
    withdraw: (token: string, params: { idempotencyKey: string; token: string; chain: string; address: string; amount: string; pin: string }) => {
      return request<any>("/api/crypto/withdraw", {
        method: "POST",
        token,
        body: JSON.stringify(params),
      })
    },
    getTransactions: (token: string, options?: { limit?: number; page?: number; period?: string; status?: string; search?: string; blockchain?: string; tokenSymbol?: string; type?: string }) => {
      const params = new URLSearchParams();
      if (options?.limit) params.append("limit", String(options.limit));
      if (options?.page) params.append("page", String(options.page));
      if (options?.period) params.append("period", options.period);
      if (options?.status && options.status !== 'all') params.append("status", options.status);
      if (options?.search) params.append("search", options.search);
      if (options?.blockchain) params.append("blockchain", options.blockchain);
      if (options?.tokenSymbol) params.append("tokenSymbol", options.tokenSymbol);
      if (options?.type) params.append("type", options.type);
      const queryString = params.toString();
      const baseUrl = cryptoPaths.transactions.split('?')[0];
      const url = queryString ? `${baseUrl}?${queryString}` : baseUrl;
      return request<StatusResponse & any>(url, {
        method: "GET",
        token,
      });
    },
    getTransaction: (token: string, reference: string) => {
      return request<StatusResponse & any>(
        cryptoPaths.transaction.replace(":reference", encodeURIComponent(reference)),
        {
          method: "GET",
          token,
        },
      );
    },
  },

  transactions: {
    get: (
      token: string,
      options?: {
        limit?: number;
        offset?: number;
        type?: string;
        status?: string;
      },
    ) => {
      const params = new URLSearchParams();
      if (options?.limit) params.append("limit", String(options.limit));
      if (options?.offset) params.append("offset", String(options.offset));
      if (options?.type) params.append("type", options.type);
      if (options?.status) params.append("status", options.status);
      return request<
        StatusResponse &
        Array<{
          id: number;
          type: string;
          currency_code: string;
          amount: string;
          fee: string;
          status: string;
          recipient_user_id?: string;
          related_currency?: string;
          related_amount?: string;
          created_at: number;
        }>
      >(`${pay.transactions}?${params.toString()}`, { token });
    },
  },

  kyc: {
    getUserCountry: (token: string) =>
      request<StatusResponse & KYCCountriesResponse[]>(kyc.getUserKYCCountry, {
        token,
      }),

    getCountries: (token: string) =>
      request<StatusResponse & KYCCountriesResponse[]>(kyc.getKYCCountries, {
        token,
      }),
  },


};
