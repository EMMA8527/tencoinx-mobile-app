import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cryptoStatusView,
  isAwaitingPayment,
  moneyStatusView,
  tradeStatusView,
  tradeSteps,
  unrecognisedStatus,
} from './status.ts';

// Run: node --import ./components/transaction/register-ts-imports.mjs --test components/transaction/*.test.ts

const MONEY_STATUSES = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED'];
const MONEY_TYPES = ['DEPOSIT', 'WITHDRAW', 'SEND', 'RECEIVE', 'SOMETHING_NEW'];
const SALE_STATES = ['SENDING', 'CRYPTO_SENT', 'QUIDAX_RECEIVED', 'NEEDS_ATTENTION', 'PAID_OUT', 'FAILED', 'REFUNDED'];

test('every money status reads for every type, with a word, a meaning and no claim it cannot back', () => {
  for (const status of MONEY_STATUSES) {
    for (const type of MONEY_TYPES) {
      const view = moneyStatusView(status, type);
      assert.equal(view.unrecognised, false, `${status}/${type}`);
      assert.ok(view.label.length > 0 && view.meaning.length > 0, `${status}/${type}`);
    }
  }
});

test('money statuses map to the right tone and finality', () => {
  assert.deepEqual(
    MONEY_STATUSES.map((status) => {
      const view = moneyStatusView(status, 'SEND');
      return [status, view.tone, view.final];
    }),
    [
      ['PENDING', 'warning', false],
      ['PROCESSING', 'warning', false],
      ['COMPLETED', 'success', true],
      ['FAILED', 'danger', true],
      ['CANCELLED', 'neutral', true],
    ],
  );
});

test('a failed withdrawal says the money came back; a failed send does not claim it', () => {
  assert.match(moneyStatusView('FAILED', 'WITHDRAW').meaning, /returned to your wallet/);
  assert.doesNotMatch(moneyStatusView('FAILED', 'SEND').meaning, /returned/);
  assert.match(moneyStatusView('FAILED', 'SEND').next ?? '', /contact support with the reference/);
});

test('an unknown money status is neutral and keeps the server word, never failed or done', () => {
  const view = moneyStatusView('ON_HOLD', 'DEPOSIT');
  assert.equal(view.unrecognised, true);
  assert.equal(view.label, 'On hold');
  assert.equal(view.tone, 'neutral');
  assert.equal(view.final, false);
  assert.match(view.next ?? '', /contact support/);
});

test('an empty or very long unknown status falls back to a plain word', () => {
  assert.equal(unrecognisedStatus('').label, 'Unknown');
  assert.equal(unrecognisedStatus('x'.repeat(40)).label, 'Unknown');
});

test('status words are read whatever their case', () => {
  assert.equal(moneyStatusView('completed', 'SEND').label, 'Completed');
  assert.equal(cryptoStatusView('COMPLETED', 'deposit').label, 'Completed');
  assert.equal(tradeStatusView({ side: 'buy', status: 'PENDING', saleState: null, cryptoCurrency: 'BTC' }).label, 'Waiting for payment');
});

test('crypto statuses read for both directions; an unknown one is safe', () => {
  for (const status of ['pending', 'processing', 'completed', 'failed']) {
    for (const type of ['deposit', 'withdraw', 'send', 'receive', 'buy_crypto', 'sell_crypto']) {
      assert.equal(cryptoStatusView(status, type).unrecognised, false, `${status}/${type}`);
    }
  }
  assert.match(cryptoStatusView('failed', 'withdraw').meaning, /back in your balance/);
  assert.doesNotMatch(cryptoStatusView('failed', 'deposit').meaning, /balance/);
  assert.equal(cryptoStatusView('reorged', 'deposit').unrecognised, true);
});

test('a buy waiting for payment is named, and is the one state with a way back to payment', () => {
  const pending = { side: 'buy' as const, status: 'pending', saleState: null, cryptoCurrency: 'USDT' };
  assert.equal(tradeStatusView(pending).label, 'Waiting for payment');
  assert.equal(isAwaitingPayment(pending), true);
  for (const status of ['processing', 'completed', 'failed', 'cancelled']) {
    assert.equal(isAwaitingPayment({ side: 'buy', status }), false, status);
  }
  assert.equal(isAwaitingPayment({ side: 'sell', status: 'pending' }), false);
});

test('a cancelled buy says no payment arrived and tells a payer what to do', () => {
  const view = tradeStatusView({ side: 'buy', status: 'cancelled', saleState: null, cryptoCurrency: 'BTC' });
  assert.equal(view.label, 'Cancelled');
  assert.match(view.next ?? '', /If you did pay/);
});

test('a sale is read by its own state, and refunded and checked are named for what they are', () => {
  const base = { side: 'sell' as const, status: 'processing', cryptoCurrency: 'BTC' };
  for (const state of SALE_STATES) {
    assert.equal(tradeStatusView({ ...base, saleState: state }).unrecognised, false, state);
  }
  assert.equal(tradeStatusView({ ...base, saleState: 'REFUNDED' }).label, 'Refunded');
  assert.equal(tradeStatusView({ ...base, saleState: 'NEEDS_ATTENTION' }).label, 'Being checked');
  assert.equal(tradeStatusView({ ...base, saleState: 'PAID_OUT' }).tone, 'success');
  assert.equal(tradeStatusView({ ...base, saleState: 'FAILED' }).tone, 'danger');
  assert.equal(tradeStatusView({ ...base, saleState: 'REFUNDED' }).final, true);
  assert.equal(tradeStatusView({ ...base, saleState: 'NEEDS_ATTENTION' }).final, false);
});

test('a sale state the app does not know falls back to its status, then to the safe answer', () => {
  const base = { side: 'sell' as const, cryptoCurrency: 'BTC' };
  assert.equal(tradeStatusView({ ...base, status: 'completed', saleState: 'SETTLED_LATER' }).label, 'Completed');
  assert.equal(tradeStatusView({ ...base, status: 'weird', saleState: 'SETTLED_LATER' }).unrecognised, true);
  // A sale with no state of its own (an older row) reads by status
  assert.equal(tradeStatusView({ ...base, status: 'pending', saleState: null }).label, 'Pending');
});

test('trade steps follow the status, and a failure stops the list at the failed step', () => {
  const buy = (status: string) => tradeSteps({ side: 'buy', status, saleState: null, cryptoCurrency: 'BTC' });
  assert.deepEqual(buy('pending').map((s) => s.state), ['done', 'current', 'waiting']);
  assert.deepEqual(buy('processing').map((s) => s.state), ['done', 'done', 'current']);
  assert.deepEqual(buy('completed').map((s) => s.state), ['done', 'done', 'done']);
  assert.deepEqual(buy('failed').map((s) => s.state), ['done', 'failed']);
  assert.deepEqual(buy('cancelled').map((s) => s.state), ['done', 'failed']);
  assert.deepEqual(buy('mystery'), []);
});

test('sale steps move forward with the state and exactly one step is current while it is open', () => {
  const sale = (saleState: string) => tradeSteps({ side: 'sell', status: 'processing', saleState, cryptoCurrency: 'BTC' });
  for (const state of ['SENDING', 'CRYPTO_SENT', 'QUIDAX_RECEIVED', 'NEEDS_ATTENTION']) {
    assert.equal(sale(state).filter((s) => s.state === 'current').length, 1, state);
  }
  assert.ok(sale('PAID_OUT').every((s) => s.state === 'done'));
  assert.equal(sale('FAILED').at(-1)?.state, 'failed');
  assert.equal(sale('REFUNDED').at(-1)?.title, 'Refunded');
});
