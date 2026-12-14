// Shapes copied from the backend: pay/transaction-history.util.ts, crypto-transaction-history.util.ts and
// CryptoService.getTradeTransactions. Dates are fixed relative to "now" so Today and Yesterday read the same each run.
const hoursAgo = (h) => new Date(Date.now() - h * 3600_000).toISOString();

const money = (over) => ({
  id: 'm1', type: 'WITHDRAW', reference: 'WD-7F3K29', icon: 'withdraw', title: 'Withdrawal', sub: 'Via Bank Transfer',
  status: 'COMPLETED', statusLabel: 'Completed', amountLocal: '25000.00', totalAmount: '25050.00', formattedAmount: '-₦25,050.00',
  fee: '50.00', direction: 'debit', currency: 'NGN', symbol: '₦', date: hoursAgo(2), time: '2 hours ago', hasReceipt: true, ...over,
});

const moneyItems = [
  money({}),
  money({ id: 'm2', type: 'DEPOSIT', reference: 'DP-2B9X41', title: 'Deposit', sub: 'Via Bank Transfer', amountLocal: '100000.00', totalAmount: '100000.00', formattedAmount: '+₦100,000.00', fee: '0.00', direction: 'credit', date: hoursAgo(5) }),
  money({ id: 'm3', type: 'SEND', reference: 'TR-91LQ07', title: 'Sent to @emma', sub: 'Wallet transfer', status: 'PROCESSING', statusLabel: 'Processing', amountLocal: '5000.00', totalAmount: '5000.00', formattedAmount: '-₦5,000.00', fee: '0.00', hasReceipt: false, date: hoursAgo(8) }),
  money({ id: 'm4', type: 'WITHDRAW', reference: 'WD-00AA11', status: 'FAILED', statusLabel: 'Failed', amountLocal: '8000.00', totalAmount: '8050.00', formattedAmount: '-₦8,050.00', hasReceipt: false, date: hoursAgo(30) }),
  money({ id: 'm5', type: 'RECEIVE', reference: 'TR-44CC82', title: 'Received from @tunde', sub: 'Wallet transfer', amountLocal: '12000.00', totalAmount: '12000.00', formattedAmount: '+₦12,000.00', fee: '0.00', direction: 'credit', date: hoursAgo(52) }),
  money({ id: 'm6', type: 'DEPOSIT', reference: 'DP-ODD001', title: 'Deposit', status: 'REVIEWING', statusLabel: 'Reviewing', amountLocal: '3000.00', totalAmount: '3000.00', formattedAmount: '+₦3,000.00', fee: '0.00', direction: 'credit', hasReceipt: false, date: hoursAgo(70) }),
];

const moneyPage = (items) => ({
  data: { currency: 'NGN', symbol: '₦', items, total: items.length, page: 1, limit: 20, totalPages: 1,
    analytics: { totalSent: 38050, totalReceived: 112000, netFlow: 73950, txCount: 9 } },
});

const BSC_HASH = '0xabc123abc123abc123abc123abc123abc123abc123abc123abc123abc123abcd';
const crypto = (over) => ({
  id: 'c1', reference: 'CW-31TT90', type: 'withdraw', txType: 'outgoing', title: 'Withdrawal USDT', sub: 'To: 0x1234...abcd',
  status: 'completed', statusLabel: 'Completed', amount: '25.50000000', networkFee: '1.00000000', platformFee: null, direction: 'debit',
  tokenSymbol: 'USDT', tokenName: 'Tether', blockchain: 'bsc', blockchainName: 'BNB Smart Chain', contractAddress: null,
  fromAddress: '0xfrom000000000000000000000000000000000001', toAddress: '0xto00000000000000000000000000000000000002',
  txHash: BSC_HASH, hash: BSC_HASH, explorerUrl: `https://bscscan.com/tx/${BSC_HASH}`, confirmation: 'Confirmed on-chain',
  confirmed: true, confirmedAt: hoursAgo(1), note: null, createdAt: hoursAgo(2), hasReceipt: true, ...over,
});
const cryptoItems = [
  crypto({}),
  crypto({ id: 'c2', reference: 'CD-55AB10', type: 'deposit', txType: 'incoming', title: 'Deposit BTC', tokenSymbol: 'BTC', amount: '0.00210000', networkFee: null, direction: 'credit', blockchain: 'btc', blockchainName: 'Bitcoin', createdAt: hoursAgo(26), explorerUrl: null, txHash: 'f'.repeat(64), hash: 'f'.repeat(64) }),
  crypto({ id: 'c3', reference: 'CW-77ZZ00', status: 'processing', statusLabel: 'Processing', confirmed: false, createdAt: hoursAgo(3), hasReceipt: false }),
];
const BASE_HASH = `0x${'9d4c'.repeat(16)}`;
// The app knows neither chain: the server has an explorer for the first and none for the second
const onBase = crypto({ reference: 'CW-BASE01', blockchain: 'base', blockchainName: 'Base', txHash: BASE_HASH, hash: BASE_HASH, explorerUrl: `https://basescan.org/tx/${BASE_HASH}` });
const onCelo = crypto({ reference: 'CW-CELO01', blockchain: 'celo', blockchainName: 'Celo', txHash: BASE_HASH, hash: BASE_HASH, explorerUrl: null });
const cryptoPage = (items) => ({ data: { items, total: items.length, page: 1, limit: 20, totalPages: 1 } });

const trade = (over) => ({
  id: 't1', reference: 'BUY-8K2P31', type: 'buy', title: 'Bought USDT', status: 'pending', saleState: null, cryptoAmount: '32.50000000',
  cryptoCurrency: 'USDT', fiatAmount: '50000.00', fiatCurrency: 'NGN', fee: '250.00000000', rate: '1530.00000000', cryptoUsdPrice: '1.00010000',
  network: 'BEP20', blockchain: 'BEP20', toAddress: '0xwallet0000000000000000000000000000000003', fromAddress: '0xwallet0000000000000000000000000000000003',
  date: '2026-12-14', createdAt: hoursAgo(1), ...over,
});
const tradeItems = [
  trade({}),
  trade({ id: 't2', reference: 'SELL-3D7M20', type: 'sell', title: 'Sold USDT', status: 'processing', saleState: 'QUIDAX_RECEIVED', createdAt: hoursAgo(4) }),
  trade({ id: 't3', reference: 'BUY-1A1A90', status: 'completed', createdAt: hoursAgo(28) }),
  trade({ id: 't4', reference: 'SELL-REFUND', type: 'sell', title: 'Sold USDT', status: 'failed', saleState: 'REFUNDED', createdAt: hoursAgo(50) }),
];
const tradePage = (items) => ({
  data: { items, total: items.length, page: 1, limit: 20, totalPages: 1,
    analytics: { currency: 'NGN', byCurrency: { NGN: { sent: '50000.00', received: '31200.50', net: '-18799.50', count: 4 } } } },
});

const empty = (page) => page([]);
const err500 = { $status: 500, body: { message: 'Internal server error' } };

module.exports = {
  api: {
    'GET /pay/transactions': moneyPage(moneyItems),
    'GET /crypto/transactions': cryptoPage(cryptoItems),
    'GET /crypto/trade-transactions': tradePage(tradeItems),
    'GET /pay/transactions/WD-7F3K29': { data: moneyItems[0] },
    'GET /pay/transactions/WD-00AA11': { data: moneyItems[3] },
    'GET /pay/transactions/DP-ODD001': { data: moneyItems[5] },
    'GET /crypto/transactions/CW-31TT90': { data: cryptoItems[0] },
    'GET /crypto/transactions/CW-BASE01': { data: onBase },
    'GET /crypto/transactions/CW-CELO01': { data: onCelo },
  },
  shots: [
    { name: 'list-money-dark', route: '/transaction/transactions' },
    { name: 'list-money-light', route: '/transaction/transactions', dark: false },
    { name: 'list-money-dark-375', route: '/transaction/transactions', width: 375 },
    { name: 'list-crypto-dark', route: '/transaction/transactions?category=crypto' },
    { name: 'list-trade-dark', route: '/transaction/transactions?category=trade', height: 1000 },
    { name: 'list-loading', route: '/transaction/transactions', api: { 'GET /pay/transactions': 'loading' } },
    { name: 'list-empty', route: '/transaction/transactions', api: { 'GET /pay/transactions': empty(moneyPage) } },
    { name: 'list-empty-filtered', route: '/transaction/transactions?status=failed', api: { 'GET /pay/transactions': empty(moneyPage) } },
    { name: 'list-error', wait: 4000, route: '/transaction/transactions', api: { 'GET /pay/transactions': err500 } },
    { name: 'list-offline', wait: 4000, route: '/transaction/transactions', api: { 'GET /pay/transactions': 'offline' } },
    { name: 'list-filters', route: '/transaction/transactions', act: async (page) => { await page.getByRole('button', { name: /Filters/ }).click(); } },
    { name: 'detail-money-done-dark', route: '/pay/fiat-receipt?reference=WD-7F3K29', height: 1000 },
    { name: 'detail-money-done-light', route: '/pay/fiat-receipt?reference=WD-7F3K29', dark: false, height: 1000 },
    { name: 'detail-money-failed-375', route: '/pay/fiat-receipt?txId=WD-00AA11', width: 375, height: 1000 },
    { name: 'detail-money-unknown-status', route: '/pay/fiat-receipt?reference=DP-ODD001', height: 1000 },
    { name: 'detail-crypto', route: '/transaction/crypto-transaction-detail?reference=CW-31TT90', height: 1200 },
    { name: 'detail-crypto-base-light', route: '/transaction/crypto-transaction-detail?reference=CW-BASE01', dark: false, height: 1200 },
    { name: 'detail-crypto-nolink-dark', route: '/transaction/crypto-transaction-detail?reference=CW-CELO01', height: 1200 },
    { name: 'detail-trade-awaiting', route: '/transaction/trade-transaction-detail?reference=BUY-8K2P31', height: 1200 },
    { name: 'detail-trade-refunded', route: '/transaction/trade-transaction-detail?reference=SELL-REFUND', height: 1200 },
    { name: 'detail-loading', route: '/pay/fiat-receipt?reference=WD-7F3K29', api: { 'GET /pay/transactions/WD-7F3K29': 'loading' } },
    { name: 'detail-not-found', wait: 4000, route: '/pay/fiat-receipt?reference=NOPE', api: { 'GET /pay/transactions/NOPE': { $status: 404, body: { message: 'Transaction not found' } } } },
    { name: 'detail-error', wait: 4000, route: '/pay/fiat-receipt?reference=WD-7F3K29', api: { 'GET /pay/transactions/WD-7F3K29': err500 } },
  ],
};
