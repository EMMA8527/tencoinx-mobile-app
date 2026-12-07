import { PaymentMethods } from "@/types/pay.types";
import { ProfileFeatureFlags } from "@/types/platform";
import { CryptoWalletAsset } from "@/types/crypto";
import { CheckCircle, Clock, Loader, XCircle } from "lucide-react-native";

export const statusConfig: Record<
  TxStatus,
  { color: string; icon: typeof CheckCircle; label: string }
> = {
  pending: { color: 'warning', icon: Clock, label: 'Pending' },
  processing: { color: 'info', icon: Loader, label: 'Processing' },
  completed: { color: 'success', icon: CheckCircle, label: 'Completed' },
  failed: { color: 'danger', icon: XCircle, label: 'Failed' },
};

export interface StatusResponse {
  success?: boolean;
  statusCode?: number;
  message: string;
  error?: string;
}

export interface AppUser {
  id: string;
  uid: string;
  email: string;
  phone: string;
  firstName: string;
  lastName: string;
  otherName?: string | null;
  username: string;
  kycLevel: number;
  kycStatus: string;
  userType: "Personal" | "Business";
}

export interface AuthResponse {
  token: string;
  user: AppUser;
}

export interface AuthLoginResponse {
  userId: string;
}

export interface AuthSignUpResponse {
  token?: string;
  user: AppUser;
}

export interface WhiteBitWallet {
  currency: string;
  available: string;
  freeze: string;
}

export interface WhiteBitMarketData {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  volume24h: number;
  high24h: number;
  low24h: number;
}

export interface isKYCVerifiedResponse {
  data: {
    kycStatus: string;
    identityVerified: boolean;
    session: string | null;
  };
}

export interface PaymentMethod {
  id: string;
  type?: PaymentMethods;
  bankName: string;
  accountName: string;
  accountNumber: string;
  currency: string;
  paymentMethod?: string;
  paymentMethodId?: string;
  isDefault: boolean;
  verified?: boolean;
  createdAt?: string;
}

export interface AddMobileMoneyResponse {
  id: string;
  type?: PaymentMethods;
  bankName: string;
  accountName: string;
  accountNumber: string;
  currency: string;
  paymentMethod?: string;
  paymentMethodId?: string;
  isDefault: boolean;
  verified?: boolean;
  createdAt?: string;
}

export interface BankInfo {
  id?: number;
  name: string;
  code: string;
}

export interface BankResolve {
  accountNumber: string;
  accountName: string;
}

export interface MeResponse {
  id: string;
  uid?: string;
  email: string;
  phone: string;
  firstName: string;
  lastName: string;
  otherName?: string | null;
  username: string;
  userType?: string;
  createdAt: string;
  accountStatus: string;
  fingerprint: boolean;
  twoFactorAuth: boolean;
  lastActiveAt: string;
  profile: {
    phoneVerified: boolean;
    kycLevel: number;
    kycStatus: string;
    vipLevel: number;
    countryCode: string;
    currencyCode: string;
    state: string;
    city: string;
    country: string;
    avatar: string;
    defaultCurrency: string;
    identityVerified: boolean;
    identityVerifiedAt?: string;
    profileUpdated: boolean;
    reviewMessage?: string | null;
    idVerificationMsg?: string | null;
    idVerificationIsProcessing?: boolean;
    pushNotificationEnable: boolean;
    emailNotificationEnable: boolean;
    transactionNotificationEnable: boolean;
    isUnderReview?: boolean;
    loginNotificationEnable: boolean;
  } & Partial<ProfileFeatureFlags>;
  devices: {
    id: string;
    deviceId: string;
    deviceName: string;
    platform: "ios" | "android";
    lastSeenAt: string;
    isCurrent: boolean;
  }[];
  settings?: {
    dojah_widget_id?: string | null;
  } | null;
}


export interface AuthVerifyResponse {
  accessToken: string;
  refreshToken?: string;
  expiresAt: string;
  user: AppUser;
}

export interface KYCDocumentTypesResponse {
  countryCode: string;
  data: {
    type: string;
    label: string;
    description: string;
    requiresIdNumber: boolean;
    requiresDocumentUpload: boolean;
    requiresBackImage: boolean;
    estimatedMinutes: string;
    recommended: boolean;
  }[];
}

export interface FiatCurrenciesInfo {
  id: string;
  country: string;
  countryCode: string;
  flag: string;
  currencyName: string;
  currencyCode: string;
  phonePrefix: string;
  lang: string;
  symbol: string;
  isActive: boolean;
  depositEnabled: boolean;
  withdrawEnabled: boolean;
  note: string;
  paymentMethods: string[];
  minDeposit: number;
  maxDeposit: number;
  minWithdraw: number;
  maxWithdraw: number;
  modifiedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface KYCCountriesResponse {
  data: { [countryCode: string]: { name: string; flag: string } };
  message: string;
}

export const STORAGE_KEYS = {
  // Authentication
  TOKEN: "tcx_token",
  REFRESH_TOKEN: "tcx_refresh_token",
  EXP_AT: "tcx_token_exp_at",
  LAST_ACTIVITY_AT: "tcx_last_activity_at",

  // User
  USER: "tcx_user",
  USER_ID: "tcx_user_id",
  LAST_EMAIL: "tcx_last_email",
  LOCATION: "tcx_user_location",
  VIP_LEVEL: "tcx_vip_level",
  TRADING_VOLUME: "tcx_trading_volume",
  USERNAME_COUNTER: "tcx_username_counter",
  IS_VERIFIED: "tcx_is_verified",
  INVITATION_CODE: "tcx_invitation_code",
  VERIFICATION: "tcx_verification",

  // PIN & Security
  PIN: "tcx_pin",
  HAS_PIN: "tcx_has_pin",
  PIN_RESET_AT: "tcx_pin_reset_at",
  DEVICE_ID: "tcx_device_id",
  DEVICE_SWITCH_AT: "tcx_device_switch_at",
  DEVICES: "tcx_devices",

  // Onboarding & Terms
  HAS_SEEN_LANGUAGE: "tcx_has_seen_language",
  HAS_ACCEPTED_PAY_TERMS: "tcx_accepted_pay_terms",
  HAS_ACCEPTED_CARD_TERMS: "tcx_accepted_card_terms",

  // Remote Config
  PLATFORM_STATUS: "tcx_rc_platform_status_v3",
} as const;

export type TxStatus = "pending" | "processing" | "completed" | "failed";

export interface MockTransaction {
  id: string;
  type:
  | "deposit"
  | "withdraw"
  | "debit"
  | "credit"
  | "send"
  | "request"
  | "receive"
  | "card_fund";
  title: string;
  sub: string;
  amountLocal: number;
  time: string;
  status: TxStatus;
  reference: string;
  date: string;
  method: string;
}

export interface OverviewExchangeRate {
  /** Local units per 1 USD used across the app (the Yellow Card sell rate). */
  usdToLocal: number;
  buy: number;
  sell: number;
  formatted: string;
  usdFormatted: string;
  updatedAt: string | null;
}

export interface QuickSendContact {
  id: string;
  name: string;
  username: string | null;
  avatar: string | null;
}

/** GET /api/user/overview — money values are decimal strings; null when no exchange rate is available. */
export interface UserOverview {
  wallet: {
    label: string;
    currency: string;
    symbol: string;
    balance: string;
    availableBalance: string;
    balanceInUsd: string | null;
  };
  crypto: {
    assets: CryptoWalletAsset[];
    balanceInUsd: string;
    balanceInLocal: string | null;
  };
  total: {
    balanceInUsd: string | null;
    balanceInLocal: string | null;
  };
  kyc: {
    status: string;
    level: number;
    label: string;
  };
  vipTier: string;
  exchangeRate: OverviewExchangeRate | null;
  accountStatus: string;
  quickSend: QuickSendContact[];
  actions: string[];
}

export interface OverviewResponse {
  data: UserOverview;
}
