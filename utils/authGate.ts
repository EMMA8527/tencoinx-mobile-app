/**
 * Who is using the app, and which screens that opens. Pure.
 * Run: node --experimental-strip-types --test utils/authGate.test.ts
 */
import type { SupportEnd, SupportSession } from '../services/supportSession';

/**
 * A support-only session is a kind of its own: a screen that needs a full one asks for `full` and cannot be handed this.
 * `opening`: the phone's storage is being read. `resuming`: there is a full session, not confirmed or still locked.
 */
export type AppSession =
  | { readonly kind: 'opening' }
  | { readonly kind: 'resuming' }
  | { readonly kind: 'none'; readonly supportEnded: SupportEnd | null }
  | { readonly kind: 'full'; readonly userId: string | null }
  | ({ readonly kind: 'support' } & SupportSession);

/** Market prices and the country list are public, but not part of a support-only sign-in, nor asked for before we know. */
export const loadsPublicData = ({ kind }: AppSession): boolean => kind !== 'opening' && kind !== 'support';

/**
 * Every screen needs a full session except the ones named here, so a screen added later is protected by default.
 * Of `support`, the requests need a session as well: signed out, only the ways to reach us and the status are open.
 */
const PUBLIC_ROOTS: ReadonlySet<string> = new Set(['auth', 'security-safety', 'device-switch', '+not-found']);
const PUBLIC_SUPPORT: ReadonlySet<string> = new Set(['contact-support', 'service-status']);
/** All there is in a support-only sign-in. */
const SUPPORT_ONLY: ReadonlySet<string> = new Set(['contact-support', 'requests', 'request', 'new']);

export const SUPPORT_HOME = '/support/contact-support';

const isPublic = (root: string, screen: string): boolean =>
  root === 'support' ? PUBLIC_SUPPORT.has(screen) : PUBLIC_ROOTS.has(root);

export type GateMove =
  /** Not known yet: the launch screen stays. */
  | { readonly kind: 'wait' }
  /** On a screen this session may see. */
  | { readonly kind: 'stay' }
  | { readonly kind: 'home' }
  | { readonly kind: 'support' }
  | { readonly kind: 'login' }
  | { readonly kind: 'supportEnded'; readonly reason: SupportEnd };

/** Where a session belongs, for the route the app is on (`useSegments`). O(1). */
export function gateMove(session: AppSession, segments: readonly string[]): GateMove {
  const [root = '(tabs)', screen = ''] = segments;
  switch (session.kind) {
    case 'opening':
    case 'resuming':
      return { kind: 'wait' };
    case 'full':
      return root === 'auth' ? { kind: 'home' } : { kind: 'stay' };
    case 'support':
      return root === 'support' && SUPPORT_ONLY.has(screen) ? { kind: 'stay' } : { kind: 'support' };
    case 'none':
      // Told on any screen but the log-in ones, help and support included: it is where they were
      if (session.supportEnded !== null && root !== 'auth') return { kind: 'supportEnded', reason: session.supportEnded };
      return isPublic(root, screen) ? { kind: 'stay' } : { kind: 'login' };
    default: {
      const unreachable: never = session;
      throw new Error(`Unhandled session ${String(unreachable)}`);
    }
  }
}
