import type { DetailItem } from '@/components/ui/DetailRows';
import { formatFiatAmount } from '@/utils/portfolio';
import type { WithdrawDetails } from './withdrawAttempt';

/** In the withdrawal's own currency: it may be from an earlier visit, before this one's wallet has loaded. */
export const withdrawMoney = ({ currencySymbol }: WithdrawDetails, amount: string): string => formatFiatAmount(amount, currencySymbol) ?? amount;

/** "₦5,000.00 to GTBank •• 4821" */
export const withdrawLine = (details: WithdrawDetails): string => `${withdrawMoney(details, details.amount)} to ${details.accountLabel}`;

export const withdrawRows = (details: WithdrawDetails): DetailItem[] => [
  { label: 'To', value: details.accountLabel },
  { label: 'Fee', value: withdrawMoney(details, details.fee) },
  { label: 'Leaves your wallet', value: withdrawMoney(details, details.total), emphasis: true },
];
