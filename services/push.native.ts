import { Platform } from 'react-native';
import {
  ApplicationReleaseType,
  getIosApplicationReleaseTypeAsync,
  getIosPushNotificationServiceEnvironmentAsync,
} from 'expo-application';
import * as Notifications from 'expo-notifications';
import { readPush, type PushMessage } from '@/components/notifications/pushMessage';
import type { PushApi, PushPermission } from './push';
import type { DeviceToken } from './pushRegistrar';

/** The same id as `defaultChannel` in app.json: the server names no channel, so Android uses that one. */
const CHANNEL_ID = 'account-activity';

// While the app is open PushHost says it in the app's own words, so the phone stays quiet
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Android drops to its "Miscellaneous" channel when this one is missing, so it is made before a token exists. */
async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Account activity',
    description: 'Deposits, withdrawals, transfers and trades',
    importance: Notifications.AndroidImportance.HIGH,
    // Amounts stay hidden on a locked screen when the customer hides sensitive content there
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
  });
}

/** Android 13 reports "denied" before it has ever asked; `canAskAgain` is what tells the two apart. */
const toPermission = ({ granted, canAskAgain }: Notifications.NotificationPermissionsStatus): PushPermission =>
  granted ? 'on' : canAskAgain ? 'askable' : 'off';

/**
 * Whether Apple's sandbox sends to this build. Read from the profile the app was signed with (`aps-environment`), which
 * is what Apple itself goes by. Neither `__DEV__` nor the eas.json profile name says it: the "development" profile is
 * signed ad hoc, so it is on the production service, while a build run from Xcode is on the sandbox. No profile in the
 * app means the App Store or TestFlight (production), or a simulator (sandbox).
 */
async function usesApnsSandbox(): Promise<boolean> {
  const environment = await getIosPushNotificationServiceEnvironmentAsync();
  if (environment !== null) return environment === 'development';
  return (await getIosApplicationReleaseTypeAsync()) === ApplicationReleaseType.SIMULATOR;
}

async function toDeviceToken({ type, data }: Notifications.DevicePushToken): Promise<DeviceToken> {
  if (typeof data !== 'string' || data === '') throw new Error('The phone gave no push token');
  if (type === 'android') return { token: data, tokenType: 'FCM' };
  if (type === 'ios') return { token: data, tokenType: 'APNS', apnsSandbox: await usesApnsSandbox() };
  throw new Error('Push notifications are not available here');
}

/** Android puts the server's data in `content.data`; for iOS it is in the raw payload. */
function toMessage({ request: { identifier, content, trigger } }: Notifications.Notification): PushMessage {
  const payload = trigger !== null && 'payload' in trigger ? trigger.payload : undefined;
  return readPush({ id: identifier, title: content.title, body: content.body, sources: [content.data, payload] });
}

/** Taps already reported: Android repeats the one that opened the app. */
const reportedTaps = new Set<string>();

const push: PushApi = {
  readPermission: async () => toPermission(await Notifications.getPermissionsAsync()),

  askPermission: async () => {
    await ensureChannel();
    return toPermission(
      await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } }),
    );
  },

  readDeviceToken: async () => {
    await ensureChannel();
    return toDeviceToken(await Notifications.getDevicePushTokenAsync());
  },

  onDeviceToken: (listener) => {
    const subscription = Notifications.addPushTokenListener((token) => {
      // Never call getDevicePushTokenAsync in here: it fires this listener again
      toDeviceToken(token).then(listener, () => undefined);
    });
    return () => subscription.remove();
  },

  onReceived: (listener) => {
    const subscription = Notifications.addNotificationReceivedListener((notification) => listener(toMessage(notification)));
    return () => subscription.remove();
  },

  onTapped: (listener) => {
    const report = (response: Notifications.NotificationResponse | null) => {
      if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
      const message = toMessage(response.notification);
      if (reportedTaps.has(message.id)) return;
      reportedTaps.add(message.id);
      // Or the next launch would open it again
      Notifications.clearLastNotificationResponse();
      listener(message);
    };
    const subscription = Notifications.addNotificationResponseReceivedListener(report);
    report(Notifications.getLastNotificationResponse());
    return () => subscription.remove();
  },

  release: async () => {
    await Notifications.dismissAllNotificationsAsync().catch(() => undefined);
    await Notifications.unregisterForNotificationsAsync();
  },
};

export default push;
