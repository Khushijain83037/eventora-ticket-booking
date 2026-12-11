/**
 * Formatting and conversion helpers. Money is integer paise end to end;
 * dates are shown in the viewer's time zone unless one is passed in.
 */

const LOCALE = 'en-IN';

export function formatPrice(cents: number): string {
  if (cents === 0) return 'Free';
  const hasPaise = cents % 100 !== 0;
  return new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: hasPaise ? 2 : 0,
  }).format(cents / 100);
}

/** Parses a rupee amount typed by a person into paise, using string maths to avoid float drift. */
export function rupeesToCents(input: string): number | null {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(input.trim());
  if (!match) return null;
  const [, rupees = '0', paise = ''] = match;
  return Number(rupees) * 100 + Number(paise.padEnd(2, '0'));
}

export function centsToRupees(cents: number): string {
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}

export function formatDay(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat(LOCALE, { weekday: 'short', day: 'numeric', month: 'short', timeZone }).format(
    new Date(iso),
  );
}

export function formatTime(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit', hour12: true, timeZone })
    .format(new Date(iso))
    .replace(/\s?(AM|PM)$/i, (m) => m.toLowerCase());
}

export function formatDateTime(iso: string): string {
  return `${formatDay(iso)}, ${formatTime(iso)}`;
}

/** Key for grouping events by the viewer's local calendar day. */
export function localDayKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "2026-12-20T19:30" from a datetime-local input means local time; new Date() parses it that way. */
export function fromDateTimeLocal(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  return `${localDayKey(iso)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Date-only strings parse as UTC, so build the range from local date parts instead. */
function localDate(value: string, endOfDay: boolean): string | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return undefined;
  const [, y, m, d] = match.map(Number) as [number, number, number, number];
  const date = endOfDay ? new Date(y, m - 1, d, 23, 59, 59, 999) : new Date(y, m - 1, d, 0, 0, 0, 0);
  return date.toISOString();
}

export const rangeStartIso = (value: string) => localDate(value, false);
export const rangeEndIso = (value: string) => localDate(value, true);
