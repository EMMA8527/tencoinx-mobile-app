/** Pure helpers for the Settings screen: no React, no network. */

export type VerificationState = 'verified' | 'pending' | 'failed' | 'unverified';

export type ChipTone = 'success' | 'warning' | 'danger' | 'neutral';

export interface VerificationSummary {
  subtitle: string;
  chip: { label: string; tone: ChipTone };
}

/**
 * How the verification row reads. `verified` (the account's identity check, from AuthContext.isVerified) wins over the
 * status text, as everywhere else in the app, so a verified person never sees a stale "In review".
 */
export function summariseVerification(verified: boolean, status: VerificationState): VerificationSummary {
  const done: VerificationSummary = { subtitle: 'Your identity is verified', chip: { label: 'Verified', tone: 'success' } };
  if (verified) return done;
  switch (status) {
    case 'verified':
      return done;
    case 'pending':
      return { subtitle: "We're checking your details", chip: { label: 'In review', tone: 'warning' } };
    case 'failed':
      return { subtitle: 'Try again to finish verifying', chip: { label: 'Not approved', tone: 'danger' } };
    case 'unverified':
      return { subtitle: 'Verify your identity', chip: { label: 'Not verified', tone: 'neutral' } };
  }
}
