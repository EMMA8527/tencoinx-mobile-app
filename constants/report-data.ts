export interface ReportTransaction {
  date: string;
  type: 'Deposit' | 'Withdrawal' | 'Conversion' | 'Send' | 'Receive' | 'Buy' | 'Sell';
  asset: string;
  amount: string;
  amountUsd: number;
  status: 'Completed' | 'Pending' | 'Failed';
  refId: string;
  isInflow: boolean;
}

export interface ReportWeek {
  label: string;
  dateRange: string;
  transactions: ReportTransaction[];
  depositsUsd: number;
  withdrawalsUsd: number;
}

export interface ReportSummary {
  totalDepositsUsd: number;
  totalWithdrawalsUsd: number;
  netMovementUsd: number;
  cryptoDepositsUsd: number;
  cryptoWithdrawalsUsd: number;
  fiatDepositsLocal: string;
  fiatWithdrawalsLocal: string;
  totalGains: number;
  totalLosses: number;
  netProfit: number;
}

export interface ReportCustomer {
  firstName: string;
  lastName: string;
  otherName?: string | null;
  address: string;
  username: string;
  uid: string;
  accountType: string;
}

export interface ReportMeta {
  reportType: string;
  reportingPeriod: string;
  dateGenerated: string;
  reportId: string;
  verificationHash: string;
}

export interface TransactionReport {
  customer: ReportCustomer;
  meta: ReportMeta;
  summary: ReportSummary;
  weeks: ReportWeek[];
  assetDistribution: { asset: string; percent: number; color: string }[];
}

export const STAMP_URL = 'https://pub-e001eb4506b145aa938b5d3badbff6a5.r2.dev/attachments/chy0s4ci18n6d1p726py2.png';

export const LOGO_URL = 'https://pub-e001eb4506b145aa938b5d3badbff6a5.r2.dev/attachments/yw4bc80vepbi882n8p0ms.png';

export const MOCK_REPORT: TransactionReport = {
  customer: {
    firstName: 'Emma',
    lastName: 'Paul',
    address: '12 Rivonia Road, Sandton, Johannesburg, South Africa',
    username: 'emmapaul',
    uid: 'TCX-84739201',
    accountType: 'Personal',
  },
  meta: {
    reportType: 'Monthly Statement',
    reportingPeriod: '01 March 2026 – 31 March 2026',
    dateGenerated: '08 April 2026',
    reportId: 'TXR-93A8-PLX2-7741',
    verificationHash: '9F3A-88C1-7D91-ACX',
  },
  summary: {
    totalDepositsUsd: 12450,
    totalWithdrawalsUsd: 8200,
    netMovementUsd: 4250,
    cryptoDepositsUsd: 12450,
    cryptoWithdrawalsUsd: 2300,
    fiatDepositsLocal: 'R0',
    fiatWithdrawalsLocal: 'R14,200',
    totalGains: 2300,
    totalLosses: 1150,
    netProfit: 1150,
  },
  weeks: [
    {
      label: 'WEEK 1',
      dateRange: '01 Mar – 07 Mar 2026',
      transactions: [
        { date: '01 Mar', type: 'Deposit', asset: 'BTC', amount: '$1,200', amountUsd: 1200, status: 'Completed', refId: 'TXN-100234', isInflow: true },
        { date: '02 Mar', type: 'Withdrawal', asset: 'ZAR', amount: 'R5,000', amountUsd: 300, status: 'Completed', refId: 'TXN-100241', isInflow: false },
        { date: '04 Mar', type: 'Conversion', asset: 'ETH', amount: '$450', amountUsd: 450, status: 'Completed', refId: 'TXN-100289', isInflow: true },
      ],
      depositsUsd: 1650,
      withdrawalsUsd: 300,
    },
    {
      label: 'WEEK 2',
      dateRange: '08 Mar – 14 Mar 2026',
      transactions: [
        { date: '08 Mar', type: 'Deposit', asset: 'USDT', amount: '$2,000', amountUsd: 2000, status: 'Completed', refId: 'TXN-100310', isInflow: true },
        { date: '10 Mar', type: 'Withdrawal', asset: 'ZAR', amount: 'R3,200', amountUsd: 180, status: 'Completed', refId: 'TXN-100344', isInflow: false },
      ],
      depositsUsd: 2000,
      withdrawalsUsd: 180,
    },
    {
      label: 'WEEK 3',
      dateRange: '15 Mar – 21 Mar 2026',
      transactions: [
        { date: '16 Mar', type: 'Deposit', asset: 'BTC', amount: '$3,500', amountUsd: 3500, status: 'Completed', refId: 'TXN-100401', isInflow: true },
        { date: '18 Mar', type: 'Conversion', asset: 'ETH', amount: '$700', amountUsd: 700, status: 'Completed', refId: 'TXN-100422', isInflow: true },
      ],
      depositsUsd: 4200,
      withdrawalsUsd: 0,
    },
    {
      label: 'WEEK 4',
      dateRange: '22 Mar – 31 Mar 2026',
      transactions: [
        { date: '23 Mar', type: 'Withdrawal', asset: 'ZAR', amount: 'R6,000', amountUsd: 350, status: 'Completed', refId: 'TXN-100500', isInflow: false },
        { date: '27 Mar', type: 'Deposit', asset: 'BTC', amount: '$4,600', amountUsd: 4600, status: 'Completed', refId: 'TXN-100544', isInflow: true },
      ],
      depositsUsd: 4600,
      withdrawalsUsd: 350,
    },
  ],
  assetDistribution: [
    { asset: 'BTC', percent: 45, color: '#F7931A' },
    { asset: 'ETH', percent: 22, color: '#627EEA' },
    { asset: 'USDT', percent: 18, color: '#26A17B' },
    { asset: 'ZAR (Fiat)', percent: 15, color: '#8B929A' },
  ],
};

export function generateReportText(report: TransactionReport): string {
  const lines: string[] = [];
  lines.push('═══════════════════════════════════════');
  lines.push('          TENCOINX');
  lines.push('   Secure • Transparent • Global');
  lines.push('');
  lines.push('       TRANSACTION STATEMENT');
  lines.push('       Official Financial Report');
  lines.push('═══════════════════════════════════════');
  lines.push('');
  lines.push('CUSTOMER INFORMATION');
  lines.push(`Full Name: ${[report.customer.firstName, report.customer.otherName, report.customer.lastName].filter(Boolean).join(' ')}`);
  lines.push(`Address: ${report.customer.address}`);
  lines.push(`Username: ${report.customer.username}`);
  lines.push(`UID: ${report.customer.uid}`);
  lines.push(`Account Type: ${report.customer.accountType}`);
  lines.push('');
  lines.push('REPORT DETAILS');
  lines.push(`Report Type: ${report.meta.reportType}`);
  lines.push(`Period: ${report.meta.reportingPeriod}`);
  lines.push(`Generated: ${report.meta.dateGenerated}`);
  lines.push(`Report ID: ${report.meta.reportId}`);
  lines.push('');
  lines.push('PORTFOLIO SUMMARY (USD)');
  lines.push(`Total Deposits: +$${report.summary.totalDepositsUsd.toLocaleString()}`);
  lines.push(`Total Withdrawals: -$${report.summary.totalWithdrawalsUsd.toLocaleString()}`);
  lines.push(`Net Movement: +$${report.summary.netMovementUsd.toLocaleString()}`);
  lines.push('');

  report.weeks.forEach(week => {
    lines.push(`───────────────────────────────────`);
    lines.push(`${week.label} (${week.dateRange})`);
    lines.push(`───────────────────────────────────`);
    lines.push('Date | Type | Asset | Amount | Status | Ref ID');
    week.transactions.forEach(tx => {
      lines.push(`${tx.date} | ${tx.type} | ${tx.asset} | ${tx.amount} | ${tx.status} | ${tx.refId}`);
    });
    lines.push('');
    lines.push(`Subtotal: Deposits $${week.depositsUsd.toLocaleString()} | Withdrawals $${week.withdrawalsUsd.toLocaleString()}`);
    lines.push('[TENCOINX STAMP]');
    lines.push('');
  });

  lines.push('TOTAL SUMMARY');
  lines.push(`Crypto Deposits (USD): $${report.summary.cryptoDepositsUsd.toLocaleString()}`);
  lines.push(`Crypto Withdrawals (USD): $${report.summary.cryptoWithdrawalsUsd.toLocaleString()}`);
  lines.push(`Fiat Withdrawals (ZAR): ${report.summary.fiatWithdrawalsLocal}`);
  lines.push(`Net Movement: +$${report.summary.netMovementUsd.toLocaleString()}`);
  lines.push('');
  lines.push('PROFIT & LOSS SUMMARY');
  lines.push(`Total Gains: +$${report.summary.totalGains.toLocaleString()}`);
  lines.push(`Total Losses: -$${report.summary.totalLosses.toLocaleString()}`);
  lines.push(`Net Profit: +$${report.summary.netProfit.toLocaleString()}`);
  lines.push('');
  lines.push('TAX & COMPLIANCE SUMMARY');
  lines.push(`Total Inflow (USD): $${report.summary.totalDepositsUsd.toLocaleString()}`);
  lines.push(`Total Outflow (USD): $${report.summary.totalWithdrawalsUsd.toLocaleString()}`);
  lines.push(`Net Position: +$${report.summary.netMovementUsd.toLocaleString()}`);
  lines.push('');
  lines.push('SECURITY VERIFICATION');
  lines.push(`Report ID: ${report.meta.reportId}`);
  lines.push(`Verification Hash: ${report.meta.verificationHash}`);
  lines.push('');
  lines.push('This document is officially generated by TENCOINX.');
  lines.push('Any alteration will invalidate this report.');
  lines.push('');
  lines.push('═══════════════════════════════════════');
  lines.push('TENCOINX © 2026 · All rights reserved');
  lines.push('Secure • Transparent • Global');
  lines.push('═══════════════════════════════════════');

  return lines.join('\n');
}
