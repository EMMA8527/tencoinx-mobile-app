/**
 * What a status means to the customer, for each kind of history. Pure: it imports types only.
 *
 * Every status the server can return is handled by an exhaustive switch (adding one to a list below fails to compile
 * until it is written up). A status the app does not know is answered safely: the server's own word, a neutral tone and
 * a sentence that says what to do. It is never shown as failed, and never as done.
 *
 * Sources: `PayTxStatus` and `PayTxType` (pay.enums.ts), `resolveCryptoStatus` (crypto-transaction-history.util.ts), the
 * trade `TransactionStatus` and `CryptoSaleState` (schema.prisma, crypto-sale.ts).
 */
import type { StatusView, TradeStep, TradeTx } from './types';

function assertNever(value: never): never {
  throw new Error(`Unhandled value: ${String(value)}`);
}

const SUPPORT = 'contact support with the reference';

/** The safe answer for a status we do not know. The server's own word stays on the chip when it sent one. */
export function unrecognisedStatus(serverWord: string): StatusView {
  const word = serverWord.trim().replace(/_+/g, ' ');
  return {
    // The server's own word, in the app's sentence case ("REVIEWING" -> "Reviewing")
    label: word.length > 0 && word.length <= 24 ? `${word.charAt(0).toUpperCase()}${word.slice(1).toLowerCase()}` : 'Unknown',
    tone: 'neutral',
    meaning: "We can't read this status yet.",
    next: `Pull down to refresh. If it stays this way, ${SUPPORT}.`,
    final: false,
    unrecognised: true,
  };
}

// --------------------------------------------------------------------------------------------------------------------
// Money (the fiat wallet)
// --------------------------------------------------------------------------------------------------------------------

const MONEY_STATUSES = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED'] as const;
type MoneyStatus = (typeof MONEY_STATUSES)[number];

const isMoneyStatus = (value: string): value is MoneyStatus => (MONEY_STATUSES as readonly string[]).includes(value);

const MONEY_TYPES = ['DEPOSIT', 'WITHDRAW', 'SEND', 'RECEIVE'] as const;
type MoneyType = (typeof MONEY_TYPES)[number];

const isMoneyType = (value: string): value is MoneyType => (MONEY_TYPES as readonly string[]).includes(value);

/** `other`: a type the app does not know. Its sentences say "this" and make no claim about which way money moved. */
type MoneyFlow = MoneyType | 'other';

const flowOf = (type: string): MoneyFlow => (isMoneyType(type) ? type : 'other');

function view(
  label: string,
  tone: StatusView['tone'],
  meaning: string,
  next: string | null,
  final: boolean,
): StatusView {
  return { label, tone, meaning, next, final, unrecognised: false };
}

export function moneyStatusView(status: string, type: string): StatusView {
  const normalised = status.trim().toUpperCase();
  if (!isMoneyStatus(normalised)) return unrecognisedStatus(status);
  const flow = flowOf(type);

  switch (normalised) {
    case 'PENDING':
      switch (flow) {
        case 'DEPOSIT':
          return view('Pending', 'warning', 'We are waiting for your payment to arrive.', 'Your wallet is credited once the payment is confirmed.', false);
        case 'WITHDRAW':
          return view(
            'Pending',
            'warning',
            'Your withdrawal is waiting to be sent.',
            'The money is held from your wallet. This page updates when it is sent.',
            false,
          );
        case 'SEND':
        case 'RECEIVE':
        case 'other':
          return view('Pending', 'warning', 'This has not finished yet.', 'This page updates when it does.', false);
        default:
          return assertNever(flow);
      }
    case 'PROCESSING':
      switch (flow) {
        case 'WITHDRAW':
          return view(
            'Processing',
            'warning',
            'Your withdrawal is on its way to your account.',
            'It can take a few minutes. If it fails, the money returns to your wallet.',
            false,
          );
        case 'DEPOSIT':
          return view('Processing', 'warning', 'We have your payment and are crediting your wallet.', 'This page updates when the money is in.', false);
        case 'SEND':
        case 'RECEIVE':
        case 'other':
          return view('Processing', 'warning', 'This is being processed.', 'This page updates when it finishes.', false);
        default:
          return assertNever(flow);
      }
    case 'COMPLETED':
      switch (flow) {
        case 'DEPOSIT':
        case 'RECEIVE':
          return view('Completed', 'success', 'The money is in your wallet.', null, true);
        case 'WITHDRAW':
          return view('Completed', 'success', 'The money was sent to your account.', 'Your bank may take a few minutes to show it.', true);
        case 'SEND':
          return view('Completed', 'success', 'The money reached the recipient.', null, true);
        case 'other':
          return view('Completed', 'success', 'This finished successfully.', null, true);
        default:
          return assertNever(flow);
      }
    case 'FAILED':
      switch (flow) {
        case 'WITHDRAW':
          return view(
            'Failed',
            'danger',
            'The withdrawal did not go through. The money was returned to your wallet.',
            `Check the account details and try again, or ${SUPPORT}.`,
            true,
          );
        case 'DEPOSIT':
          return view('Failed', 'danger', 'The payment did not reach your wallet.', `If you were charged, ${SUPPORT}.`, true);
        case 'SEND':
        case 'RECEIVE':
        case 'other':
          return view('Failed', 'danger', 'This did not go through.', `If anything was taken from your wallet, ${SUPPORT}.`, true);
        default:
          return assertNever(flow);
      }
    case 'CANCELLED':
      return view('Cancelled', 'neutral', 'This was cancelled before it finished.', `If you were charged, ${SUPPORT}.`, true);
    default:
      return assertNever(normalised);
  }
}

// --------------------------------------------------------------------------------------------------------------------
// Crypto (coins moving on a chain)
// --------------------------------------------------------------------------------------------------------------------

/** What the server folds every provider status into (`resolveCryptoStatus`). */
const CRYPTO_STATUSES = ['pending', 'processing', 'completed', 'failed'] as const;
type CryptoStatus = (typeof CRYPTO_STATUSES)[number];

const isCryptoStatus = (value: string): value is CryptoStatus => (CRYPTO_STATUSES as readonly string[]).includes(value);

/** `in`: coins arrive (deposit, receive, buy). `out`: coins leave (withdraw, send, sell). */
export type CryptoFlow = 'in' | 'out';

const CRYPTO_TYPES_IN: readonly string[] = ['deposit', 'receive', 'buy_crypto'];

export const cryptoFlowOf = (type: string): CryptoFlow => (CRYPTO_TYPES_IN.includes(type) ? 'in' : 'out');

export function cryptoStatusView(status: string, type: string): StatusView {
  const normalised = status.trim().toLowerCase();
  if (!isCryptoStatus(normalised)) return unrecognisedStatus(status);
  const flow = cryptoFlowOf(type);

  switch (normalised) {
    case 'pending':
      return flow === 'in'
        ? view('Pending', 'warning', 'We have seen this on the network. It is not confirmed yet.', 'It is added to your balance once the network confirms it.', false)
        : view('Pending', 'warning', 'Your withdrawal is recorded and waiting to be sent.', 'The amount is held from your balance. This page updates when it is sent.', false);
    case 'processing':
      return flow === 'in'
        ? view('Processing', 'warning', 'The network is confirming this deposit.', 'It is added to your balance when it is confirmed.', false)
        : view('Processing', 'warning', 'Your withdrawal was sent and the network is confirming it.', 'This can take a few minutes, and longer when the network is busy.', false);
    case 'completed':
      return flow === 'in'
        ? view('Completed', 'success', 'The crypto is in your wallet.', null, true)
        : view('Completed', 'success', 'The crypto was sent and confirmed.', null, true);
    case 'failed':
      return flow === 'in'
        ? view('Failed', 'danger', 'This deposit did not go through.', `If you expected crypto, ${SUPPORT}.`, true)
        : view(
            'Failed',
            'danger',
            'The withdrawal did not go through. The amount is back in your balance.',
            `Check the address and network, then try again, or ${SUPPORT}.`,
            true,
          );
    default:
      return assertNever(normalised);
  }
}

// --------------------------------------------------------------------------------------------------------------------
// Trades (buys and sales)
// --------------------------------------------------------------------------------------------------------------------

const TRADE_STATUSES = ['pending', 'processing', 'completed', 'failed', 'cancelled'] as const;
type TradeStatus = (typeof TRADE_STATUSES)[number];

const isTradeStatus = (value: string): value is TradeStatus => (TRADE_STATUSES as readonly string[]).includes(value);

const SALE_STATES = ['SENDING', 'CRYPTO_SENT', 'QUIDAX_RECEIVED', 'NEEDS_ATTENTION', 'PAID_OUT', 'FAILED', 'REFUNDED'] as const;
type SaleState = (typeof SALE_STATES)[number];

const isSaleState = (value: string): value is SaleState => (SALE_STATES as readonly string[]).includes(value);

type TradeStatusInput = Pick<TradeTx, 'side' | 'status' | 'saleState' | 'cryptoCurrency'>;

function saleStateView(state: SaleState, symbol: string): StatusView {
  switch (state) {
    case 'SENDING':
      return view('Sending', 'warning', `We are sending your ${symbol} to our trading partner.`, 'This page updates when the network confirms it.', false);
    case 'CRYPTO_SENT':
      return view(
        'Crypto sent',
        'warning',
        `Your ${symbol} has left your wallet. We are waiting for our trading partner to confirm it.`,
        'This page updates when they do.',
        false,
      );
    case 'QUIDAX_RECEIVED':
      return view('Paying out', 'warning', 'Our trading partner has your crypto and is paying your bank account.', 'This page updates when the money is sent.', false);
    case 'NEEDS_ATTENTION':
      return view(
        'Being checked',
        'warning',
        'Our team is checking this sale before it can finish.',
        `This page updates when it is settled. If you need help, ${SUPPORT}.`,
        false,
      );
    case 'PAID_OUT':
      return view('Paid out', 'success', 'The money was sent to your bank account.', 'Your bank may take a few minutes to show it.', true);
    case 'FAILED':
      return view('Failed', 'danger', 'The sale did not go through.', `Check your balance, and ${SUPPORT} if anything looks wrong.`, true);
    case 'REFUNDED':
      return view('Refunded', 'neutral', `The sale did not complete and your ${symbol} was refunded.`, null, true);
    default:
      return assertNever(state);
  }
}

function buyStatusView(status: TradeStatus, symbol: string): StatusView {
  switch (status) {
    case 'pending':
      return view(
        'Waiting for payment',
        'warning',
        'We are waiting for your payment.',
        `Pay by bank transfer with the payment details for this order. Your ${symbol} arrives after we receive it.`,
        false,
      );
    case 'processing':
      return view(
        'Processing',
        'warning',
        `We are processing your order and sending your ${symbol} to your wallet.`,
        `This page updates when it is done. If it stays here for long, ${SUPPORT}.`,
        false,
      );
    case 'completed':
      return view('Completed', 'success', `Your ${symbol} was added to your wallet.`, null, true);
    case 'failed':
      return view('Failed', 'danger', 'The order did not go through.', `If you paid, ${SUPPORT} so we can check it.`, true);
    case 'cancelled':
      return view('Cancelled', 'neutral', 'The order was closed because no payment arrived.', `If you did pay, ${SUPPORT}.`, true);
    default:
      return assertNever(status);
  }
}

function sellStatusView(status: TradeStatus): StatusView {
  switch (status) {
    case 'pending':
      return view('Pending', 'warning', 'Your sale has started.', 'This page updates as it moves along.', false);
    case 'processing':
      return view('Processing', 'warning', 'Your sale is being processed.', 'This page updates when the money is sent to your bank.', false);
    case 'completed':
      return view('Completed', 'success', 'The money was sent to your bank account.', 'Your bank may take a few minutes to show it.', true);
    case 'failed':
      return view('Failed', 'danger', 'The sale did not go through.', `Check your balance, and ${SUPPORT} if anything looks wrong.`, true);
    case 'cancelled':
      return view('Cancelled', 'neutral', 'The sale was cancelled.', `If anything looks wrong, ${SUPPORT}.`, true);
    default:
      return assertNever(status);
  }
}

/** A sale is read by its own state first, which says more than the status it rolls up to. */
export function tradeStatusView(trade: TradeStatusInput): StatusView {
  const symbol = trade.cryptoCurrency || 'crypto';
  if (trade.side === 'sell' && trade.saleState !== null) {
    const state = trade.saleState.trim().toUpperCase();
    if (isSaleState(state)) return saleStateView(state, symbol);
  }
  const status = trade.status.trim().toLowerCase();
  if (!isTradeStatus(status)) return unrecognisedStatus(trade.status);
  return trade.side === 'buy' ? buyStatusView(status, symbol) : sellStatusView(status);
}

/** True for a buy that is waiting for the customer's payment: the one state with a way back to the payment details. */
export function isAwaitingPayment(trade: Pick<TradeTx, 'side' | 'status'>): boolean {
  return trade.side === 'buy' && trade.status.trim().toLowerCase() === 'pending';
}

// --------------------------------------------------------------------------------------------------------------------
// The steps of a trade
// --------------------------------------------------------------------------------------------------------------------

function step(title: string, description: string | null, state: TradeStep['state']): TradeStep {
  return { title, description, state };
}

function buySteps(status: TradeStatus, symbol: string): TradeStep[] {
  const placed = step('Order placed', null, 'done');
  switch (status) {
    case 'pending':
      return [placed, step('Payment', 'Waiting for your bank transfer.', 'current'), step(`${symbol} to your wallet`, null, 'waiting')];
    case 'processing':
      return [placed, step('Payment received', null, 'done'), step(`${symbol} to your wallet`, 'On its way.', 'current')];
    case 'completed':
      return [placed, step('Payment received', null, 'done'), step(`${symbol} to your wallet`, 'Added to your wallet.', 'done')];
    case 'failed':
      return [placed, step('Order failed', 'The order did not go through.', 'failed')];
    case 'cancelled':
      return [placed, step('Payment not received', 'The order was closed without a payment.', 'failed')];
    default:
      return assertNever(status);
  }
}

function saleSteps(state: SaleState, symbol: string): TradeStep[] {
  const placed = step('Sale placed', null, 'done');
  const sent = (s: TradeStep['state'], text: string | null): TradeStep => step(`${symbol} sent`, text, s);
  const received = (s: TradeStep['state'], text: string | null): TradeStep => step('Received by our trading partner', text, s);
  const paid = (s: TradeStep['state'], text: string | null): TradeStep => step('Paid to your bank', text, s);
  switch (state) {
    case 'SENDING':
      return [placed, sent('current', 'Sending from your wallet.'), received('waiting', null), paid('waiting', null)];
    case 'CRYPTO_SENT':
      return [placed, sent('done', null), received('current', 'Waiting for confirmation.'), paid('waiting', null)];
    case 'QUIDAX_RECEIVED':
      return [placed, sent('done', null), received('done', null), paid('current', 'Sending the money to your bank.')];
    case 'NEEDS_ATTENTION':
      return [placed, step('Being checked', 'Our team is checking this sale.', 'current'), paid('waiting', null)];
    case 'PAID_OUT':
      return [placed, sent('done', null), received('done', null), paid('done', 'Sent to your bank account.')];
    case 'FAILED':
      return [placed, step('Sale failed', 'The sale did not go through.', 'failed')];
    case 'REFUNDED':
      return [placed, step('Refunded', `Your ${symbol} was returned.`, 'done')];
    default:
      return assertNever(state);
  }
}

/** The stages of a trade and where it is. Empty for a status the app does not know: it shows no progress it cannot vouch for. */
export function tradeSteps(trade: TradeStatusInput): TradeStep[] {
  const symbol = trade.cryptoCurrency || 'Crypto';
  if (trade.side === 'sell' && trade.saleState !== null) {
    const state = trade.saleState.trim().toUpperCase();
    if (isSaleState(state)) return saleSteps(state, symbol);
  }
  const status = trade.status.trim().toLowerCase();
  if (!isTradeStatus(status)) return [];
  if (trade.side === 'buy') return buySteps(status, symbol);
  // A sale with no state of its own: its status is all we know
  const placed = step('Sale placed', null, 'done');
  switch (status) {
    case 'pending':
    case 'processing':
      return [placed, step('Paid to your bank', null, 'current')];
    case 'completed':
      return [placed, step('Paid to your bank', 'Sent to your bank account.', 'done')];
    case 'failed':
      return [placed, step('Sale failed', 'The sale did not go through.', 'failed')];
    case 'cancelled':
      return [placed, step('Sale cancelled', null, 'failed')];
    default:
      return assertNever(status);
  }
}
