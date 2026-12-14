/** Readers for the two public KYC answers the app has no types for. Anything unreadable is left out, never guessed. Pure. */

export interface IdDocument {
  type: string;
  label: string;
  description: string;
  requiresIdNumber: boolean;
  requiresDocumentUpload: boolean;
  requiresBackImage: boolean;
  /** As the admin typed it: "2" or "2-5 minutes". */
  estimatedMinutes: string;
}

export interface KycCountry {
  code: string;
  name: string;
  flag: string | null;
  documents: IdDocument[];
}

export interface TierLimits {
  level: number;
  /** Decimal strings in the account's currency. Null means the server sets no limit for that period. */
  daily: string | null;
  monthly: string | null;
}

type Fields = Record<string, unknown>;

function isFields(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The rows of `{ data: [...] }` or a bare list. */
function rows(body: unknown): Fields[] {
  const list = isFields(body) ? body.data : body;
  return Array.isArray(list) ? list.filter(isFields) : [];
}

function str(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function readKycCountries(body: unknown): KycCountry[] {
  return rows(body)
    .map((row) => ({
      code: str(row.code),
      name: str(row.name),
      flag: str(row.flag) || null,
      documents: rows(row.documentTypes)
        .map((doc) => ({
          type: str(doc.type),
          label: str(doc.label),
          description: str(doc.description),
          requiresIdNumber: doc.requiresIdNumber === true,
          requiresDocumentUpload: doc.requiresDocumentUpload === true,
          requiresBackImage: doc.requiresBackImage === true,
          estimatedMinutes: str(doc.estimatedMinutes),
        }))
        .filter((doc) => doc.type && doc.label),
    }))
    .filter((country) => country.code && country.name);
}

function limit(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return String(value);
  return typeof value === 'string' && /^\d+(\.\d+)?$/.test(value) && /[1-9]/.test(value) ? value : null;
}

export function readTierLimits(body: unknown): TierLimits[] {
  return rows(body).flatMap((row) =>
    typeof row.level === 'number'
      ? [{ level: row.level, daily: limit(row.dailyLimitLocal), monthly: limit(row.monthlyLimitLocal) }]
      : [],
  );
}

/** "Up to ₦50,000 a day and ₦1,000,000 a month", or null when the server sets no limit. */
export function limitsText(tier: TierLimits | undefined, format: (amount: string) => string | null): string | null {
  // Limits are set in whole units, so ".00" is noise here
  const short = (amount: string | null | undefined) => (amount ? (format(amount)?.replace(/\.00$/, '') ?? null) : null);
  const daily = short(tier?.daily);
  const monthly = short(tier?.monthly);
  const parts = [daily ? `${daily} a day` : null, monthly ? `${monthly} a month` : null].filter(Boolean);
  return parts.length > 0 ? `Up to ${parts.join(' and ')}` : null;
}

/** What to have ready for one document. The selfie is part of every check. */
export function thingsToHaveReady(document: IdDocument): string[] {
  const ready: string[] = [];
  // "NIN" is itself a number; a passport has one
  if (document.requiresIdNumber) ready.push(document.requiresDocumentUpload ? `Your ${document.label} number` : `Your ${document.label}`);
  if (document.requiresDocumentUpload) {
    ready.push(
      document.requiresBackImage
        ? `Your ${document.label}, to photograph the front and the back`
        : `Your ${document.label}, to photograph`,
    );
  }
  ready.push('Your face, for a live selfie');
  return ready;
}

/** "About 5 minutes" from "5", "2-5" or "5 minutes"; null when the admin left it empty. */
export function durationText(estimatedMinutes: string): string | null {
  if (!estimatedMinutes) return null;
  if (!/^[\d\s–-]+$/.test(estimatedMinutes)) return `About ${estimatedMinutes}`;
  return `About ${estimatedMinutes} ${estimatedMinutes === '1' ? 'minute' : 'minutes'}`;
}
