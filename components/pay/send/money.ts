import { formatAmountDisplay } from '@/components/ui/amountText';
import { withTwoDecimals } from './sendAmount';

/** "5000.5" in "₦" is "₦5,000.50". String work only. */
export function formatMoney(amount: string, symbol: string): string {
  return `${symbol}${formatAmountDisplay(withTwoDecimals(amount))}`;
}
