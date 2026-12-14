import type { MeResponse } from '@/types/general';

/**
 * Where the customer stands, read only from GET /user/me. Pure.
 * An approval is `identityVerified` and nothing else: not `kycStatus` (the server refuses a trade for a customer whose
 * status says verified but who has no verified name) and never what the Dojah widget reports.
 */

/** Fields GET /user/me sends that `MeResponse` does not list yet. */
type MeAdditions = {
  fullName?: string;
  nameEditable?: boolean;
  profile: { address?: string | null; addressDeclaredAt?: string | null };
};

export type IdentityState = 'unverified' | 'checking' | 'refused' | 'verified';

export interface DeclaredAddress {
  address: string;
  city: string;
  state: string;
}

export interface VerificationSnapshot {
  phoneVerified: boolean;
  /** E.164 digits without the plus, or null. */
  phone: string | null;
  identity: IdentityState;
  /** The server's words for a check in progress or refused, or null. */
  message: string | null;
  fullName: string;
  /** PATCH /user/me/name would be accepted now. While a check is open, saving a corrected name clears that check. */
  nameEditable: boolean;
  /** Null until the customer saves one. */
  address: DeclaredAddress | null;
  countryCode: string;
  country: string;
  currencyCode: string;
}

export type NextStep = 'phone' | 'identity' | 'retry-identity' | 'wait' | 'address' | 'none';

function text(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function identityState(profile: MeResponse['profile']): IdentityState {
  if (profile.identityVerified) return 'verified';
  if (profile.idVerificationIsProcessing) return 'checking';
  const status = profile.kycStatus?.toUpperCase();
  return status === 'FAILED' || status === 'REJECTED' ? 'refused' : 'unverified';
}

export function readVerification(me: MeResponse & MeAdditions): VerificationSnapshot {
  const { profile } = me;
  return {
    phoneVerified: profile.phoneVerified === true,
    phone: text(me.phone)?.replace(/\D/g, '') || null,
    identity: identityState(profile),
    message: text(profile.reviewMessage) ?? text(profile.idVerificationMsg),
    fullName: text(me.fullName) ?? [me.firstName, me.lastName].filter(Boolean).join(' '),
    nameEditable: me.nameEditable === true,
    // Sign-up stores its own city and state, so only a declared address counts
    address: profile.addressDeclaredAt
      ? { address: profile.address ?? '', city: profile.city ?? '', state: profile.state ?? '' }
      : null,
    countryCode: profile.countryCode ?? '',
    country: profile.country ?? '',
    currencyCode: profile.currencyCode ?? '',
  };
}

/** The one thing to do next. The phone comes first: the server asks for it before any money action. */
export function nextStep(snapshot: VerificationSnapshot): NextStep {
  if (snapshot.identity === 'checking') return 'wait';
  if (!snapshot.phoneVerified) return 'phone';
  if (snapshot.identity === 'refused') return 'retry-identity';
  if (snapshot.identity === 'unverified') return 'identity';
  return snapshot.address ? 'none' : 'address';
}

export function stepsDone(snapshot: VerificationSnapshot): number {
  return [snapshot.phoneVerified, snapshot.identity === 'verified', snapshot.address !== null].filter(Boolean).length;
}

const PLACE = /[\p{L}\p{N}]/u;
const CONTROL = /\p{C}/u;

export function singleSpaced(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

/** The rules of DeclareAddressDto (PUT /profile/address), in the customer's words. The server checks them again. */
export function addressErrors(draft: DeclaredAddress): Partial<Record<keyof DeclaredAddress, string>> {
  const errors: Partial<Record<keyof DeclaredAddress, string>> = {};
  const address = singleSpaced(draft.address);
  if (!address) errors.address = 'Enter your street address';
  else if (!PLACE.test(address) || CONTROL.test(address)) errors.address = 'Enter a street address, with its number';
  else if (address.length < 5) errors.address = 'This address is too short. Add the street name';
  else if (address.length > 200) errors.address = 'Use 200 characters or fewer';
  for (const [field, name] of [['city', 'city or town'], ['state', 'state or region']] as const) {
    const value = singleSpaced(draft[field]);
    if (!value || !PLACE.test(value) || CONTROL.test(value)) errors[field] = `Enter your ${name}`;
    else if (value.length > 80) errors[field] = 'Use 80 characters or fewer';
  }
  return errors;
}
