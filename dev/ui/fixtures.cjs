/** Mock people, balances and prices for screenshots. Not real data. */
const user = { id: 'u1', email: 'demo@example.com', firstName: 'Emma', lastName: 'Paul', username: 'emmapaul' };
const me = {
  ...user, phone: '2348012345678', createdAt: '2026-01-01T00:00:00Z', accountStatus: 'active', fingerprint: false, twoFactorAuth: false,
  lastActiveAt: '2026-12-10T00:00:00Z', devices: [],
  profile: { phoneVerified: true, kycLevel: 1, kycStatus: 'verified', vipLevel: 0, countryCode: 'NG', currencyCode: 'NGN', state: '', city: '', country: 'Nigeria', avatar: '', defaultCurrency: 'NGN', identityVerified: true, profileUpdated: true, pushNotificationEnable: true, emailNotificationEnable: true, transactionNotificationEnable: true, loginNotificationEnable: true },
};
const overview = {
  wallet: { label: 'Naira', currency: 'NGN', symbol: '₦', balance: '71000.00', availableBalance: '71000.00', balanceInUsd: '46.44' },
  crypto: { assets: [
    { tokenName: 'Bitcoin', tokenSymbol: 'BTC', balance: '0.15650000', balanceInUsd: '10520.40' },
    { tokenName: 'Ethereum', tokenSymbol: 'ETH', balance: '3.00000000', balanceInUsd: '10368.00' },
    { tokenName: 'Tether', tokenSymbol: 'USDT', balance: '20.25000000', balanceInUsd: '20.25' },
  ], balanceInUsd: '20908.65', balanceInLocal: null },
  total: { balanceInUsd: '20955.09', balanceInLocal: null },
  kyc: { status: 'verified', level: 1, label: 'Verified' }, vipTier: 'Bronze',
  exchangeRate: { usdToLocal: 1530, buy: 1530, sell: 1500 }, accountStatus: 'active', quickSend: [], actions: [],
};
const settings = { tradingEnabled: true, cryptoWithdrawalsEnabled: true, cryptoDepositsEnabled: true, maintenanceMode: false };
const ticker = (id, symbol, name, price, c24, vol) => ({
  id, cmcId: id, rank: id, cmc_rank: id, symbol, baseCoin: symbol, quoteCoin: 'USD', name, price, change24h: c24, percent_change_24h: c24,
  percent_change_1h: 0.1, percent_change_7d: c24 * 2, volume24h: vol, marketCap: price * 1e8, logo: `https://mock.logos.test/${symbol}.svg`, formattedPrice: '', status: 'online',
});
const tickers = [
  ticker(1, 'BTC', 'Bitcoin', 67234, 1.41, 28.4e9), ticker(2, 'ETH', 'Ethereum', 3456, 2.34, 14.2e9), ticker(3, 'USDT', 'Tether', 1, -0.02, 52.1e9),
  ticker(4, 'BNB', 'BNB', 587.74, 0.82, 1.9e9), ticker(5, 'SOL', 'Solana', 145.3, 5.67, 3.3e9), ticker(6, 'XRP', 'XRP', 0.52, -1.23, 1.2e9),
];
module.exports = { user, me, overview, settings, tickers, ticker };
