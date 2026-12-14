import { useCallback } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { formatFiatAmount } from '@/utils/portfolio';

/** The server's figure with its own currency: "₦15,947.94", or "GHS 120.00" when that is not the wallet's currency. */
export function useFiatText(): (amount: string | null, currencyCode: string | null) => string | null {
  const { currency } = useTheme();
  return useCallback(
    (amount, currencyCode) => {
      if (amount === null || currencyCode === null) return null;
      const symbol = currencyCode.toUpperCase() === currency.code ? currency.symbol : `${currencyCode.toUpperCase()} `;
      return formatFiatAmount(amount, symbol);
    },
    [currency.code, currency.symbol],
  );
}
