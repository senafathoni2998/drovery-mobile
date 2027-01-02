import { currentLanguage, t } from '@/i18n';

// ==================== PICKUP DATE / TIME — WIRE FORMAT ====================
//
// The backend parses a scheduled pickup with two STRICT regexes
// (backend src/deliveries/delivery-schedule.ts):
//
//   ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})/   applied to pickupDate.slice(0, 10)
//   HH_MM    = /^([01]\d|2[0-3]):([0-5]\d)$/
//
// If either fails, computeScheduledFor() returns null and create() falls through to
// an IMMEDIATE dispatch — a real drone launches now, the response is still 201, and
// the stored pickupDate still looks correct because `new Date("Jul 30, 2026")`
// happens to parse. The app used to send "Jul 30, 2026" and "09:30 AM", so every
// scheduled delivery silently flew immediately.
//
// So: the value we HOLD and SEND is always the wire format. Anything a human reads
// is produced by the format* helpers at the point of display. Never send the
// display string, and never store the display string in form state.

/** In Indonesia a day has 24 hours on the clock. English goes with AM and PM. */
export const countsTo24 = () => currentLanguage() === 'id';

/** Wire date: local YYYY-MM-DD. */
export const WIRE_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
/** Wire time: 24-hour HH:MM, exactly what the backend's HH_MM accepts. */
export const WIRE_TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

/**
 * Date -> "YYYY-MM-DD" using LOCAL calendar fields.
 *
 * Deliberately not `toISOString().slice(0,10)`: that converts to UTC first, so a
 * user in UTC+7 picking the 30th before 07:00 local would send the 29th.
 */
export function toWireDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** 24-hour components -> "HH:MM". */
export function toWireTime(hours24: number, minutes: number): string {
  return `${String(hours24).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

/** "YYYY-MM-DD" -> a LOCAL midnight Date (never UTC-shifted). Null if malformed. */
export function parseWireDate(value: string): Date | null {
  if (!WIRE_DATE_RE.test(value ?? '')) return null;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  // Round-trip guard: rejects "2026-02-31", which the Date constructor rolls over.
  return toWireDate(date) === value ? date : null;
}

/** "HH:MM" -> {hours, minutes}. Null if malformed. */
export function parseWireTime(
  value: string,
): { hours: number; minutes: number } | null {
  const m = WIRE_TIME_RE.exec(value ?? '');
  if (!m) return null;
  return { hours: Number(m[1]), minutes: Number(m[2]) };
}

/** "YYYY-MM-DD" -> "Jul 30, 2026", or "30 Jul 2026" in Indonesian. Passes the rest through. */
export function formatWireDate(value: string): string {
  const date = parseWireDate(value);
  if (!date) return value ?? '';
  return t('{month} {day}, {year}', {
    month: t(MONTHS[date.getMonth()]),
    day: date.getDate(),
    year: String(date.getFullYear()),
  });
}

/** "HH:MM" -> "09:30 AM", or "09.30" in Indonesian. Passes the rest through. */
export function formatWireTime(value: string): string {
  const parsed = parseWireTime(value);
  if (!parsed) return value ?? '';
  const { hours, minutes } = parsed;
  if (countsTo24()) return value.replace(':', '.');
  const period = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${String(h12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${period}`;
}

/** Combines a wire date + wire time into a local Date. Null if either is malformed. */
export function toLocalDateTime(
  wireDate: string,
  wireTime: string,
): Date | null {
  const date = parseWireDate(wireDate);
  const time = parseWireTime(wireTime);
  if (!date || !time) return null;
  date.setHours(time.hours, time.minutes, 0, 0);
  return date;
}
