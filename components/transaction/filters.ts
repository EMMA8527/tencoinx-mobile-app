/**
 * The filters each history endpoint really supports, and how they become a request. Pure, no value imports.
 *
 * Filtering is always the server's: a changed filter is a new request, never a filter over rows already loaded (a half
 * loaded list would pretend to be complete). What each endpoint accepts, from the backend:
 * - money: type DEPOSIT | WITHDRAW | SEND | RECEIVE; status PENDING | PROCESSING | COMPLETED | FAILED | CANCELLED; period; search.
 * - crypto: type (the app offers the two a wallet writes); status pending | processing | completed | failed (cancelled and
 *   rejected are folded into failed by the server); period; search.
 * - trade: type buy | sell; status as money; period; search.
 * There is no custom date range: "date" is the server's periods (this week, this month, this year, all time).
 */
import type { TxKind } from './types';

export type Period = 'all' | 'week' | 'month' | 'year';

export interface Filters {
  /** The server's value for the type, or null for every type. */
  type: string | null;
  /** The server's value for the status, or null for every status. */
  status: string | null;
  period: Period;
  /** Typed search text, trimmed on use. */
  search: string;
}

export interface FilterOption {
  /** What is sent to the server. Null means "no filter". */
  value: string | null;
  label: string;
}

export const NO_FILTERS: Filters = { type: null, status: null, period: 'all', search: '' };

const ALL_TYPES: FilterOption = { value: null, label: 'All types' };
const ALL_STATUSES: FilterOption = { value: null, label: 'All statuses' };

const TYPE_OPTIONS: Record<TxKind, readonly FilterOption[]> = {
  money: [
    ALL_TYPES,
    { value: 'DEPOSIT', label: 'Deposits' },
    { value: 'WITHDRAW', label: 'Withdrawals' },
    { value: 'SEND', label: 'Sent' },
    { value: 'RECEIVE', label: 'Received' },
  ],
  crypto: [ALL_TYPES, { value: 'DEPOSIT', label: 'Deposits' }, { value: 'WITHDRAW', label: 'Withdrawals' }],
  trade: [ALL_TYPES, { value: 'buy', label: 'Buys' }, { value: 'sell', label: 'Sales' }],
};

const STATUS_OPTIONS: Record<TxKind, readonly FilterOption[]> = {
  money: [
    ALL_STATUSES,
    { value: 'pending', label: 'Pending' },
    { value: 'processing', label: 'Processing' },
    { value: 'completed', label: 'Completed' },
    { value: 'failed', label: 'Failed' },
    { value: 'cancelled', label: 'Cancelled' },
  ],
  crypto: [
    ALL_STATUSES,
    { value: 'pending', label: 'Pending' },
    { value: 'processing', label: 'Processing' },
    { value: 'completed', label: 'Completed' },
    { value: 'failed', label: 'Failed' },
  ],
  trade: [
    ALL_STATUSES,
    { value: 'pending', label: 'Pending' },
    { value: 'processing', label: 'Processing' },
    { value: 'completed', label: 'Completed' },
    { value: 'failed', label: 'Failed' },
    { value: 'cancelled', label: 'Cancelled' },
  ],
};

export const PERIOD_OPTIONS: readonly { value: Period; label: string }[] = [
  { value: 'all', label: 'All time' },
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
  { value: 'year', label: 'This year' },
];

export const typeOptions = (kind: TxKind): readonly FilterOption[] => TYPE_OPTIONS[kind];
export const statusOptions = (kind: TxKind): readonly FilterOption[] => STATUS_OPTIONS[kind];

const labelOf = (options: readonly FilterOption[], value: string | null): string | null =>
  options.find((option) => option.value === value)?.label ?? null;

export const periodLabel = (period: Period): string => PERIOD_OPTIONS.find((option) => option.value === period)?.label ?? 'All time';

/** The server's search is capped at 100 characters. */
export const SEARCH_MAX = 100;

export const cleanSearch = (search: string): string => search.trim().slice(0, SEARCH_MAX);

/** How many of the sheet's filters are on (search is its own control and is not counted). */
export function activeFilterCount(filters: Filters): number {
  return (filters.type !== null ? 1 : 0) + (filters.status !== null ? 1 : 0) + (filters.period !== 'all' ? 1 : 0);
}

export const hasAnyFilter = (filters: Filters): boolean => activeFilterCount(filters) > 0 || cleanSearch(filters.search).length > 0;

/** "Completed, This month": the filters in words, or null when none is on. */
export function describeFilters(kind: TxKind, filters: Filters): string | null {
  const parts: string[] = [];
  const type = labelOf(typeOptions(kind), filters.type);
  const status = labelOf(statusOptions(kind), filters.status);
  if (filters.type !== null && type) parts.push(type);
  if (filters.status !== null && status) parts.push(status);
  if (filters.period !== 'all') parts.push(periodLabel(filters.period));
  return parts.length > 0 ? parts.join(', ') : null;
}

/** The query the endpoint is given. Keys with no filter are left out. */
export interface HistoryQuery {
  page: number;
  limit: number;
  type?: string;
  status?: string;
  period?: Exclude<Period, 'all'>;
  search?: string;
}

export const PAGE_SIZE = 20;

export function buildQuery(filters: Filters, page: number): HistoryQuery {
  const search = cleanSearch(filters.search);
  return {
    page,
    limit: PAGE_SIZE,
    ...(filters.type !== null ? { type: filters.type } : {}),
    ...(filters.status !== null ? { status: filters.status } : {}),
    ...(filters.period !== 'all' ? { period: filters.period } : {}),
    ...(search.length > 0 ? { search } : {}),
  };
}

/** The tab a link asks for. Old links say `fiat`; Buy and Sell link with `trade`. Anything else opens the money tab. */
export function kindFromParam(param: string | undefined): TxKind {
  switch (param?.trim().toLowerCase()) {
    case 'crypto':
      return 'crypto';
    case 'trade':
    case 'trades':
      return 'trade';
    default:
      return 'money';
  }
}

/** A status a link asks for, kept only if this tab can filter by it. */
export function statusFromParam(kind: TxKind, param: string | undefined): string | null {
  const wanted = param?.trim().toLowerCase();
  if (!wanted) return null;
  return statusOptions(kind).some((option) => option.value === wanted) ? wanted : null;
}

/** The word for a kind's tab and heading. */
export const KIND_LABEL: Record<TxKind, string> = { money: 'Money', crypto: 'Crypto', trade: 'Trades' };
