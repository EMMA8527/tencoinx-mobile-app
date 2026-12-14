/**
 * The deposit screen's facts and its one decision: which state to show. Pure, no imports, so
 * `node --experimental-strip-types --test components/pay/deposit/depositAccount.test.ts` runs it as is.
 */

export interface BankAccount {
  bankName: string | null;
  accountName: string | null;
  accountNumber: string;
}

export interface MobileMoneyNumber {
  network: string | null;
  /** With its country prefix when the server gives one. The customer's own number, not one of ours. */
  phone: string;
}

export interface DepositDetails {
  bank: BankAccount | null;
  mobileMoney: MobileMoneyNumber | null;
}

/** The parts of the country's configuration a deposit depends on. */
export interface DepositCountry {
  depositEnabled: boolean;
  bankTransfer: boolean;
  mobileMoney: boolean;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

function text(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

/** "+233" and "0551234567" or "233551234567" give "+233 551234567". Display only. */
function joinPhone(prefix: string | null, phone: string): string {
  const prefixDigits = (prefix ?? '').replace(/\D/g, '');
  const digits = phone.replace(/\D/g, '');
  if (prefixDigits === '') return phone;
  const local = digits.startsWith(prefixDigits) ? digits.slice(prefixDigits.length) : digits.replace(/^0/, '');
  return `+${prefixDigits} ${local}`;
}

/** Reads GET /pay/deposit, with or without its `data` envelope. Null when the answer is not a deposit answer at all. */
export function parseDepositDetails(payload: unknown): DepositDetails | null {
  const body = isRecord(payload) && isRecord(payload.data) ? payload.data : payload;
  if (!isRecord(body) || !('BANK_TRANSFER' in body || 'MOBILE_MONEY' in body)) return null;

  const { BANK_TRANSFER: bank, MOBILE_MONEY: momo } = body;
  const accountNumber = isRecord(bank) ? text(bank.accountNumber) : null;
  const phoneNumber = isRecord(momo) ? text(momo.phoneNumber) : null;
  return {
    bank:
      isRecord(bank) && accountNumber
        ? { bankName: text(bank.bankName), accountName: text(bank.accountName), accountNumber }
        : null,
    mobileMoney:
      isRecord(momo) && phoneNumber
        ? { network: text(momo.network), phone: joinPhone(text(momo.phonePrefix), phoneNumber) }
        : null,
  };
}

/** The customer's own country row: a country can have one per currency. Null when unknown, which never blocks. O(n). */
export function findDepositCountry<
  T extends { countryCode: string; currencyCode: string; depositEnabled: boolean; paymentMethods: readonly string[] },
>(configs: readonly T[], countryCode: string | undefined, currencyCode: string | undefined): (T & DepositCountry) | null {
  if (!countryCode) return null;
  const country = countryCode.trim().toUpperCase();
  const inCountry = configs.filter((config) => config.countryCode.trim().toUpperCase() === country);
  const currency = currencyCode?.trim().toUpperCase();
  const own = inCountry.find((config) => config.currencyCode.trim().toUpperCase() === currency);
  const match = own ?? (inCountry.length === 1 ? inCountry[0] : undefined);
  if (!match) return null;
  const methods = new Set((match.paymentMethods ?? []).map((method) => String(method).trim().toLowerCase()));
  return { ...match, bankTransfer: methods.has('bank_transfer'), mobileMoney: methods.has('mobile_money') };
}

/** The lower of the limits the server publishes, as a plain decimal string; null when it publishes none. */
export function largestDeposit(...limits: readonly (number | null | undefined)[]): string | null {
  const known = limits.filter((limit): limit is number => typeof limit === 'number' && Number.isFinite(limit) && limit > 0);
  return known.length === 0 ? null : String(Math.min(...known));
}

export type DepositView =
  | 'loading'
  | 'unverified'
  | 'reviewing'
  | 'paused'
  | 'unavailable'
  | 'failed'
  | 'account'
  | 'create'
  | 'mobile-only';

export interface DepositFacts {
  profileLoaded: boolean;
  profileFailed: boolean;
  verified: boolean;
  underReview: boolean;
  /** Deposits are switched off for everyone or for this account, or the app is under maintenance. */
  restricted: boolean;
  /** The country list has answered or failed; until then "create my account" might be a promise we can't keep. */
  countryLoaded: boolean;
  country: DepositCountry | null;
  details: DepositDetails | null;
  detailsFailed: boolean;
}

/** Which state the screen is in, the strongest reason first. A saved account stays on screen when a refresh fails. */
export function depositView(facts: DepositFacts): DepositView {
  if (facts.restricted) return 'paused';
  if (!facts.profileLoaded) return facts.profileFailed ? 'failed' : 'loading';
  if (!facts.verified) return facts.underReview ? 'reviewing' : 'unverified';
  const { country, details } = facts;
  if (country && (!country.depositEnabled || (!country.bankTransfer && !country.mobileMoney && !details?.bank))) {
    return 'unavailable';
  }
  if (!details) return facts.detailsFailed ? 'failed' : 'loading';
  if (details.bank) return 'account';
  if (!facts.countryLoaded) return 'loading';
  if (country && !country.bankTransfer) return 'mobile-only';
  return 'create';
}

/** "0123456789" as "012 345 6789": easier to read out and check. Other lengths group by four. Copying uses the raw number. */
export function groupAccountNumber(accountNumber: string): string {
  if (/^\d{10}$/.test(accountNumber)) {
    return `${accountNumber.slice(0, 3)} ${accountNumber.slice(3, 6)} ${accountNumber.slice(6)}`;
  }
  return /^\d+$/.test(accountNumber) ? accountNumber.replace(/(\d{4})(?=\d)/g, '$1 ') : accountNumber;
}

/** What "Share details" sends. Nothing but the three facts a bank asks for. */
export function shareAccountText(account: BankAccount): string {
  return [
    account.bankName ? `Bank: ${account.bankName}` : null,
    `Account number: ${account.accountNumber}`,
    account.accountName ? `Account name: ${account.accountName}` : null,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');
}
