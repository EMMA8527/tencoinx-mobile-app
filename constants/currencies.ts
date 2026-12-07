export interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
  flag: string;
}

export interface Currency extends CurrencyInfo {
  /** Local units per 1 USD, from the backend's indexed rate (0 until it has loaded). */
  rate: number;
}

export const countryToCurrency: Record<string, string> = {
  NG: 'NGN', GH: 'GHS', KE: 'KES', ZA: 'ZAR', EG: 'EGP',
  TZ: 'TZS', UG: 'UGX', SN: 'XOF', CI: 'XOF', CM: 'XAF',
  MA: 'MAD', ET: 'ETB', RW: 'RWF', ZM: 'ZMW', BW: 'BWP',
  MW: 'MWK', AO: 'AOA', MZ: 'MZN', NA: 'NAD', SL: 'SLL',
  DZ: 'DZD', US: 'USD',
};

export function getCurrencyForCountry(countryCode: string): CurrencyInfo {
  const code = countryToCurrency[countryCode];
  if (code) {
    const found = currencies.find(c => c.code === code);
    if (found) return found;
  }
  return currencies[0];
}

export function findCurrency(code: string | null | undefined): CurrencyInfo | undefined {
  return currencies.find(c => c.code === code);
}

export const DEFAULT_CURRENCY_CODE = 'NGN';

export const currencies: CurrencyInfo[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$', flag: '🇺🇸' },
  { code: 'NGN', name: 'Nigerian Naira', symbol: '₦', flag: '🇳🇬' },
  { code: 'GHS', name: 'Ghanaian Cedi', symbol: 'GH₵', flag: '🇬🇭' },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KSh', flag: '🇰🇪' },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R', flag: '🇿🇦' },
  { code: 'EGP', name: 'Egyptian Pound', symbol: 'E£', flag: '🇪🇬' },
  { code: 'TZS', name: 'Tanzanian Shilling', symbol: 'TSh', flag: '🇹🇿' },
  { code: 'UGX', name: 'Ugandan Shilling', symbol: 'USh', flag: '🇺🇬' },
  { code: 'XOF', name: 'West African CFA', symbol: 'CFA', flag: '🇸🇳' },
  { code: 'XAF', name: 'Central African CFA', symbol: 'FCFA', flag: '🇨🇲' },
  { code: 'MAD', name: 'Moroccan Dirham', symbol: 'MAD', flag: '🇲🇦' },
  { code: 'ETB', name: 'Ethiopian Birr', symbol: 'Br', flag: '🇪🇹' },
  { code: 'RWF', name: 'Rwandan Franc', symbol: 'FRw', flag: '🇷🇼' },
  { code: 'ZMW', name: 'Zambian Kwacha', symbol: 'ZK', flag: '🇿🇲' },
  { code: 'BWP', name: 'Botswana Pula', symbol: 'P', flag: '🇧🇼' },
  { code: 'MWK', name: 'Malawian Kwacha', symbol: 'MK', flag: '🇲🇼' },
  { code: 'AOA', name: 'Angolan Kwanza', symbol: 'Kz', flag: '🇦🇴' },
  { code: 'MZN', name: 'Mozambican Metical', symbol: 'MT', flag: '🇲🇿' },
  { code: 'NAD', name: 'Namibian Dollar', symbol: 'N$', flag: '🇳🇦' },
  { code: 'SLL', name: 'Sierra Leonean Leone', symbol: 'Le', flag: '🇸🇱' },
  { code: 'DZD', name: 'Algerian Dinar', symbol: 'DA', flag: '🇩🇿' },
];
