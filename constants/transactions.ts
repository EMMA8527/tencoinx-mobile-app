export type TxStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'suspended';
export type TxType = 'buy' | 'sell' | 'send' | 'receive' | 'convert' | 'deposit' | 'withdraw' | 'fiat_send' | 'fee' | 'fiat_request' | 'referral_reward' | 'referral_pending' | 'referral_withdrawal';
export type TxCategory = 'crypto' | 'fiat' | 'referral' | 'all';

export interface Transaction {
  id: string;
  type: TxType;
  title: string;
  description: string;
  amount: string;
  amountUsd: number;
  amountColor: 'success' | 'danger' | 'neutral';
  date: string;
  timestamp: number;
  status: TxStatus;
  statusDetail?: string;
  currency: string;
  network?: string;
  txHash?: string;
  walletAddress?: string;
  senderAddress?: string;
  receiverAddress?: string;
  fee?: string;
  feeAmount?: number;
  note?: string;
  confirmations?: { current: number; required: number };
  geoRestricted?: boolean;
  restrictedRegion?: string;
  username?: string;
  uid?: string;
  userType?: 'Personal' | 'Business';
}

export const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-ref-001',
    type: 'referral_reward',
    title: 'Referral Reward',
    description: 'Friend completed $500+ crypto transactions',
    amount: '+$3.00',
    amountUsd: 3,
    amountColor: 'success',
    date: 'Today, 2:12 PM',
    timestamp: Date.now() - 1800000,
    status: 'completed',
    statusDetail: 'Referral reward credited to available rewards',
    currency: 'USD',
    note: 'Referral Earnings',
    username: 'emma_paul',
    uid: 'TCX-USER-00000040001',
    userType: 'Personal',
  },
  {
    id: 'tx-ref-002',
    type: 'referral_pending',
    title: 'Pending Reward',
    description: 'Friend completed verification',
    amount: '+$3.00',
    amountUsd: 3,
    amountColor: 'neutral',
    date: 'Today, 11:40 AM',
    timestamp: Date.now() - 10800000,
    status: 'pending',
    statusDetail: 'Waiting for referred friend to complete $500+ crypto transactions',
    currency: 'USD',
    note: 'Pending Rewards',
    username: 'emma_paul',
    uid: 'TCX-USER-00000040001',
    userType: 'Personal',
  },
  {
    id: 'tx-ref-003',
    type: 'referral_withdrawal',
    title: 'Withdrawal to TCX Wallet',
    description: 'Sent to user’s TCX Wallet',
    amount: '-$6.00',
    amountUsd: 6,
    amountColor: 'danger',
    date: 'Yesterday, 4:25 PM',
    timestamp: Date.now() - 79200000,
    status: 'completed',
    statusDetail: 'Referral rewards transferred to TCX Wallet',
    currency: 'USD',
    note: 'Withdrawals to TCX Wallet',
    username: 'emma_paul',
    uid: 'TCX-USER-00000040001',
    userType: 'Personal',
  },
  {
    id: 'tx-001',
    type: 'buy',
    title: 'Bought Bitcoin',
    description: 'BTC Purchase',
    amount: '+0.0025 BTC',
    amountUsd: 245.50,
    amountColor: 'success',
    date: 'Today, 2:30 PM',
    timestamp: Date.now() - 3600000,
    status: 'completed',
    statusDetail: 'Transaction confirmed on-chain',
    currency: 'BTC',
    network: 'Bitcoin',
    txHash: '3a7b2c1d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b',
    walletAddress: 'bc1q9h5yjqka...m3vz7xpfgx',
    receiverAddress: 'bc1q9h5yjqka...m3vz7xpfgx',
    fee: '0.0001 BTC',
    feeAmount: 9.82,
    note: 'Monthly DCA purchase',
    confirmations: { current: 6, required: 6 },
    username: 'emma_paul',
    uid: 'TCX-USER-00000040001',
    userType: 'Personal',
  },
  {
    id: 'tx-002',
    type: 'deposit',
    title: 'Fiat Deposit',
    description: 'Via Bank Transfer',
    amount: '+₦50,000',
    amountUsd: 30.96,
    amountColor: 'success',
    date: 'Today, 1:15 PM',
    timestamp: Date.now() - 7200000,
    status: 'processing',
    statusDetail: 'Waiting for bank confirmation',
    currency: 'NGN',
    fee: '₦150',
    feeAmount: 0.09,
    note: 'Wallet top-up',
    username: 'emma_paul',
    uid: 'TCX-USER-00000040001',
    userType: 'Personal',
  },
  {
    id: 'tx-003',
    type: 'send',
    title: 'Sent USDT',
    description: 'To 0x8f3...4a2b',
    amount: '-50 USDT',
    amountUsd: 50.00,
    amountColor: 'danger',
    date: 'Today, 11:00 AM',
    timestamp: Date.now() - 14400000,
    status: 'completed',
    statusDetail: 'Confirmed with 35 block confirmations',
    currency: 'USDT',
    network: 'TRC-20',
    txHash: '7f8e9d0c1b2a3456789abcdef0123456789abcde',
    walletAddress: 'TN4fR...8Xkp',
    senderAddress: 'TKz9V...3mXp',
    receiverAddress: 'TN4fR...8Xkp',
    fee: '1 USDT',
    feeAmount: 1.00,
    note: 'Sent to John',
    confirmations: { current: 35, required: 20 },
    username: 'emma_paul',
    uid: 'TCX-USER-00000040001',
    userType: 'Personal',
  },
  {
    id: 'tx-004',
    type: 'convert',
    title: 'Converted ETH → BTC',
    description: 'Crypto Conversion',
    amount: '0.5 ETH → 0.028 BTC',
    amountUsd: 1625.00,
    amountColor: 'success',
    date: 'Yesterday, 4:45 PM',
    timestamp: Date.now() - 86400000,
    status: 'completed',
    statusDetail: 'Swap executed successfully',
    currency: 'ETH',
    fee: '0.003 ETH',
    feeAmount: 9.75,
    note: 'Portfolio rebalance',
    username: 'emma_paul',
    uid: 'TCX-USER-00000040001',
    userType: 'Personal',
  },
  {
    id: 'tx-005',
    type: 'withdraw',
    title: 'Fiat Withdrawal',
    description: 'To MoMo Account',
    amount: '-₦25,000',
    amountUsd: 15.48,
    amountColor: 'danger',
    date: 'Yesterday, 2:00 PM',
    timestamp: Date.now() - 100800000,
    status: 'failed',
    statusDetail: 'Bank rejected: Invalid account number',
    currency: 'NGN',
    fee: '₦100',
    feeAmount: 0.06,
    username: 'emma_paul',
    uid: 'TCX-USER-00000040001',
    userType: 'Personal',
  },
  {
    id: 'tx-006',
    type: 'receive',
    title: 'Received SOL',
    description: 'From @james_ng',
    amount: '+5.2 SOL',
    amountUsd: 780.00,
    amountColor: 'success',
    date: 'Yesterday, 10:30 AM',
    timestamp: Date.now() - 115200000,
    status: 'completed',
    statusDetail: 'Finalized on Solana',
    currency: 'SOL',
    network: 'Solana',
    txHash: 'abc123def456ghi789jkl012mno345pqr678stu901',
    walletAddress: '7Xp9...4mKz',
    senderAddress: '3kFz...9nRt',
    receiverAddress: '7Xp9...4mKz',
    fee: '0.00025 SOL',
    feeAmount: 0.04,
    note: 'Payment from James',
    confirmations: { current: 400, required: 32 },
    username: 'james_ng',
    uid: 'TCX-USER-00000039201',
    userType: 'Personal',
  },
  {
    id: 'tx-007',
    type: 'sell',
    title: 'Sold Ethereum',
    description: 'ETH Sale',
    amount: '-0.3 ETH',
    amountUsd: 975.00,
    amountColor: 'danger',
    date: 'Feb 19, 3:20 PM',
    timestamp: Date.now() - 172800000,
    status: 'completed',
    statusDetail: 'Sale completed, funds credited',
    currency: 'ETH',
    fee: '0.002 ETH',
    feeAmount: 6.50,
    username: 'emma_paul',
    uid: 'TCX-USER-00000040001',
    userType: 'Personal',
  },
  {
    id: 'tx-008',
    type: 'fiat_send',
    title: 'Sent to @alice_k',
    description: 'Fiat Transfer',
    amount: '-₦15,000',
    amountUsd: 9.29,
    amountColor: 'danger',
    date: 'Feb 19, 9:00 AM',
    timestamp: Date.now() - 201600000,
    status: 'pending',
    statusDetail: 'Awaiting recipient confirmation',
    currency: 'NGN',
    fee: '₦50',
    feeAmount: 0.03,
    note: 'Lunch money',
    username: 'emma_paul',
    uid: 'TCX-USER-00000040001',
    userType: 'Personal',
  },
  {
    id: 'tx-009',
    type: 'buy',
    title: 'Bought Solana',
    description: 'SOL Purchase',
    amount: '+10 SOL',
    amountUsd: 1500.00,
    amountColor: 'success',
    date: 'Feb 18, 5:30 PM',
    timestamp: Date.now() - 259200000,
    status: 'completed',
    statusDetail: 'Purchase confirmed',
    currency: 'SOL',
    network: 'Solana',
    fee: '0.005 SOL',
    feeAmount: 0.75,
    username: 'emma_paul',
    uid: 'TCX-USER-00000040001',
    userType: 'Personal',
  },
  {
    id: 'tx-010',
    type: 'deposit',
    title: 'Fiat Deposit',
    description: 'Via Mobile Money',
    amount: '+₦100,000',
    amountUsd: 61.92,
    amountColor: 'success',
    date: 'Feb 18, 11:00 AM',
    timestamp: Date.now() - 288000000,
    status: 'completed',
    statusDetail: 'Deposit credited to wallet',
    currency: 'NGN',
    fee: '₦200',
    feeAmount: 0.12,
    username: 'emma_paul',
    uid: 'TCX-USER-00000040001',
    userType: 'Personal',
  },
  {
    id: 'tx-011',
    type: 'convert',
    title: 'Converted BNB → USDT',
    description: 'Crypto Conversion',
    amount: '2 BNB → 1175 USDT',
    amountUsd: 1175.00,
    amountColor: 'success',
    date: 'Feb 17, 3:00 PM',
    timestamp: Date.now() - 345600000,
    status: 'suspended',
    statusDetail: 'Under review: Unusual activity flagged',
    currency: 'BNB',
    fee: '0.01 BNB',
    feeAmount: 5.88,
    geoRestricted: false,
    username: 'emma_paul',
    uid: 'TCX-USER-00000040001',
    userType: 'Personal',
  },
  {
    id: 'tx-012',
    type: 'send',
    title: 'Sent BTC',
    description: 'To @crypto_dave',
    amount: '-0.001 BTC',
    amountUsd: 98.20,
    amountColor: 'danger',
    date: 'Feb 17, 10:15 AM',
    timestamp: Date.now() - 374400000,
    status: 'processing',
    statusDetail: 'Waiting for confirmations (2/6)',
    currency: 'BTC',
    network: 'Bitcoin',
    txHash: 'def456abc789ghi012jkl345mno678pqr901stu234',
    walletAddress: 'bc1qxy2...8c9sr',
    senderAddress: 'bc1q9h5...pfgx',
    receiverAddress: 'bc1qxy2...8c9sr',
    fee: '0.00005 BTC',
    feeAmount: 4.91,
    note: 'Sent to Dave for freelance work',
    confirmations: { current: 2, required: 6 },
    username: 'emma_paul',
    uid: 'TCX-USER-00000040001',
    userType: 'Personal',
  },
  {
    id: 'tx-013',
    type: 'fee',
    title: 'Network Fee',
    description: 'BTC Transaction Fee',
    amount: '-0.00005 BTC',
    amountUsd: 4.91,
    amountColor: 'neutral',
    date: 'Feb 17, 10:15 AM',
    timestamp: Date.now() - 374400000,
    status: 'completed',
    statusDetail: 'Fee deducted',
    currency: 'BTC',
    network: 'Bitcoin',
    username: 'emma_paul',
    uid: 'TCX-USER-00000040001',
    userType: 'Personal',
  },
  {
    id: 'tx-014',
    type: 'send',
    title: 'Sent ETH',
    description: 'To 0x4c2...9b1f',
    amount: '-0.1 ETH',
    amountUsd: 325.00,
    amountColor: 'danger',
    date: 'Feb 16, 6:00 PM',
    timestamp: Date.now() - 432000000,
    status: 'completed',
    statusDetail: 'Transaction confirmed',
    currency: 'ETH',
    network: 'ERC-20',
    txHash: 'stu234vwx567yza890bcd123efg456hij789klm012',
    walletAddress: '0x4c2...9b1f',
    fee: '0.005 ETH',
    feeAmount: 16.25,
    note: 'Payment for services',
    confirmations: { current: 50, required: 12 },
    geoRestricted: true,
    restrictedRegion: 'Transaction routed through restricted jurisdiction',
    username: 'emma_paul',
    uid: 'TCX-USER-00000040001',
    userType: 'Personal',
  },
  {
    id: 'tx-015',
    type: 'deposit',
    title: 'Fiat Deposit',
    description: 'Via Virtual Account',
    amount: '+₦200,000',
    amountUsd: 123.84,
    amountColor: 'success',
    date: 'Feb 15, 2:30 PM',
    timestamp: Date.now() - 518400000,
    status: 'completed',
    statusDetail: 'Instant credit via virtual account',
    currency: 'NGN',
    fee: '₦0',
    feeAmount: 0,
    username: 'emma_paul',
    uid: 'TCX-USER-00000040001',
    userType: 'Personal',
  },
  {
    id: 'tx-016',
    type: 'fiat_send',
    title: 'Sent to @sarah_m',
    description: 'Fiat Transfer · Instant',
    amount: '-₦30,000',
    amountUsd: 18.58,
    amountColor: 'danger',
    date: 'Feb 14, 11:45 AM',
    timestamp: Date.now() - 604800000,
    status: 'completed',
    statusDetail: 'Transfer completed instantly',
    currency: 'NGN',
    fee: '₦0',
    feeAmount: 0,
    note: 'Birthday gift',
    username: 'sarah_m',
    uid: 'TCX-USER-00000038502',
    userType: 'Personal',
  },
  {
    id: 'tx-017',
    type: 'withdraw',
    title: 'Fiat Withdrawal',
    description: 'To GTBank ****4523',
    amount: '-₦150,000',
    amountUsd: 92.88,
    amountColor: 'danger',
    date: 'Feb 13, 4:20 PM',
    timestamp: Date.now() - 691200000,
    status: 'completed',
    statusDetail: 'Bank transfer completed',
    currency: 'NGN',
    fee: '₦2,250',
    feeAmount: 1.39,
    username: 'emma_paul',
    uid: 'TCX-USER-00000040001',
    userType: 'Personal',
  },
  {
    id: 'tx-018',
    type: 'fiat_request',
    title: 'Request from @david_k',
    description: 'Fiat Request · Received',
    amount: '+₦10,000',
    amountUsd: 6.19,
    amountColor: 'success',
    date: 'Feb 12, 9:00 AM',
    timestamp: Date.now() - 777600000,
    status: 'completed',
    statusDetail: 'Payment received',
    currency: 'NGN',
    fee: '₦0',
    feeAmount: 0,
    note: 'Shared bill',
    username: 'david_k',
    uid: 'TCX-USER-00000037601',
    userType: 'Personal',
  },
  {
    id: 'tx-019',
    type: 'deposit',
    title: 'Fiat Deposit',
    description: 'Via MoMo · MTN',
    amount: '+₦75,000',
    amountUsd: 46.44,
    amountColor: 'success',
    date: 'Feb 11, 1:15 PM',
    timestamp: Date.now() - 864000000,
    status: 'completed',
    statusDetail: 'Mobile money deposit confirmed',
    currency: 'NGN',
    fee: '₦375',
    feeAmount: 0.23,
    username: 'emma_paul',
    uid: 'TCX-USER-00000040001',
    userType: 'Personal',
  },
  {
    id: 'tx-020',
    type: 'withdraw',
    title: 'Fiat Withdrawal',
    description: 'To MoMo · MTN',
    amount: '-₦45,000',
    amountUsd: 27.86,
    amountColor: 'danger',
    date: 'Feb 10, 5:30 PM',
    timestamp: Date.now() - 950400000,
    status: 'processing',
    statusDetail: 'Waiting for MoMo confirmation',
    currency: 'NGN',
    fee: '₦675',
    feeAmount: 0.42,
    username: 'emma_paul',
    uid: 'TCX-USER-00000040001',
    userType: 'Personal',
  },
  {
    id: 'tx-021',
    type: 'fiat_send',
    title: 'Sent to @mike_o',
    description: 'Fiat Transfer · Instant',
    amount: '-₦5,000',
    amountUsd: 3.10,
    amountColor: 'danger',
    date: 'Feb 9, 8:00 AM',
    timestamp: Date.now() - 1036800000,
    status: 'failed',
    statusDetail: 'Recipient account not found',
    currency: 'NGN',
    fee: '₦0',
    feeAmount: 0,
    note: 'Airtime reimbursement',
    username: 'mike_o',
    uid: 'TCX-USER-00000036102',
    userType: 'Personal',
  },
];

export const FIAT_TX_TYPES: TxType[] = ['deposit', 'withdraw', 'fiat_send', 'fiat_request'];
export const CRYPTO_TX_TYPES: TxType[] = ['buy', 'sell', 'send', 'receive', 'convert', 'fee'];
export const REFERRAL_TX_TYPES: TxType[] = ['referral_reward', 'referral_pending', 'referral_withdrawal'];

export function getTxCategory(type: TxType): TxCategory {
  if (FIAT_TX_TYPES.includes(type)) return 'fiat';
  if (CRYPTO_TX_TYPES.includes(type)) return 'crypto';
  if (REFERRAL_TX_TYPES.includes(type)) return 'referral';
  return 'all';
}

export function filterByCategory(txs: Transaction[], category: TxCategory): Transaction[] {
  if (category === 'all') return txs;
  return txs.filter(tx => getTxCategory(tx.type) === category);
}

export function searchTransactions(txs: Transaction[], query: string): Transaction[] {
  if (!query.trim()) return txs;
  const q = query.toLowerCase();
  return txs.filter(tx =>
    tx.title.toLowerCase().includes(q) ||
    tx.description.toLowerCase().includes(q) ||
    tx.currency.toLowerCase().includes(q) ||
    tx.amount.toLowerCase().includes(q) ||
    (tx.username && tx.username.toLowerCase().includes(q)) ||
    (tx.note && tx.note.toLowerCase().includes(q)) ||
    (tx.network && tx.network.toLowerCase().includes(q)) ||
    getTxTypeLabel(tx.type).toLowerCase().includes(q)
  );
}

export const TX_STATUS_CONFIG: Record<TxStatus, { label: string; emoji: string; colorKey: string }> = {
  pending: { label: 'Pending', emoji: '🟡', colorKey: 'warning' },
  processing: { label: 'Processing', emoji: '🔵', colorKey: 'info' },
  completed: { label: 'Completed', emoji: '🟢', colorKey: 'success' },
  failed: { label: 'Failed', emoji: '🔴', colorKey: 'danger' },
  suspended: { label: 'Suspended', emoji: '⚫', colorKey: 'textMuted' },
};

export function getTxTypeLabel(type: TxType): string {
  switch (type) {
    case 'buy': return 'Buy';
    case 'sell': return 'Sell';
    case 'send': return 'Send Crypto';
    case 'receive': return 'Receive Crypto';
    case 'convert': return 'Convert';
    case 'deposit': return 'Fiat Deposit';
    case 'withdraw': return 'Fiat Withdrawal';
    case 'fiat_send': return 'Fiat Transfer';
    case 'fiat_request': return 'Fiat Request';
    case 'referral_reward': return 'Referral Earnings';
    case 'referral_pending': return 'Pending Rewards';
    case 'referral_withdrawal': return 'Referral Withdrawal';
    case 'fee': return 'Network Fee';
    default: return 'Transaction';
  }
}

export function getBlockExplorerUrl(network?: string, txHash?: string): string | null {
  if (!network || !txHash) return null;
  switch (network.toLowerCase()) {
    case 'bitcoin':
      return `https://blockchair.com/bitcoin/transaction/${txHash}`;
    case 'erc-20':
    case 'ethereum':
      return `https://etherscan.io/tx/0x${txHash}`;
    case 'trc-20':
    case 'tron':
      return `https://tronscan.org/#/transaction/${txHash}`;
    case 'solana':
      return `https://solscan.io/tx/${txHash}`;
    case 'bsc':
    case 'bep-20':
      return `https://bscscan.com/tx/0x${txHash}`;
    default:
      return null;
  }
}
