export interface PlatformFeatureFlags {
  fiatWithdrawalsEnabled: boolean;
  cryptoWithdrawalsEnabled: boolean;
  fiatDepositsEnabled: boolean;
  fiatSendEnabled: boolean;
  cryptoDepositsEnabled: boolean;
  tradingEnabled: boolean;
  cardsEnabled: boolean;
}

export type PlatformFeature = keyof PlatformFeatureFlags;

/** Features that can also be switched off for a single user on their profile. */
export type ProfileFeatureFlags = Omit<PlatformFeatureFlags, "cardsEnabled">;

/**
 * Buy, deposit, withdraw, send and card fund limits are in the user's local
 * currency; sell, crypto send, convert and card withdraw are in USD.
 * Deposits have no minimum.
 */
export interface TransactionLimits {
  cryptoBuyMin: number;
  cryptoBuyMax: number;
  cryptoSellMin: number;
  cryptoSellMax: number;
  cryptoSendMin: number;
  cryptoSendMax: number;
  cryptoConvertMin: number;
  cryptoConvertMax: number;
  fiatDepositMax: number;
  fiatWithdrawMin: number;
  fiatWithdrawMax: number;
  fiatSendMin: number;
  fiatSendMax: number;
  cardFundMin: number;
  cardFundMax: number;
  cardWithdrawMin: number;
  cardWithdrawMax: number;
}

/** Percentages of the transaction amount, charged on top of it. */
export interface PlatformFees {
  fiatWithdrawFeePercent: number;
  /** Charged on top of the fiat amount when buying crypto. */
  cryptoBuyFeePercent: number;
  /** Taken out of the fiat proceeds when selling crypto. */
  cryptoSellFeePercent: number;
}

export interface PlatformStatus extends PlatformFeatureFlags, TransactionLimits, PlatformFees {
  maintenanceMode: boolean;
  maintenanceMessage: string;
}
