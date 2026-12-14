import { useQuery } from '@tanstack/react-query';
import { useApi } from '@/contexts/ApiContext';
import { api } from '@/services/api';
import { formatFiatAmount } from '@/utils/portfolio';
import { limitsText, readTierLimits } from './serverData';

/** The server's tier rules for the customer's country, as sentences. A missing rule gives null and nothing is shown. */
export function useTierLimits(countryCode: string, currencyCode: string) {
  const { fiatCurrencies } = useApi();
  const config = fiatCurrencies.find((row) => row.countryCode === countryCode && row.currencyCode === currencyCode);
  const configId = config?.id ?? null;
  const symbol = config?.symbol || `${currencyCode} `;

  const query = useQuery({
    queryKey: ['verification', 'tier-rules', configId],
    queryFn: async () => (configId ? readTierLimits(await api.platform.getKycTierRules(configId)) : []),
    enabled: configId !== null,
    staleTime: 10 * 60 * 1000,
  });

  const textFor = (level: number) =>
    limitsText(query.data?.find((tier) => tier.level === level), (amount) => formatFiatAmount(amount, symbol));

  return { phone: textFor(1), identity: textFor(2), error: query.error };
}
