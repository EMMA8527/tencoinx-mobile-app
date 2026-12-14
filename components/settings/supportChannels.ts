/**
 * The ways to reach support, built from `constants/contact-info.ts`, with a transaction reference carried into the
 * message. Pure: it only builds strings and links, so it can be tested without React Native.
 */

export interface ContactInfoLike {
  email: string;
  phone: string;
  whatsapp: string;
  twitter: string;
}

export type SupportChannelKey = 'email' | 'whatsapp' | 'phone' | 'x';

export interface SupportChannel {
  key: SupportChannelKey;
  title: string;
  /** What the person will see before they tap: the address, the number or the handle. */
  detail: string;
  url: string;
}

const REFERENCE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/;
/** Shorter than any real number: a typo or a placeholder like "N/A" must not become a dial link. */
const MIN_PHONE_DIGITS = 7;

/**
 * The `txRef` route param, or `null`. The screen puts it in links and messages, so only a plain reference passes:
 * letters, digits and . _ : -, at most 64 characters. A list (a repeated param) uses its first value.
 */
export function cleanReference(param: string | readonly string[] | undefined): string | null {
  const value = (typeof param === 'string' ? param : param?.[0])?.trim();
  return value && REFERENCE.test(value) ? value : null;
}

function digitsOf(value: string): string {
  return value.replace(/\D/g, '');
}

function handleFrom(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    const name = parsed.pathname.split('/').filter(Boolean)[0];
    return name ? `@${name}` : null;
  } catch {
    return null;
  }
}

/** Blank values are left out, so removing a number from contact-info.ts removes its row. O(1). */
export function buildSupportChannels(info: ContactInfoLike, reference: string | null): SupportChannel[] {
  const channels: SupportChannel[] = [];

  const email = info.email.trim();
  if (email) {
    const subject = reference ? `Help with transaction ${reference}` : 'Help with my TENCOINX account';
    const body = reference ? `Transaction reference: ${reference}\n\n` : '';
    channels.push({
      key: 'email',
      title: 'Email',
      detail: email,
      url: `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
    });
  }

  const whatsappDigits = digitsOf(info.whatsapp);
  if (whatsappDigits.length >= MIN_PHONE_DIGITS) {
    const text = reference
      ? `Hello, I need help with transaction ${reference}.`
      : 'Hello, I need help with my TENCOINX account.';
    channels.push({
      key: 'whatsapp',
      title: 'WhatsApp',
      detail: info.whatsapp.trim(),
      url: `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(text)}`,
    });
  }

  const phoneDigits = digitsOf(info.phone);
  if (phoneDigits.length >= MIN_PHONE_DIGITS) {
    channels.push({ key: 'phone', title: 'Phone', detail: info.phone.trim(), url: `tel:+${phoneDigits}` });
  }

  const twitter = info.twitter.trim();
  const handle = handleFrom(twitter);
  if (handle) channels.push({ key: 'x', title: 'X', detail: handle, url: twitter });

  return channels;
}
