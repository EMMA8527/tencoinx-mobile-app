/**
 * Dates as the referral screens show them, in the device's time zone (the server sends UTC).
 * No imports, so `node --test components/referral/dates.test.ts` runs it as is.
 */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

function parse(iso: string): Date | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

const two = (n: number): string => String(n).padStart(2, '0');

/** "12 Dec" in the current year, "12 Dec 2025" in an earlier one. Empty when the date is unreadable. */
export function formatDay(iso: string, now: Date = new Date()): string {
  const date = parse(iso);
  if (!date) return '';
  const day = `${date.getDate()} ${MONTHS[date.getMonth()]}`;
  return date.getFullYear() === now.getFullYear() ? day : `${day} ${date.getFullYear()}`;
}

/** The whole date for a screen reader: "12 December 2025". */
export function spokenDay(iso: string): string {
  const date = parse(iso);
  if (!date) return '';
  return `${date.getDate()} ${MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}`;
}

/** "13 Dec, 09:15", with the year when it is not this year. */
export function formatDayTime(iso: string, now: Date = new Date()): string {
  const date = parse(iso);
  if (!date) return '';
  return `${formatDay(iso, now)}, ${two(date.getHours())}:${two(date.getMinutes())}`;
}
