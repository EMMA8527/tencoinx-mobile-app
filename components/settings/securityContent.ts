/**
 * What the Security and safety screen says. Every line is either practical advice for the customer or something the app
 * and server do today, with where it is enforced:
 *  - the PIN: UserPinGuard on pay withdraw and send, and crypto buy, sell and withdraw (tencoinx-backend controllers)
 *  - the new-device hold: NewDeviceGuard and NEW_DEVICE_WITHDRAW_LOCK_HOURS (12) in pay.constants.ts
 *  - idle sessions: isSignInSessionIdle in session.util.ts
 *  - a reset revokes every session: authentication.service.ts, resetPassword
 *  - biometric sign-in: utils/biometric.ts, read by the sign-in screen and the PIN sheet
 * Nothing here may claim monitoring, storage, encryption or response times the app cannot show.
 */
import {
  Bell,
  Clock,
  Eye,
  Hourglass,
  Fingerprint,
  KeyRound,
  Lock,
  LogOut,
  MessageCircle,
  ShieldAlert,
  Smartphone,
  UserCheck,
  type LucideIcon,
} from 'lucide-react-native';
import type { SecuritySectionKey } from './securitySection';

export interface AdviceItem {
  icon: LucideIcon;
  title: string;
  body: string;
}

export interface SecuritySection {
  key: SecuritySectionKey;
  title: string;
  /** One line under the title: what kind of content this is. */
  intro: string;
  items: readonly AdviceItem[];
}

export const SECURITY_SECTIONS: readonly SecuritySection[] = [
  {
    key: 'protect',
    title: 'Protect your account',
    intro: 'Habits that matter most. They cost nothing.',
    items: [
      {
        icon: KeyRound,
        title: 'Keep your PIN and codes to yourself',
        body: 'TENCOINX will never ask for your PIN, password or a verification code. Anyone who does is a scammer.',
      },
      {
        icon: Lock,
        title: 'Use a password only you know',
        body: "Don't reuse a password from another app or website.",
      },
      {
        icon: Eye,
        title: 'Check before you confirm',
        body: 'Read the amount and the name on every send and withdrawal. Crypto sent to the wrong address or network usually cannot be recovered.',
      },
      {
        icon: ShieldAlert,
        title: 'Be wary of offers and hurry',
        body: 'Be careful with anyone who promises guaranteed returns, or who pushes you to move money quickly.',
      },
      {
        icon: Smartphone,
        title: 'Lock your phone',
        body: 'Use a screen lock, and keep the app up to date.',
      },
      {
        icon: LogOut,
        title: 'Sign out of phones you no longer use',
        body: 'Your profile lists the phones signed in to your account.',
      },
    ],
  },
  {
    key: 'app',
    title: 'What the app does for you',
    intro: 'Only what is switched on today.',
    items: [
      {
        icon: Lock,
        title: 'Your PIN approves money moves',
        body: 'Sending, withdrawing, buying and selling all ask for your 4-digit transaction PIN.',
      },
      {
        icon: Fingerprint,
        title: 'Biometric sign-in',
        body: 'On phones that support it, you can sign in with your fingerprint or face. Turn it on in Settings.',
      },
      {
        icon: Hourglass,
        title: 'A new phone waits before it moves money',
        body: "A phone you've just signed in on can't send, withdraw or sell for its first 12 hours. The first phone on an account isn't held.",
      },
      {
        icon: KeyRound,
        title: 'A reset PIN waits too',
        body: "After you reset a forgotten PIN, you can't send, withdraw or sell for 12 hours. Changing a PIN you know has no wait.",
      },
      {
        icon: Clock,
        title: 'Idle sessions end',
        body: "You're signed out after a while without using the app, so a phone left open doesn't stay signed in.",
      },
      {
        icon: UserCheck,
        title: 'A password reset signs out every phone',
        body: 'If you reset your password, all phones signed in to your account are signed out.',
      },
    ],
  },
  {
    key: 'report',
    title: 'If something looks wrong',
    intro: "Act quickly. You don't need to be sure.",
    items: [
      {
        icon: KeyRound,
        title: 'Change your password and PIN',
        body: 'If you think someone else knows them, change both in your profile.',
      },
      {
        icon: MessageCircle,
        title: 'Contact support',
        body: 'Tell us what happened. Include the transaction reference if there is one.',
      },
      {
        icon: Bell,
        title: "Don't ignore an alert you didn't expect",
        body: 'Check your notifications and your transactions for anything you did not do.',
      },
    ],
  },
];
