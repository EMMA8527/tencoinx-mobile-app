/**
 * Sorts a failed request into messages for the fields they belong to and one for the form. Pure.
 * Run the tests: node --experimental-strip-types --test components/profile/profileErrors.test.ts
 */

/**
 * The server's "no" (a 4xx): its status and words. Null when there was no clear answer, as `requestOutcome` judges it.
 * Reads the shape of `ApiError` rather than importing it, so Node can run the tests without a bundler.
 */
function refusalOf(error: unknown): { status: number; message: string } | null {
  if (!(error instanceof Error) || !('status' in error) || typeof error.status !== 'number') return null;
  if (error.status >= 500 || error.status === 408) return null;
  return { status: error.status, message: error.message };
}

export interface RefusalRule<Field extends string> {
  field: Field;
  /** Matched against one of the server's messages. */
  match: RegExp;
  /** Replaces a message that does not name its cause ("Invalid credentials."). */
  say?: string;
}

/** The rule for a wrong current password or PIN. */
export function wrongSecret<Field extends string>(field: Field, say: string): RefusalRule<Field> {
  return { field, match: /^invalid credentials/i, say };
}

export interface SortedErrors<Field extends string> {
  fields: Partial<Record<Field, string>>;
  form: string | null;
}

export interface SortOptions<Field extends string> {
  rules?: readonly RefusalRule<Field>[];
  /** Takes the input refusals (400, 409, 422) that no rule claims: for a form with one field. */
  onlyField?: Field;
  /** Shown when no clear answer came: the change may or may not have been made. */
  unknown: string;
}

const INPUT_REFUSALS: readonly number[] = [400, 409, 422];

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** One message a line (profileRequest joins a list that way). Too many requests always belongs to the form. */
export function sortErrors<Field extends string>(
  error: unknown,
  { rules = [], onlyField, unknown }: SortOptions<Field>,
): SortedErrors<Field> {
  const fields: Partial<Record<Field, string>> = {};
  const refusal = refusalOf(error);
  if (!refusal) return { fields, form: unknown };

  const fallback = INPUT_REFUSALS.includes(refusal.status) ? onlyField : undefined;
  const forForm: string[] = [];
  for (const message of refusal.message.split('\n')) {
    const rule = rules.find(({ match }) => match.test(message));
    const field = rule?.field ?? fallback;
    const text = rule?.say ?? sentence(message);
    if (field === undefined) forForm.push(text);
    else fields[field] ??= text;
  }
  return { fields, form: forForm.length > 0 ? forForm.join(' ') : null };
}
