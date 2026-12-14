/**
 * Whether the referral programme is open to customers. The backend for it does not exist yet, so this stays false:
 * `/invite` then shows the rules and "opening soon" and nothing else (no code, link, friends, balance or wallet), and
 * the friends and wallet routes lead back to `/invite`.
 *
 * Turn it on only when the server implements `ReferralApi` (see `./api.ts`) and a client for it is provided with
 * `ReferralApiProvider`. Typed `boolean` on purpose, so the checks on it are not narrowed away.
 */
export const REFERRALS_LIVE: boolean = false;
