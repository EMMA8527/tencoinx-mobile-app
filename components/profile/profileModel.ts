/**
 * What the Profile screen reads out of GET /user/me and the overview. Pure: no React, no network.
 * Run the tests: node --experimental-strip-types --test components/profile/profileModel.test.ts
 */

/** Where identity verification stands. `identityVerified` alone decides "verified": KYC status can say so for a phone. */
export type IdentityState = 'verified' | 'review' | 'failed' | 'none';

export interface IdentityFields {
  identityVerified?: boolean;
  idVerificationIsProcessing?: boolean;
  kycStatus?: string | null;
}

export function identityState(profile: IdentityFields | null | undefined): IdentityState {
  if (profile?.identityVerified === true) return 'verified';
  if (profile?.idVerificationIsProcessing === true) return 'review';
  return profile?.kycStatus?.toLowerCase() === 'failed' ? 'failed' : 'none';
}

/** The fields GET /user/me sends that `MeResponse` does not declare yet. */
export interface AccountExtras {
  fullName: string | null;
  verifiedName: string | null;
  /** Only an explicit `true` from the server opens an edit. */
  nameEditable: boolean;
  usernameChangeAvailable: boolean;
  address: SavedAddress | null;
}

export interface SavedAddress {
  address: string;
  city: string;
  state: string;
}

function read(source: unknown, key: string): unknown {
  return typeof source === 'object' && source !== null ? Reflect.get(source, key) : undefined;
}

function readText(source: unknown, key: string): string | null {
  const value = read(source, key);
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

export function readAccountExtras(me: unknown): AccountExtras {
  const profile = read(me, 'profile');
  const address = readText(profile, 'address');
  // Sign-up fills city and state with placeholders; only a saved address makes them the customer's own words
  const declared = readText(profile, 'addressDeclaredAt') !== null && address !== null;
  return {
    fullName: readText(me, 'fullName'),
    verifiedName: readText(me, 'verifiedName'),
    nameEditable: read(me, 'nameEditable') === true,
    usernameChangeAvailable: read(me, 'usernameChangeAvailable') === true,
    address: declared
      ? { address, city: readText(profile, 'city') ?? '', state: readText(profile, 'state') ?? '' }
      : null,
  };
}

/** The server stores E.164 digits without the "+". */
export function displayPhone(phone: string | null | undefined): string | null {
  const digits = phone?.replace(/\D/g, '') ?? '';
  return digits === '' ? null : `+${digits}`;
}

export interface SignedInDevice {
  id: string;
  deviceId: string;
  deviceName?: string | null;
  platform?: string | null;
  lastSeenAt?: string | null;
  isCurrent: boolean;
}

/**
 * The server's `isCurrent` marks the device of the LATEST sign-in, which is another phone if someone signed in after
 * you. So "this device" is only said when the account has a single device.
 */
export type DeviceMark = 'this' | 'latest' | null;

export interface DeviceView {
  id: string;
  deviceId: string;
  name: string;
  platform: string | null;
  lastSignIn: Date | null;
  mark: DeviceMark;
}

/** Latest sign-in first. O(n log n). */
export function deviceViews(devices: readonly SignedInDevice[]): DeviceView[] {
  return devices
    .map((device): DeviceView => {
      const platform = device.platform?.trim() || null;
      const seen = device.lastSeenAt ? new Date(device.lastSeenAt) : null;
      return {
        id: device.id,
        deviceId: device.deviceId,
        name: device.deviceName?.trim() || platform || 'Unknown device',
        platform,
        lastSignIn: seen && !Number.isNaN(seen.getTime()) ? seen : null,
        mark: devices.length === 1 ? 'this' : device.isCurrent ? 'latest' : null,
      };
    })
    .sort((a, b) => (b.lastSignIn?.getTime() ?? 0) - (a.lastSignIn?.getTime() ?? 0));
}

export interface HeldBalance {
  kind: 'fiat' | 'crypto';
  name: string;
  /** The server's decimal string, untouched. */
  amount: string;
  code: string;
  /** "₦" for fiat; coins go by their code. */
  symbol: string | null;
}

export interface HeldBalanceSource {
  wallet?: { currency: string; symbol: string; balance: string } | null;
  crypto?: { assets?: readonly { tokenName: string; tokenSymbol: string; balance: string }[] } | null;
}

/** "0", "0.00" and "0.00000000" are empty; the string is never turned into a float. */
const holdsMoney = (amount: string) => /[1-9]/.test(amount);

/** Every balance still in the account. Account deletion waits until this is empty (D-014, B82). */
export function heldBalances({ wallet, crypto }: HeldBalanceSource): HeldBalance[] {
  const held: HeldBalance[] = [];
  if (wallet && holdsMoney(String(wallet.balance))) {
    held.push({ kind: 'fiat', name: 'Cash balance', amount: String(wallet.balance), code: wallet.currency, symbol: wallet.symbol });
  }
  for (const asset of crypto?.assets ?? []) {
    const amount = String(asset.balance);
    if (holdsMoney(amount)) held.push({ kind: 'crypto', name: asset.tokenName, amount, code: asset.tokenSymbol, symbol: null });
  }
  return held;
}

/** The server's password rule: 8 to 72 characters, with a letter and a number. Null when it passes. */
export function passwordProblem(password: string): string | null {
  if (password.length < 8) return 'Use at least 8 characters.';
  if (password.length > 72) return 'Use at most 72 characters.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Include at least one letter and one number.';
  return null;
}

/** The server's username shape. Reserved and taken names are its call. Null when it passes. */
export function usernameProblem(username: string): string | null {
  const value = username.trim();
  if (value.length < 3 || value.length > 20) return 'Use 3 to 20 characters.';
  if (!/^[a-zA-Z0-9_]+$/.test(value)) return 'Use only letters, numbers and underscores.';
  return null;
}

/** Two names and 100 characters, as the server asks. The letters themselves are checked there. */
export function fullNameProblem(name: string): string | null {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) return 'Enter at least two names, as on your ID.';
  if (words.join(' ').length > 100) return 'Use at most 100 characters.';
  return null;
}

/** Phones and tablets get the phone mark; a browser on a computer gets the laptop. Unknown platforms read as a phone. */
export function isPhone({ platform }: Pick<DeviceView, 'platform'>): boolean {
  return !/mac|windows|linux|ubuntu|chrome ?os|chromium/i.test(platform ?? '');
}

const LAST_LOGIN = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** "iOS, 10 Dec 2026, 14:30". The platform is left out when it is already the name. */
export function deviceSubtitle({ name, platform, lastSignIn }: DeviceView): string | undefined {
  const parts = [platform && platform !== name ? platform : null, lastSignIn ? LAST_LOGIN.format(lastSignIn) : null];
  return parts.filter(Boolean).join(', ') || undefined;
}
