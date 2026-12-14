import type { Href } from 'expo-router';

/** Where someone who is not logged in lands: the welcome screen on a new phone, else log in, which says why if the session ended. */
export function loginRoute(hasLoggedInBefore: boolean, sessionExpired: boolean): Href {
  if (!hasLoggedInBefore) return '/auth/onboarding';
  return { pathname: '/auth/login', params: sessionExpired ? { reason: 'session-expired' } : {} };
}
