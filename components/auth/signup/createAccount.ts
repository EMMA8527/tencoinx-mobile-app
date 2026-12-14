import { API_BASE_URL } from '@/constants/api';
import { auth } from '@/services/path';
import { readSignupReply, type AgreementVersions, type SignupOutcome } from './signupReply';

/** The D-013 sign-up body (tencoinx-backend SignupDto). No username: the server makes one. */
export interface SignupRequest extends AgreementVersions {
  fullName: string;
  email: string;
  phone: string;
  country_id: string;
  invitationCode?: string;
  password: string;
  confirmPassword: string;
  pin: string;
  confirmPin: string;
}

/** The same wait as every other write (services/api.ts). */
const TIMEOUT_MS = 60_000;

/**
 * Creates the account. Its own request rather than `useAuth().signup`, which still sends the old first-and-last-name
 * body and joins the per-field messages this form needs into one line. Never throws and never logs: the body
 * holds a password and a PIN.
 */
export async function createAccount(request: SignupRequest): Promise<SignupOutcome> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${API_BASE_URL}${auth.signup}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: controller.signal,
    });
    const body: unknown = await response.json().catch(() => null);
    return readSignupReply(response.status, body);
  } catch {
    // No answer at all: the request may still have reached the server
    return { kind: 'unknown' };
  } finally {
    clearTimeout(timer);
  }
}
