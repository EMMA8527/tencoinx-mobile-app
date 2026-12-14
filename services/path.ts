export const auth = {
  signup: "/api/auth/signup",
  login: "/api/auth/signin",
  loginPin: "/api/auth/signin/pin",
  unlock: "/api/auth/unlock",
  verifyLogin: "/api/auth/signin/verify",
  forgotPassword: "/api/auth/forgot-password",
  resetPassword: "/api/auth/reset-password",
};

export const user = {
  me: "/api/user/me",
  overview: "/api/user/overview",
  changePassword: "/api/user/change-password",
  changePIN: "/api/user/pin/change",
  name: "/api/user/me/name",
  username: "/api/user/me/username",
  deviceLogout: "/api/user/device/logout",
  logoutAll: "/api/user/logout-all",
  forgotPin: "/api/user/forgot-pin",
  resetPin: "/api/user/reset-pin",
  logout: "/api/user/logout",
  delete: "/api/user/delete-account",
};

export const profile = {
  address: "/api/profile/address",
  phoneOTP: "/api/profile/phone-number/otp",
  verifyPhoneOTP: "/api/profile/phone-number/verify",
  createVirtualAccount: "/api/profile/virtual-account",
  getUserPayoutAccounts: "/api/profile/payout-accounts",
  addBankAccounts: "/api/profile/bank-account",
  deleteBankAccounts: "/api/profile/payout-accounts",
  pushNotificationToken: "/api/profile/push-notification-token",
  addMobileMoney: "/api/profile/mobile-money",
  notification: "/api/profile/notification",
  notificationTypes: "/api/profile/notifications/types",
  userNotifications: "/api/profile/notifications",
};

export const kyc = {
  getUserKYCCountry: "/api/kyc/country",
  getKYCCountries: "/api/kyc/countries",
};

export const pay = {
  deposit: "/api/pay/deposit",
  withdraw: "/api/pay/withdraw",
  findRecipient: "/api/pay/send/find-recipient",
  send: "/api/pay/send",
  beneficiaries: "/api/pay/beneficiaries",
  transactions: "/api/pay/transactions?limit=10",
  transaction: "/api/pay/transactions/:reference",
};

export const crypto = {
  tokensWithChains: "/api/crypto/tokens-with-chains",
  assets: "/api/crypto/assets",
  wallets: "/api/crypto/wallets",
  withdrawableAssets: "/api/crypto/withdraw/assets",
  withdrawEstimateFee: "/api/crypto/withdraw/estimate-fee",
  tradeQuote: "/api/crypto/trade-quote",
  tradeRates: "/api/crypto/trade-rates",
  tradeAssets: "/api/crypto/trade-assets",
  tradeTransactions: "/api/crypto/trade-transactions",
  buy: "/api/crypto/buy",
  sell: "/api/crypto/sell",
  withdraw: "/api/crypto/withdraw",
  transactions: "/api/crypto/transactions?limit=10",
  transaction: "/api/crypto/transactions/:reference",
};

export const market = {
  tickers: "/api/market/tickers",
  tickerDetails: "/api/market/tickers/:symbol",
  prices: "/api/market/prices",
};

export const bank = {
  bankList: "/api/bank/list",
  mobileMoneyNetworks: "/api/bank/mobile-money-networks",
  bankResolve: "/api/bank/resolve",
};

export const platform = {
  settings: "/api/platform/settings",
  fiatCurrencies: "/api/platform/fiat-currencies",
  kycRules: "/api/platform/kyc-tier-rules",
};


export const support = {
  tickets: "/api/support/tickets",
  unread: "/api/support/tickets/unread",
};
