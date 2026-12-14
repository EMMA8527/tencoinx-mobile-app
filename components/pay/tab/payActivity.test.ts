import assert from 'node:assert/strict';
import test from 'node:test';
import { activityDirection, activityStatus, parsePayActivity, receiptParams } from './payActivity.ts';

const row = {
  id: 't1', type: 'DEPOSIT', reference: 'FLW-1', title: 'Deposit', sub: 'Via Bank Transfer', status: 'COMPLETED',
  statusLabel: 'Completed', amountLocal: '4950.00', totalAmount: '5000.00', fee: '50.00', formattedAmount: '+₦4,950.00',
  direction: 'credit', currency: 'NGN', symbol: '₦', date: '2026-12-13T10:00:00.000Z', time: '2 hours ago', hasReceipt: true,
};

test('reads rows with and without the envelope, and drops rows that cannot be opened', () => {
  assert.equal(parsePayActivity({ success: true, data: { items: [row, { id: 'x' }, null] } }).length, 1);
  assert.equal(parsePayActivity({ items: [row] }).length, 1);
  assert.deepEqual(parsePayActivity([]), []);
  assert.deepEqual(parsePayActivity(undefined), []);
});

test('direction and status come from the server', () => {
  assert.equal(activityDirection({ direction: 'credit' }), 'in');
  assert.equal(activityDirection({ direction: 'debit' }), 'out');
  assert.equal(activityStatus({ status: 'processing', statusLabel: 'Processing' })?.tone, 'warning');
  assert.equal(activityStatus({ status: 'CANCELLED', statusLabel: 'Cancelled' })?.tone, 'danger');
  assert.equal(activityStatus({ status: 'HELD', statusLabel: 'HELD' })?.tone, 'neutral');
});

test('the receipt gets the server strings untouched', () => {
  const [item] = parsePayActivity({ items: [row] });
  assert.ok(item);
  const params = receiptParams(item);
  assert.equal(params.txId, 'FLW-1');
  assert.equal(params.amount, '4950.00');
  assert.equal(params.fee, '50.00');
  assert.equal(params.formattedAmount, '+₦4,950.00');
  assert.equal(params.hasReceipt, 'true');
});
