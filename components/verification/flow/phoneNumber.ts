import type { PhoneCountry } from '@/components/ui/PhoneField';
import type { FiatCurrenciesInfo } from '@/types/general';

/** Phone entry for POST /profile/phone-number/otp, which takes the full international number. Pure. */

/** For a number from a country we do not list: the customer types the country code too. The server accepts any. */
export const OTHER_COUNTRY: PhoneCountry = { code: 'OTHER', name: 'Another country', dialCode: '+', flag: '' };

export function phoneCountries(
  currencies: readonly Pick<FiatCurrenciesInfo, 'countryCode' | 'country' | 'phonePrefix' | 'flag'>[],
): PhoneCountry[] {
  const byCode = new Map<string, PhoneCountry>();
  for (const row of currencies) {
    const dial = (row.phonePrefix ?? '').replace(/\D/g, '');
    if (!dial || !row.countryCode || byCode.has(row.countryCode)) continue;
    byCode.set(row.countryCode, { code: row.countryCode, name: row.country, dialCode: `+${dial}`, flag: row.flag ?? '' });
  }
  return [...byCode.values(), OTHER_COUNTRY];
}

/** Splits a stored number into its country and the rest. The customer's own country wins when two share a dial code. */
export function splitPhone(
  digits: string | null,
  countries: readonly PhoneCountry[],
  homeCode: string,
): { country: PhoneCountry; national: string } {
  const home = countries.find((country) => country.code === homeCode);
  if (!digits) return { country: home ?? OTHER_COUNTRY, national: '' };
  const matches = countries
    .filter((country) => country !== OTHER_COUNTRY && digits.startsWith(country.dialCode.slice(1)))
    .sort((a, b) => b.dialCode.length - a.dialCode.length || Number(b === home) - Number(a === home));
  const country = matches[0] ?? OTHER_COUNTRY;
  return { country, national: digits.slice(country.dialCode.length - 1) };
}

/** The digits to send. A typed or pasted "+234 803..." is already complete; the server drops a trunk 0 where there is one. */
export function internationalDigits(country: PhoneCountry, typed: string): string {
  const digits = typed.replace(/\D/g, '');
  return typed.trim().startsWith('+') ? digits : `${country.dialCode.slice(1)}${digits}`;
}

export function phoneError(country: PhoneCountry, typed: string): string | null {
  if (!/\d/.test(typed)) return 'Enter your phone number';
  const digits = internationalDigits(country, typed);
  if (digits.startsWith('0')) return 'Start with the country code, for example 234 for Nigeria';
  return digits.length < 7 || digits.length > 15 ? 'Enter your full phone number' : null;
}

/** "+234 •••• 5678": enough to recognise it, not enough to read it over a shoulder. */
export function maskPhone(digits: string): string {
  return digits.length > 8 ? `+${digits.slice(0, 3)} •••• ${digits.slice(-4)}` : `+${digits}`;
}
