/**
 * What the detail screen shows for one transaction, and what its receipt says. Pure.
 * One layout for the three kinds: a hero (what it is, the signed amount, its status), what the status means and what
 * happens next, then sections of label and value rows that differ by kind. A value the server did not send is null and
 * reads as an en dash: nothing is filled in with a guess.
 */
import {
  dateTimeWithZone,
  formatCrypto,
  formatDecimal,
  formatFiat,
  formatSignedCrypto,
  isZeroAmount,
  type TimeOptions,
} from './format';
import { explorerLink, type ExplorerLink } from './explorer';
import { cryptoStatusView, isAwaitingPayment, moneyStatusView, tradeStatusView, tradeSteps } from './status';
import type { CryptoTx, MoneyTx, StatusView, TradeStep, TradeTx, Tx } from './types';

export interface DetailRow {
  label: string;
  /** Null: the server did not send it. */
  value: string | null;
  /** Adds a copy button, named so: "Copy reference". */
  copyLabel?: string;
  /** `middle` for an identifier or address that must stay on one line. */
  overflow?: 'wrap' | 'middle';
  /** The total: the figure the rows add up to. */
  emphasis?: boolean;
}

export interface DetailSection {
  header: string | null;
  rows: DetailRow[];
}

export interface ReceiptModel {
  /** "Withdrawal receipt". */
  title: string;
  amount: string;
  /** The status word. */
  status: string;
  reference: string;
  rows: { label: string; value: string }[];
  /** A file name for the saved copy, without extension. */
  fileName: string;
}

export interface DetailModel {
  /** What this is, in a few words: "Withdrawal", "Crypto deposit", "Sale". */
  kindLabel: string;
  /** The server's title: "Sent to @emma". */
  title: string;
  /** Signed, with its currency. */
  amount: string;
  /** Which way it went, for the icon and the colour of the amount. */
  direction: 'in' | 'out' | 'exchange';
  status: StatusView;
  /** "14 Dec 2026, 2:12 PM GMT+1". */
  time: string | null;
  sections: DetailSection[];
  /** Money taken back after the transaction, and why. Not on the receipt, which is about the transaction itself. */
  takenBack: { amount: string; why: string } | null;
  steps: TradeStep[];
  reference: string;
  /** A way to the transaction on a block explorer. */
  explorer: ExplorerLink | null;
  /** True for a buy waiting for the customer's payment: the way back to its payment details. */
  awaitingPayment: boolean;
  /** Null until there is something to put on a receipt. */
  receipt: ReceiptModel | null;
}

const NONE = 'None';

const feeText = (fee: string, show: (value: string) => string): string => (isZeroAmount(fee) ? NONE : show(fee));

const referenceRow = (reference: string): DetailRow => ({
  label: 'Reference',
  value: reference,
  copyLabel: 'Copy reference',
  overflow: 'middle',
});

// --------------------------------------------------------------------------------------------------------------------
// Money
// --------------------------------------------------------------------------------------------------------------------

const MONEY_TYPE_LABEL: Record<string, string> = {
  DEPOSIT: 'Deposit',
  WITHDRAW: 'Withdrawal',
  SEND: 'Money sent',
  RECEIVE: 'Money received',
};

function moneyAmountRows(tx: MoneyTx): DetailRow[] {
  const money = (value: string): string => formatFiat(value, tx.symbol);
  switch (tx.type) {
    case 'DEPOSIT':
      return [
        { label: 'Amount charged', value: money(tx.totalAmount) },
        { label: 'Fee', value: feeText(tx.fee, money) },
        { label: 'Credited to your wallet', value: money(tx.amount), emphasis: true },
      ];
    case 'RECEIVE':
      return [{ label: 'Amount received', value: money(tx.amount), emphasis: true }];
    case 'WITHDRAW':
    case 'SEND':
    default:
      return [
        { label: 'Amount', value: money(tx.amount) },
        { label: 'Fee', value: feeText(tx.fee, money) },
        { label: 'Total from your wallet', value: money(tx.totalAmount), emphasis: true },
      ];
  }
}

function moneyDetail(tx: MoneyTx, time: TimeOptions): Omit<DetailModel, 'receipt'> {
  const said = moneyStatusView(tx.status, tx.type);
  // Taken back in part it still says "failed", but the bank did pay it: "try again" would send the money twice
  const status: StatusView =
    tx.takenBack !== null && said.tone === 'danger'
      ? { ...said, meaning: 'This withdrawal failed at first and we returned the money. The bank has paid it since.', next: "You don't need to send it again." }
      : said;
  return {
    kindLabel: MONEY_TYPE_LABEL[tx.type] ?? 'Transaction',
    title: tx.title,
    amount: tx.formattedAmount,
    direction: tx.direction === 'credit' ? 'in' : 'out',
    status,
    time: dateTimeWithZone(tx.createdAt, time),
    sections: [
      { header: null, rows: moneyAmountRows(tx) },
      {
        header: 'Details',
        rows: [
          { label: 'Type', value: MONEY_TYPE_LABEL[tx.type] ?? 'Transaction' },
          { label: 'Method', value: tx.sub.length > 0 ? tx.sub : null },
          { label: 'Date and time', value: dateTimeWithZone(tx.createdAt, time) },
          referenceRow(tx.reference),
        ],
      },
    ],
    takenBack:
      tx.takenBack === null
        ? null
        : {
            amount: formatFiat(tx.takenBack, tx.symbol),
            why: 'The bank paid this withdrawal after we had returned the money to your wallet, so we took this amount back.',
          },
    steps: [],
    reference: tx.reference,
    explorer: null,
    awaitingPayment: false,
  };
}

// --------------------------------------------------------------------------------------------------------------------
// Crypto
// --------------------------------------------------------------------------------------------------------------------

const CRYPTO_TYPE_LABEL: Record<string, string> = {
  deposit: 'Crypto deposit',
  withdraw: 'Crypto withdrawal',
  send: 'Crypto sent',
  receive: 'Crypto received',
  buy_crypto: 'Crypto purchase',
  sell_crypto: 'Crypto sale',
};

function cryptoDetail(tx: CryptoTx, time: TimeOptions): Omit<DetailModel, 'receipt'> {
  const status = cryptoStatusView(tx.status, tx.type);
  const coin = (value: string): string => formatCrypto(value, tx.tokenSymbol, { trim: false });
  const outgoing = tx.direction === 'debit';
  const explorer = explorerLink(tx);

  const amountRows: DetailRow[] = [{ label: 'Amount', value: coin(tx.amount), emphasis: !outgoing }];
  if (outgoing) amountRows.push({ label: 'Network fee', value: feeText(tx.networkFee, coin) });
  if (tx.platformFee !== null && !isZeroAmount(tx.platformFee)) {
    amountRows.push({ label: 'Service fee', value: coin(tx.platformFee) });
  }

  const networkRows: DetailRow[] = [
    { label: 'Network', value: tx.blockchainName.length > 0 ? tx.blockchainName : null },
    { label: 'Coin', value: tx.tokenName === tx.tokenSymbol ? tx.tokenSymbol : `${tx.tokenName} (${tx.tokenSymbol})` },
  ];
  if (tx.contractAddress) {
    networkRows.push({ label: 'Contract', value: tx.contractAddress, copyLabel: 'Copy contract address', overflow: 'middle' });
  }
  networkRows.push(
    { label: 'From', value: tx.fromAddress, copyLabel: tx.fromAddress ? 'Copy sender address' : undefined, overflow: 'middle' },
    { label: 'To', value: tx.toAddress, copyLabel: tx.toAddress ? 'Copy receiving address' : undefined, overflow: 'middle' },
    { label: 'Transaction hash', value: tx.txHash, copyLabel: tx.txHash ? 'Copy transaction hash' : undefined, overflow: 'middle' },
  );
  if (tx.confirmation) networkRows.push({ label: 'Confirmations', value: tx.confirmation });

  const detailRows: DetailRow[] = [{ label: 'Date and time', value: dateTimeWithZone(tx.createdAt, time) }];
  if (tx.confirmedAt) detailRows.push({ label: 'Confirmed', value: dateTimeWithZone(tx.confirmedAt, time) });
  if (tx.note) detailRows.push({ label: 'Note', value: tx.note });
  detailRows.push(referenceRow(tx.reference));

  return {
    kindLabel: CRYPTO_TYPE_LABEL[tx.type] ?? 'Crypto transaction',
    title: tx.title,
    amount: formatSignedCrypto(tx.direction, tx.amount, tx.tokenSymbol),
    direction: tx.direction === 'credit' ? 'in' : 'out',
    status,
    time: dateTimeWithZone(tx.createdAt, time),
    sections: [
      { header: null, rows: amountRows },
      { header: 'Network', rows: networkRows },
      { header: 'Details', rows: detailRows },
    ],
    takenBack: null,
    steps: [],
    reference: tx.reference,
    explorer,
    awaitingPayment: false,
  };
}

// --------------------------------------------------------------------------------------------------------------------
// Trades
// --------------------------------------------------------------------------------------------------------------------

function tradeDetail(tx: TradeTx, time: TimeOptions): Omit<DetailModel, 'receipt'> {
  const status = tradeStatusView(tx);
  const coin = formatCrypto(tx.cryptoAmount, tx.cryptoCurrency, { trim: false });
  const fiat = (value: string): string => `${tx.fiatCurrency} ${formatDecimal(value, 2)}`;
  const buy = tx.side === 'buy';

  const orderRows: DetailRow[] = buy
    ? [
        { label: 'You pay', value: fiat(tx.fiatAmount) },
        { label: 'You receive', value: coin, emphasis: true },
      ]
    : [
        { label: 'You sell', value: coin },
        { label: 'You receive', value: fiat(tx.fiatAmount), emphasis: true },
      ];
  orderRows.splice(1, 0, { label: 'Fee', value: feeText(tx.fee, fiat) });
  // The server's rate is local money per 1 USD, not per coin: it is shown as exactly that
  if (tx.rate) orderRows.push({ label: 'Exchange rate', value: `1 USD = ${tx.fiatCurrency} ${formatDecimal(tx.rate, 2)}` });
  if (tx.cryptoUsdPrice) {
    orderRows.push({ label: `${tx.cryptoCurrency} price`, value: `$${formatDecimal(tx.cryptoUsdPrice, 2)}` });
  }

  return {
    kindLabel: buy ? 'Buy order' : 'Sale',
    title: tx.title,
    amount: formatSignedCrypto(buy ? 'credit' : 'debit', tx.cryptoAmount, tx.cryptoCurrency),
    direction: 'exchange',
    status,
    time: dateTimeWithZone(tx.createdAt, time),
    sections: [
      { header: null, rows: orderRows },
      {
        header: 'Network',
        rows: [
          { label: 'Network', value: tx.network.length > 0 ? tx.network : null },
          {
            label: buy ? 'Delivered to' : 'Sent to',
            value: tx.address,
            copyLabel: tx.address ? 'Copy address' : undefined,
            overflow: 'middle',
          },
        ],
      },
      {
        header: 'Details',
        rows: [{ label: 'Date and time', value: dateTimeWithZone(tx.createdAt, time) }, referenceRow(tx.reference)],
      },
    ],
    takenBack: null,
    steps: tradeSteps(tx),
    reference: tx.reference,
    explorer: null,
    awaitingPayment: isAwaitingPayment(tx),
  };
}

// --------------------------------------------------------------------------------------------------------------------
// Receipt
// --------------------------------------------------------------------------------------------------------------------

/** A receipt exists once the transaction has succeeded: before that it would certify something that has not happened. */
function receiptFor(base: Omit<DetailModel, 'receipt'>): ReceiptModel | null {
  if (base.status.tone !== 'success') return null;
  const rows: { label: string; value: string }[] = [{ label: 'Type', value: base.kindLabel }, { label: 'Description', value: base.title }];
  for (const section of base.sections) {
    for (const row of section.rows) {
      if (row.value !== null && row.value.length > 0) rows.push({ label: row.label, value: row.value });
    }
  }
  rows.push({ label: 'Status', value: base.status.label });
  return {
    title: `${base.kindLabel} receipt`,
    amount: base.amount,
    status: base.status.label,
    reference: base.reference,
    rows,
    fileName: `tencoinx-${base.reference}`,
  };
}

export function buildDetail(tx: Tx, time: TimeOptions = {}): DetailModel {
  let base: Omit<DetailModel, 'receipt'>;
  switch (tx.kind) {
    case 'money':
      base = moneyDetail(tx, time);
      break;
    case 'crypto':
      base = cryptoDetail(tx, time);
      break;
    case 'trade':
      base = tradeDetail(tx, time);
      break;
    default: {
      const unreachable: never = tx;
      throw new Error(`Unhandled transaction ${String(unreachable)}`);
    }
  }
  return { ...base, receipt: receiptFor(base) };
}
