import { API_BASE_URL } from "@/constants/api";
import { ApiError, isSessionRefusal, refusalText, SessionEndedError } from "./apiError";
import type { DeviceToken } from "./pushRegistrar";
import { isSupportRoute } from "./supportRoutes";
import type { SupportCredential } from "./supportSession";
import { auth, bank, crypto as cryptoPaths, kyc, market as marketPaths, pay, platform, profile, support, user } from "./path";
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
  /** Names some refusals. Older servers send none. */
  code?: unknown;
}

/** Money requests wait on payment providers, so they get longer than reads before the app stops waiting. */
const READ_TIMEOUT_MS = 30_000;
const WRITE_TIMEOUT_MS = 60_000;

type SessionRefusedListener = (token: string) => void;
let sessionRefused: SessionRefusedListener = () => undefined;

/** Called with the token of every request whose session the server refused, also when several fail at once. */
export function onSessionRefused(listener: SessionRefusedListener): () => void {
  sessionRefused = listener;
  return () => {
    sessionRefused = () => undefined;
  };
}

/** A full session's token, or a support-only sign-in. Only the requests open to both take this. */
export type SupportCaller = string | SupportCredential;

let supportOnly = false;

/** While on, the app is signed in to support only: any request the server would refuse is stopped here, unsent. */
export function limitToSupport(on: boolean): void {
  supportOnly = on;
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

async function request<T>(
  path: string,
  options: RequestInit & { token?: SupportCaller } = {},
): Promise<T> {
  const { token, ...fetchOptions } = options;
  const method = (fetchOptions.method || "GET").toUpperCase();
  if ((supportOnly || typeof token === "object") && !isSupportRoute(method, path)) {
    throw new ApiError("You can only use support right now.", 403, "SUPPORT_SESSION_ONLY");
  }
  // The caller's token first: during an unlock the stored one can still be the old session's
  const authToken =
    typeof token === "object" ? token.token : (token ?? (await secureStorage.getItem(STORAGE_KEYS.TOKEN)));

  const url = `${API_BASE_URL}${path}`;
  if (typeof __DEV__ !== "undefined" && __DEV__) {
    console.log(`[API] ${method} ${url}`);
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(fetchOptions.headers as Record<string, string>),
  };
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  const res = await fetchWithTimeout(url, { ...fetchOptions, headers });
  const body = (await res.json().catch(() => ({}))) as ApiResponse<T>;

  if (!res.ok) {
    const message = refusalText(body.message ?? body.error);
    if (authToken && isSessionRefusal(res.status, message)) {
      sessionRefused(authToken);
      throw new SessionEndedError();
    }
    const code = typeof body.code === "string" ? body.code : undefined;
    throw new ApiError(message ?? `Request failed: ${res.status}`, res.status, code);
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

    logout: (token: SupportCaller) =>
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
    /** `supportOnly`: a restricted customer asks for support alone (D-039). Sent in this step and in the code step. */
    login: (email: string, password: string, supportOnly = false) =>
      request<StatusResponse & AuthLoginResponse>(auth.login, {
        method: "POST",
        body: JSON.stringify({ email, password, ...(supportOnly ? { supportOnly } : {}) }),
      }),

    loginWithPin: (userId: string, pin: string) =>
      request<StatusResponse & AuthVerifyResponse>(auth.loginPin, {
        method: "POST",
        body: JSON.stringify({ userId, pin }),
      }),

    /** Checks the PIN on a session that is still running. Starts no new one. */
    unlock: (token: string, pin: string) =>
      request<StatusResponse>(auth.unlock, {
        method: "POST",
        token,
        body: JSON.stringify({ pin }),
      }),

    verifyLogin: (userId: string, code: string) =>
      request<StatusResponse & AuthVerifyResponse>(auth.verifyLogin, {
        method: "POST",
        body: JSON.stringify({ userId, code }),
      }),

    /** The code step of a support-only sign-in. Read the body with `readSupportSignIn`. */
    verifySupportLogin: (userId: string, code: string) =>
      request<unknown>(auth.verifyLogin, {
        method: "POST",
        body: JSON.stringify({ userId, code, supportOnly: true }),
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

  support: {
    /** The customer's requests, latest first. Read the body with `parseTicketList`. */
    list: (token: SupportCaller, params: { cursor?: string; limit?: number } = {}) => {
      const query = new URLSearchParams();
      if (params.cursor) query.set("cursor", params.cursor);
      if (params.limit) query.set("limit", String(params.limit));
      const search = query.toString();
      return request<unknown>(search ? `${support.tickets}?${search}` : support.tickets, { token });
    },

    /** How many requests have an answer not read yet. Read the body with `parseUnreadCount`. */
    unread: (token: SupportCaller) => request<unknown>(support.unread, { token }),

    /** One request with a page of its messages, oldest first. Reading it marks it read. Read the body with `parseConversationPage`. */
    get: (token: SupportCaller, id: string, params: { cursor?: string; limit?: number } = {}) => {
      const query = new URLSearchParams();
      if (params.cursor) query.set("cursor", params.cursor);
      if (params.limit) query.set("limit", String(params.limit));
      const search = query.toString();
      return request<unknown>(`${support.tickets}/${encodeURIComponent(id)}${search ? `?${search}` : ""}`, { token });
    },

    /** Asks for help. The same key again answers with the request the first try made. */
    open: (
      token: SupportCaller,
      idempotencyKey: string,
      body: { category: string; subject: string; message: string; transaction?: { kind: string; id: string } },
    ) =>
      request<unknown>(support.tickets, {
        method: "POST",
        token,
        headers: { "Idempotency-Key": idempotencyKey },
        body: JSON.stringify(body),
      }),

    /** Writes in a request. The same key again answers with the message the first try wrote. Read the body with `parseWrittenMessage`. */
    write: (token: SupportCaller, id: string, idempotencyKey: string, message: string) =>
      request<unknown>(`${support.tickets}/${encodeURIComponent(id)}/messages`, {
        method: "POST",
        token,
        headers: { "Idempotency-Key": idempotencyKey },
        body: JSON.stringify({ message }),
      }),

    /** Closes a request for good. Closing a closed one is no error. */
    close: (token: SupportCaller, id: string) =>
      request<unknown>(`${support.tickets}/${encodeURIComponent(id)}/close`, { method: "POST", token }),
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
