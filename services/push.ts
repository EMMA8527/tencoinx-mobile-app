import type { PushMessage } from '@/components/notifications/pushMessage';
import type { DeviceToken } from './pushRegistrar';

/**
 * Push notifications on this device. Metro picks the file: `push.native.ts` on iOS and Android, this one on the web,
 * where there is nothing to ask for and nothing arrives. `expo-notifications` is imported by the native file only.
 */

/** `askable`: the phone would show its own question. `off`: only the phone's settings can turn it on. */
export type PushPermission = 'on' | 'off' | 'askable' | 'unsupported';

export interface PushApi {
  readPermission: () => Promise<PushPermission>;
  /** Shows the phone's own question. */
  askPermission: () => Promise<PushPermission>;
  /** Needs the permission. Rejects when Apple or Google gives no token. */
  readDeviceToken: () => Promise<DeviceToken>;
  onDeviceToken: (listener: (device: DeviceToken) => void) => () => void;
  /** A notification arrived while the app is open. The phone itself shows nothing then. */
  onReceived: (listener: (message: PushMessage) => void) => () => void;
  /** A notification was tapped, the tap that opened the app included. Each tap is reported once. */
  onTapped: (listener: (message: PushMessage) => void) => () => void;
  /** Ends this phone's token and clears the notifications on screen. Android needs a connection. */
  release: () => Promise<void>;
}

const ignore = () => () => undefined;

const push: PushApi = {
  readPermission: async () => 'unsupported',
  askPermission: async () => 'unsupported',
  readDeviceToken: () => Promise.reject(new Error('Push notifications are not available here')),
  onDeviceToken: ignore,
  onReceived: ignore,
  onTapped: ignore,
  release: async () => undefined,
};

export default push;
