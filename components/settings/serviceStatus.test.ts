import assert from 'node:assert/strict';
import test from 'node:test';
import { serviceLines, summariseServices, type PlatformSwitches } from './serviceStatus.ts';

// Run: node --experimental-strip-types --test components/settings/serviceStatus.test.ts

const allOn: PlatformSwitches = {
  fiatDepositsEnabled: true,
  fiatWithdrawalsEnabled: true,
  fiatSendEnabled: true,
  cryptoDepositsEnabled: true,
  cryptoWithdrawalsEnabled: true,
  tradingEnabled: true,
  cardsEnabled: true,
  maintenanceMode: false,
  maintenanceMessage: '',
};

test('nothing paused is summarised as clear', () => {
  assert.deepEqual(summariseServices(allOn), { state: 'clear' });
  assert.equal(serviceLines(allOn).length, 7);
  assert.ok(serviceLines(allOn).every((line) => line.on));
});

test('paused features are counted and listed as off', () => {
  const settings = { ...allOn, tradingEnabled: false, cardsEnabled: false };
  assert.deepEqual(summariseServices(settings), { state: 'paused', count: 2 });
  assert.deepEqual(
    serviceLines(settings).filter((line) => !line.on).map((line) => line.key),
    ['tradingEnabled', 'cardsEnabled'],
  );
});

test('maintenance wins over paused features and carries the server message', () => {
  const settings = { ...allOn, fiatSendEnabled: false, maintenanceMode: true, maintenanceMessage: '  Back at 14:00.  ' };
  assert.deepEqual(summariseServices(settings), { state: 'maintenance', message: 'Back at 14:00.' });
});
