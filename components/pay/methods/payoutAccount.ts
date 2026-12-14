/**
 * Saved payout accounts, banks and mobile money networks as the app uses them, read from untyped API answers.
 * Pure and linear in the size of the answer. Types are the only import, so
 * `node --experimental-strip-types --test components/pay/methods/payoutAccount.test.ts` runs it as is.
 */
import type { FiatCurrenciesInfo } from '@/types/general';

export type PayoutKind = 'bank' | 'mobile_money';

export interface PayoutAccount {
  id: string;
  kind: PayoutKind;
  /** The bank, or the mobile money network. */
  providerName: string;
  holderName: string;
  /** "•• 4821". The API sends the whole number; only its last four digits are kept. */
  maskedNumber: string;
  isDefault: boolean;
}

export interface Bank {
  code: string;
  name: string;
}

export interface MobileNetwork {
  /** What the server wants back as `network`. */
  network: string;
  name: string;
}

type Fields = Record<string, unknown>;

const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value);

function text(fields: Fields, name: string): string {
  const value = fields[name];
  return typeof value === 'string' ? value.trim() : '';
}

/** The rows of a `{ data: [...] }` answer. Anything else is a broken answer, never an empty list. */
function rowsOf(answer: unknown): Fields[] {
  const rows = isFields(answer) ? answer.data : undefined;
  if (!Array.isArray(rows)) throw new Error('The list could not be read. Try again.');
  return rows.filter(isFields);
}

const KINDS: Readonly<Record<string, PayoutKind | undefined>> = { BANK_TRANSFER: 'bank', MOBILE_MONEY: 'mobile_money' };

export function maskNumber(accountNumber: string): string {
  return `•• ${accountNumber.replace(/\s/g, '').slice(-4)}`;
}

/** `GET /profile/payout-accounts`. Rows of a kind the app does not know are left out: it could not pay them. */
export function parsePayoutAccounts(answer: unknown): PayoutAccount[] {
  return rowsOf(answer).flatMap((row) => {
    const id = text(row, 'id');
    const kind = KINDS[text(row, 'paymentMethod')];
    if (!id || !kind) return [];
    return [
      {
        id,
        kind,
        providerName: text(row, 'bankName'),
        holderName: text(row, 'accountName'),
        maskedNumber: maskNumber(text(row, 'accountNumber')),
        isDefault: row.isDefault === true,
      },
    ];
  });
}

/** `POST /bank/list`, in name order. */
export function parseBanks(answer: unknown): Bank[] {
  return rowsOf(answer)
    .map((row) => ({ code: text(row, 'code'), name: text(row, 'name') }))
    .filter((bank) => bank.code !== '' && bank.name !== '')
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** `POST /bank/mobile-money-networks`. */
export function parseNetworks(answer: unknown): MobileNetwork[] {
  return rowsOf(answer)
    .map((row) => ({ network: text(row, 'network'), name: text(row, 'name') || text(row, 'network') }))
    .filter((network) => network.network !== '');
}

/** The holder's name from `POST /bank/resolve`. */
export function parseResolvedName(answer: unknown): string {
  const data = isFields(answer) ? answer.data : undefined;
  const name = isFields(data) ? text(data, 'accountName') : '';
  if (!name) throw new Error("We couldn't find the name on this account. Check the bank and the number.");
  return name;
}

/** The account that is in `accounts` but was not before: the one just added. */
export function newlyAdded(before: ReadonlySet<string>, accounts: readonly PayoutAccount[]): PayoutAccount | null {
  return accounts.find(({ id }) => !before.has(id)) ?? null;
}

export interface PayoutRules {
  bank: boolean;
  mobileMoney: boolean;
  /** "+233". Null when the country has none on file. */
  phonePrefix: string | null;
  /** Whole units of the currency. */
  minWithdraw: string;
  maxWithdraw: string;
}

/**
 * The customer's country settings, the record the server checks withdrawals and new accounts against. (The platform-wide
 * `fiatWithdrawMin` and `fiatWithdrawMax` are not what the server enforces.) Null when there is no match.
 */
export function payoutRulesFor(
  configs: readonly FiatCurrenciesInfo[],
  countryCode: string | null | undefined,
  currencyCode: string | null | undefined,
): PayoutRules | null {
  const config = configs.find((item) => item.countryCode === countryCode && item.currencyCode === currencyCode);
  if (!config) return null;
  return {
    bank: config.paymentMethods.includes('bank_transfer'),
    mobileMoney: config.paymentMethods.includes('mobile_money'),
    phonePrefix: config.phonePrefix || null,
    minWithdraw: String(config.minWithdraw),
    maxWithdraw: String(config.maxWithdraw),
  };
}
