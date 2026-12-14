/**
 * Dev-only. Plays a phone in the browser for dev/ui/scenarios/push.cjs: copy it to services/push.web.ts, take the
 * pictures, then delete the copy. The app must never ship it.
 *
 * localStorage: `dev_push` is the phone's permission, `dev_push_answer` what its own question returns, `dev_push_cold`
 * the data of the notification that opened the app. `window.devPush(title, body, data)` delivers one,
 * `window.devTap(data)` taps one.
 */
import { readPush, type PushMessage } from '@/components/notifications/pushMessage';
import type { PushApi, PushPermission } from './push';

const permission = () => (localStorage.getItem('dev_push') ?? 'unsupported') as PushPermission;
let nextId = 1;
const message = (title: string, body: string, data: unknown): PushMessage =>
  readPush({ id: `dev-${nextId++}`, title, body, sources: [data] });

const push: PushApi = {
  readPermission: async () => permission(),
  askPermission: async () => {
    localStorage.setItem('dev_push', localStorage.getItem('dev_push_answer') ?? 'on');
    return permission();
  },
  readDeviceToken: async () => ({ token: 'ab'.repeat(32), tokenType: 'APNS', apnsSandbox: true }),
  onDeviceToken: () => () => undefined,
  onReceived: (listener) => {
    Object.assign(window, { devPush: (title: string, body: string, data: unknown) => listener(message(title, body, data)) });
    return () => undefined;
  },
  onTapped: (listener) => {
    Object.assign(window, { devTap: (data: unknown) => listener(message('', '', data)) });
    const cold = sessionStorage.getItem('dev_push_opened') ? null : localStorage.getItem('dev_push_cold');
    if (cold) {
      sessionStorage.setItem('dev_push_opened', '1');
      listener(message('', '', JSON.parse(cold)));
    }
    return () => undefined;
  },
  release: async () => console.log('devPush: token ended'),
};

export default push;
