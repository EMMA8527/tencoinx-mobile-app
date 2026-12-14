/**
 * What the coin screen reads from the server, as pure functions. Everything arrives as `unknown` and is checked here,
 * so a missing or odd field becomes `null` (an en dash on screen), never a made-up number.
 * No runtime imports, so `node --test` can load it as it is.
 */
import type { MarketCoin } from '@/utils/market';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const positiveOrNull = (value: unknown): number | null => {
  const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : null;
};

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value : undefined;

// ---- The coin -----------------------------------------------------------------------------------------------------

/** A market coin plus the supply figures `/market/tickers` also sends. */
export interface CoinSnapshot extends MarketCoin {
  circulatingSupply: number | null;
  maxSupply: number | null;
}

/** The supply figures of a raw ticker. 0, junk and a missing field are all "not reported". */
export function readSupply(raw: unknown): Pick<CoinSnapshot, 'circulatingSupply' | 'maxSupply'> {
  const record = isRecord(raw) ? raw : {};
  return { circulatingSupply: positiveOrNull(record.circulatingSupply), maxSupply: positiveOrNull(record.maxSupply) };
}

/** The raw ticker a link names: by symbol, or by CoinMarketCap id. First match wins. O(n). */
export function findTickerRow(rows: unknown, target: string): unknown {
  if (!Array.isArray(rows)) return null;
  const wanted = target.trim();
  const upper = wanted.toUpperCase();
  for (const row of rows as unknown[]) {
    if (!isRecord(row)) continue;
    const symbol = text(row.symbol)?.toUpperCase();
    const base = text(row.baseCoin)?.toUpperCase();
    if (symbol === upper || base === upper || (row.id !== undefined && String(row.id) === wanted)) return row;
  }
  return null;
}

// ---- Price formatting ---------------------------------------------------------------------------------------------

const group = (value: number, decimals: number): string =>
  value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

/**
 * The price at the top of the coin screen. Two decimals from $1 up; below $1 enough decimals for four significant
 * figures (at least two, at most ten), so a $0.00001234 coin is not shown as $0.00.
 */
export function formatDetailPrice(price: number): string {
  if (!Number.isFinite(price) || price <= 0) return '–';
  if (price >= 1) return `$${group(price, 2)}`;
  const leadingZeros = Math.max(0, Math.ceil(-Math.log10(price)) - 1);
  const decimals = Math.min(10, Math.max(2, leadingZeros + 4));
  return `$${price.toFixed(decimals)}`;
}

// ---- Recent transfers ---------------------------------------------------------------------------------------------

export type ActivityTone = 'success' | 'warning' | 'danger';
export type ActivityDirection = 'in' | 'out';

export interface CoinActivity {
  id: string;
  /** The server's own words: "Received BTC", "Withdrawal USDT". */
  title: string;
  /** The server's relative time: "2 hours ago". */
  time: string;
  /** The server's signed amount: "+0.5 BTC". */
  amount: string;
  direction: ActivityDirection;
  statusLabel: string;
  tone: ActivityTone;
  /** Route params for the transaction screen, which loads the rest itself. */
  params: Record<string, string>;
}

const DETAIL_KEYS = [
  'id',
  'txHash',
  'fromAddress',
  'toAddress',
  'tokenSymbol',
  'tokenName',
  'blockchain',
  'network',
  'amount',
  'fee',
  'txType',
  'status',
  'statusLabel',
  'formattedAmount',
  'createdAt',
  'note',
  'contractAddress',
  'confirmation',
] as const;

const toneFor = (status: string): ActivityTone =>
  status === 'completed' ? 'success' : status === 'failed' ? 'danger' : 'warning';

/** Keeps the rows that carry what a list row needs; the rest are dropped rather than shown half empty. O(n). */
export function readCoinActivity(raw: unknown): CoinActivity[] {
  if (!Array.isArray(raw)) return [];
  const rows: CoinActivity[] = [];
  for (const item of raw as unknown[]) {
    if (!isRecord(item)) continue;
    const id = text(item.id);
    const title = text(item.title);
    const amount = text(item.formattedAmount);
    if (!id || !title || !amount) continue;
    const status = String(item.status ?? '').toLowerCase();

    const params: Record<string, string> = {};
    for (const key of DETAIL_KEYS) {
      const value = item[key];
      if (typeof value === 'string' && value !== '') params[key] = value;
    }
    params.refId = text(item.refId) ?? text(item.reference) ?? id;
    params.txHash = text(item.txHash) ?? text(item.hash) ?? '';
    if (!params.txHash) delete params.txHash;
    params.network = text(item.network) ?? text(item.blockchain) ?? '';
    if (!params.network) delete params.network;
    params.tokenSymbol = text(item.tokenSymbol) ?? 'CRYPTO';
    params.txType = text(item.txType) ?? 'incoming';

    rows.push({
      id,
      title,
      time: text(item.time) ?? '',
      amount,
      direction: item.txType === 'outgoing' ? 'out' : 'in',
      statusLabel: text(item.statusLabel) ?? 'Pending',
      tone: toneFor(status),
      params,
    });
  }
  return rows;
}
