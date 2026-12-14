/**
 * The three kinds of history the backend keeps, as the app reads them. Types only: nothing here runs.
 * Shapes follow the history items in tencoinx-backend (`transaction-history.util.ts`,
 * `crypto-transaction-history.util.ts` and `CryptoService.getTradeTransactions`). Money and quantities stay decimal
 * strings exactly as the server sent them; they are never turned into numbers here.
 *
 * Status and type words arrive as plain strings. `status.ts` is the one place that decides what each means, with a
 * safe answer for a word it does not know.
 */

/** `money`: the fiat wallet (/pay). `crypto`: coins moving on a chain (/crypto/transactions). `trade`: buys and sells (/crypto/trade-transactions). */
export type TxKind = 'money' | 'crypto' | 'trade';

/** Which way the wallet moved, from the customer's side. */
export type Direction = 'credit' | 'debit';

export interface MoneyTx {
  kind: 'money';
  /** Unique, never shown. */
  id: string;
  reference: string;
  /** DEPOSIT, WITHDRAW, SEND or RECEIVE. Kept as sent: `status.ts` and `detail.ts` decide what they mean. */
  type: string;
  /** "Sent to @emma", "Deposit". Written by the server. */
  title: string;
  /** "Via Bank Transfer". Written by the server. */
  sub: string;
  /** PENDING, PROCESSING, COMPLETED, FAILED or CANCELLED. */
  status: string;
  statusLabel: string;
  /** What leaves or arrives, 2 decimals. */
  amount: string;
  /** What the payer was charged or the wallet was debited, 2 decimals. */
  totalAmount: string;
  fee: string;
  /** The wallet's own movement with sign and symbol ("+₦5,000.00"), the server's figure. */
  formattedAmount: string;
  direction: Direction;
  currency: string;
  symbol: string;
  /** ISO 8601, UTC. */
  createdAt: string;
  hasReceipt: boolean;
  /**
   * Of a withdrawal we had returned and the bank then paid: what was taken back from the wallet, 2 decimals (B318). Null
   * on every other row, and from a server that does not send it.
   */
  takenBack: string | null;
}

export interface CryptoTx {
  kind: 'crypto';
  id: string;
  reference: string;
  /** deposit, withdraw, send, receive, buy_crypto or sell_crypto, lower case. */
  type: string;
  title: string;
  sub: string;
  /** Already folded by the server to completed, processing, failed or pending. */
  status: string;
  statusLabel: string;
  /** Decimal string, can be signed. */
  amount: string;
  /** The network fee, or the total fee when only that is known. */
  networkFee: string;
  platformFee: string | null;
  direction: Direction;
  tokenSymbol: string;
  tokenName: string;
  /** The chain's slug, lower case ("bsc"): what an explorer link needs. */
  blockchain: string;
  /** The chain's display name ("BNB Smart Chain") (B96). */
  blockchainName: string;
  contractAddress: string | null;
  fromAddress: string | null;
  toAddress: string | null;
  txHash: string | null;
  explorerUrl: string | null;
  confirmation: string | null;
  confirmed: boolean | null;
  confirmedAt: string | null;
  note: string | null;
  createdAt: string;
  hasReceipt: boolean;
}

export type TradeSide = 'buy' | 'sell';

export interface TradeTx {
  kind: 'trade';
  id: string;
  reference: string;
  side: TradeSide;
  /** pending, processing, completed, failed or cancelled, lower case. */
  status: string;
  /** A sale's own state: SENDING, CRYPTO_SENT, QUIDAX_RECEIVED, NEEDS_ATTENTION, PAID_OUT, FAILED or REFUNDED. Null for buys. */
  saleState: string | null;
  title: string;
  cryptoAmount: string;
  cryptoCurrency: string;
  fiatAmount: string;
  fiatCurrency: string;
  /** In the fiat currency. */
  fee: string;
  /** Local currency units per 1 USD, not per coin. */
  rate: string | null;
  /** USD price of one coin. */
  cryptoUsdPrice: string | null;
  network: string;
  /** A buy: the wallet it is delivered to. A sale: the address the crypto is sent to. */
  address: string | null;
  createdAt: string;
}

export type Tx = MoneyTx | CryptoTx | TradeTx;

/** One page of history. `page` and `totalPages` are the server's: paging is by page number, newest first. */
export interface TxPage<T extends Tx> {
  items: readonly T[];
  page: number;
  totalPages: number;
  total: number;
  /** Rows the server sent without an id, reference, status or amount. They cannot be shown honestly, so the screen says how many. */
  dropped: number;
}

/** The numbers the server adds up for the whole period, whatever filters are on. Only the fiat wallet's are exact and complete. */
export interface MoneySummary {
  symbol: string;
  currency: string;
  /** Plain numbers from the server, summed there as decimals. */
  totalSent: number;
  totalReceived: number;
  netFlow: number;
  /** Counts every status, failed and cancelled included. */
  txCount: number;
}

/** What a sale or buy sums to in one currency, as exact strings (`byCurrency` in the trade answer). */
export interface TradeSummary {
  currency: string;
  /** Fiat spent on buys. */
  spent: string;
  /** Fiat received for sales. */
  received: string;
  count: number;
}

export type PageOf<K extends TxKind> = K extends 'money'
  ? TxPage<MoneyTx> & { summary: MoneySummary | null }
  : K extends 'crypto'
    ? TxPage<CryptoTx>
    : TxPage<TradeTx> & { summary: TradeSummary | null };

export type TxOf<K extends TxKind> = K extends 'money' ? MoneyTx : K extends 'crypto' ? CryptoTx : TradeTx;

/** A word and a tone for a status chip. */
export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral';

/** What a status says to the customer. */
export interface StatusView {
  /** The word on the chip. */
  label: string;
  tone: StatusTone;
  /** One sentence on what this status means. */
  meaning: string;
  /** What happens next and what to do, or null when nothing more will happen. */
  next: string | null;
  /** True when no further change is expected: the receipt and the report action look at this. */
  final: boolean;
  /** True for a status the app does not know: shown with the server's own word and a safe sentence. */
  unrecognised: boolean;
}

export type StepState = 'done' | 'current' | 'waiting' | 'failed';

/** One stage of a trade, in the shape the StepFlow shows. */
export interface TradeStep {
  title: string;
  description: string | null;
  state: StepState;
}
