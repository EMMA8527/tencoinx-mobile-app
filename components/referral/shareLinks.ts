/**
 * What an invitation says and where each share target sends it. The message is plain and true: it names TENCOINX,
 * carries the code and the link, and promises nothing about money.
 * No imports, so `node --test components/referral/shareLinks.test.ts` runs it as is.
 */

export interface Invitation {
  readonly code: string;
  /** The full personal link from the server. */
  readonly link: string;
}

export type ShareTarget = 'whatsapp' | 'telegram' | 'sms';
export type LinkPlatform = 'ios' | 'android' | 'web';

/** The words, without the link (Telegram takes the link separately). */
export function invitationText(invitation: Invitation): string {
  return `Join me on TENCOINX. Use my referral code ${invitation.code} when you sign up.`;
}

/** The text the system share sheet and SMS carry. */
export function invitationMessage(invitation: Invitation): string {
  return `${invitationText(invitation)} ${invitation.link}`;
}

/**
 * The address that opens the target app with the message ready. App addresses on a phone (they open the app when it
 * is installed, and fail when it is not, which is the caller's cue to fall back to the share sheet); the apps' own
 * web addresses in a browser.
 */
export function targetUrl(target: ShareTarget, invitation: Invitation, platform: LinkPlatform): string {
  const message = encodeURIComponent(invitationMessage(invitation));
  switch (target) {
    case 'whatsapp':
      return platform === 'web' ? `https://wa.me/?text=${message}` : `whatsapp://send?text=${message}`;
    case 'telegram': {
      const link = encodeURIComponent(invitation.link);
      const text = encodeURIComponent(invitationText(invitation));
      return platform === 'web'
        ? `https://t.me/share/url?url=${link}&text=${text}`
        : `tg://msg_url?url=${link}&text=${text}`;
    }
    case 'sms':
      // iOS takes the body after "&", Android and browsers after "?"
      return platform === 'ios' ? `sms:&body=${message}` : `sms:?body=${message}`;
  }
}
