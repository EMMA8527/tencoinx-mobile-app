# Push notifications

The app registers the phone's own token with our backend (`PUT /api/profile/push-notification-token`): Google's FCM token on Android, Apple's APNs token on iPhone. The backend sends through Firebase. Expo's push service is not used.

Until the steps below are done the app works as before. Android gets no token and the backend answers 503 to an iPhone; the app keeps quiet and tries again at a later launch or return.

## What to add when the Firebase project exists

**Android**

1. In the Firebase project, add an Android app with the package name `app.com.tencoinx` and download its `google-services.json`.
2. Put the file at the root of this repo and add one line to `app.json` under `expo.android`:

   ```json
   "googleServicesFile": "./google-services.json"
   ```

   Add the line only together with the file: a build that names a missing file fails. To keep the file out of git, store it as an EAS file variable instead and set the path from that variable in an `app.config.js`.

**iPhone**

1. In the Apple Developer account, turn on **Push Notifications** for the App ID `app.com.tencoinx`.
2. Regenerate the provisioning profiles (`eas credentials`, or let `eas build` do it). A profile made before step 1 has no push entitlement.
3. Create an APNs authentication key (`.p8`), and note its Key ID and the Team ID.
4. In the Firebase project, add an iOS app with the bundle id `app.com.tencoinx`, then upload the key under Project settings, Cloud Messaging. No `GoogleService-Info.plist` is needed in this repo.

**Backend** (its own environment, never this repo): `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` from a service account, and `FIREBASE_IOS_BUNDLE_ID=app.com.tencoinx`.

**Then** make new builds for both platforms. `expo-notifications` is native code: an over-the-air update cannot add it, and Expo Go cannot receive remote pushes on Android.

The `google-services.json` and `.p8` files come from the consoles above. The `.p8` key and the service account are secrets: never commit them.

## Before 29 September 2027

The backend turns an iPhone's APNs token into an FCM one with a Google API that closes on that date (`apns-token.service.ts` in the backend). Before then the iPhone app has to register with the Firebase iOS SDK and send its token as `tokenType: "FCM"`.

## How it works here

| File | Job |
| --- | --- |
| `services/push.native.ts`, `services/push.ts` | The phone's side; on the web everything is a no-op |
| `services/pushRegistrar.ts`, `services/pushDevice.ts` | When the token is sent, and ending it at log out |
| `components/notifications/pushMessage.ts` | Which notifications open a screen. A new server event must be added here |
| `components/notifications/PushHost.tsx` | Taps, notifications while the app is open, the one-time question |

- **Sandbox or production (iPhone).** `apnsSandbox` is read from the provisioning profile the app was signed with. The `development`, `preview` and `production` profiles in `eas.json` all sign for Apple's production service; a build run from Xcode (`expo run:ios`) uses the sandbox.
- **Android channel.** "Account activity" (`account-activity`). The id is in both `app.json` and `push.native.ts`; keep them equal. Android does not let an app change a channel's importance once it exists.
- **Tokens are never logged.**

## Checking it on real phones

1. Sign in, withdraw or send, return to a tab, accept the question. The session's device row in the backend now has a token.
2. With the app closed, then in the background, then open: receive a deposit and tap the notification. It opens Transactions.
3. Tap one while logged out: log in, then Transactions opens.
4. Log out, then cause a notification: nothing arrives. Repeat with the phone offline while logging out, then go online and open the app once.
