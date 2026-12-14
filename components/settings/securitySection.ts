/** Which part of Security and safety Home or another screen asks for. Pure, so it can be tested without React Native. */

export type SecuritySectionKey = 'protect' | 'app' | 'report';

/**
 * Older links (Home opened this screen with `section` set to one of the first six keys) still land in the right place.
 * The keys the screen had before it was rewritten map onto the three sections it has now.
 */
const SECTION_ALIASES: Readonly<Record<string, SecuritySectionKey>> = {
  protect: 'protect',
  app: 'app',
  report: 'report',
  'security-overview': 'app',
  'session-protection': 'app',
  'account-protection': 'protect',
  'anti-fraud': 'protect',
  'report-activity': 'report',
  'bug-bounty': 'report',
};

/** Reads the `section` route param, which expo-router may hand over as a list. Unknown values open the top of the page. */
export function resolveSection(param: string | readonly string[] | undefined): SecuritySectionKey | null {
  const value = typeof param === 'string' ? param : param?.[0];
  if (!value) return null;
  return Object.hasOwn(SECTION_ALIASES, value) ? SECTION_ALIASES[value] : null;
}
