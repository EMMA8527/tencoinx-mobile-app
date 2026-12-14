/**
 * What Service status can honestly say. The app has no health check of any provider: all it knows is which features
 * TENCOINX has switched on or off in the platform settings (GET /api/platform/settings), and whether maintenance mode
 * is on. So the screen lists those switches and nothing else.
 */
export interface PlatformSwitches {
  fiatDepositsEnabled: boolean;
  fiatWithdrawalsEnabled: boolean;
  fiatSendEnabled: boolean;
  cryptoDepositsEnabled: boolean;
  cryptoWithdrawalsEnabled: boolean;
  tradingEnabled: boolean;
  cardsEnabled: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
}

export interface ServiceLine {
  key: keyof Omit<PlatformSwitches, 'maintenanceMode' | 'maintenanceMessage'>;
  title: string;
  /** `false` when TENCOINX has paused it. */
  on: boolean;
}

export type ServiceSummary =
  | { state: 'maintenance'; message: string }
  | { state: 'paused'; count: number }
  | { state: 'clear' };

const LINES: readonly { key: ServiceLine['key']; title: string }[] = [
  { key: 'fiatDepositsEnabled', title: 'Bank deposits' },
  { key: 'fiatWithdrawalsEnabled', title: 'Bank withdrawals' },
  { key: 'fiatSendEnabled', title: 'Sending to TENCOINX members' },
  { key: 'cryptoDepositsEnabled', title: 'Crypto deposits' },
  { key: 'cryptoWithdrawalsEnabled', title: 'Crypto withdrawals' },
  { key: 'tradingEnabled', title: 'Buying and selling crypto' },
  { key: 'cardsEnabled', title: 'Cards' },
];

/** One row per switch, in a fixed order. O(1): the list is a constant seven. */
export function serviceLines(settings: PlatformSwitches): ServiceLine[] {
  return LINES.map(({ key, title }) => ({ key, title, on: settings[key] }));
}

/** Maintenance wins over everything: while it is on, the server may refuse any request. */
export function summariseServices(settings: PlatformSwitches): ServiceSummary {
  if (settings.maintenanceMode) {
    return { state: 'maintenance', message: settings.maintenanceMessage.trim() };
  }
  const paused = serviceLines(settings).filter((line) => !line.on).length;
  return paused > 0 ? { state: 'paused', count: paused } : { state: 'clear' };
}
