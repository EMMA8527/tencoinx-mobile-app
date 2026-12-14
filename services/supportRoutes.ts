/**
 * The only requests a support-only sign-in may make (D-039): the customer's own support requests, and signing out. The
 * same list as the server's `@AllowSupportSession()` routes. Pure.
 * Run: node --experimental-strip-types --test services/supportSession.test.ts
 */
const TICKETS = '/api/support/tickets';
const LOGOUT = '/api/user/logout';
/** One path segment after the list: `unread` or a request's id. */
const ONE = /^\/[^/]+$/;
const WRITE = /^\/[^/]+\/(messages|close)$/;

/** `path` as the app calls it, with or without a query. O(length of the path). */
export function isSupportRoute(method: string, path: string): boolean {
  const [pathname] = path.split('?');
  const verb = method.toUpperCase();
  if (pathname === LOGOUT) return verb === 'POST';
  if (!pathname.startsWith(TICKETS)) return false;
  const rest = pathname.slice(TICKETS.length);
  if (verb === 'GET') return rest === '' || ONE.test(rest);
  return verb === 'POST' && (rest === '' || WRITE.test(rest));
}
