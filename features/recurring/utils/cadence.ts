import { jakartaTime } from '@/features/delivery/utils/jakartaTime';
import { formatWireDate, formatWireTime, parseWireDate } from '@/features/delivery/utils/pickupDateTime';
import type { RecurringDelivery } from '@/features/recurring/services/recurringApi';

/** The days of the week from Monday on, with the numbers that the server uses. */
export const DAYS = [
  { day: 1, short: 'Mon', name: 'Monday' },
  { day: 2, short: 'Tue', name: 'Tuesday' },
  { day: 3, short: 'Wed', name: 'Wednesday' },
  { day: 4, short: 'Thu', name: 'Thursday' },
  { day: 5, short: 'Fri', name: 'Friday' },
  { day: 6, short: 'Sat', name: 'Saturday' },
  { day: 0, short: 'Sun', name: 'Sunday' },
] as const;

type Rhythm = Pick<RecurringDelivery, 'freq' | 'daysOfWeek' | 'timeOfDay'>;

/** "Every day at 09:00 AM", or "Mon, Thu at 09:00 AM". */
export function cadenceOf({ freq, daysOfWeek, timeOfDay }: Rhythm): string {
  const days = DAYS.filter(({ day }) => daysOfWeek.includes(day));
  const isDaily = freq === 'DAILY' || days.length === DAYS.length;
  return `${isDaily ? 'Every day' : days.map(({ short }) => short).join(', ')} at ${formatWireTime(timeOfDay)}`;
}

/** "Next: Mon, Jan 5, 2027", or why there is none. */
export function nextRunOf({ active, nextRunAt }: Pick<RecurringDelivery, 'active' | 'nextRunAt'>): string {
  if (!active) return 'Paused: no deliveries until you resume it';
  const moment = nextRunAt ? new Date(nextRunAt).getTime() : NaN;
  if (Number.isNaN(moment)) return 'Ended: no more deliveries';
  const { date } = jakartaTime(moment);
  const weekday = DAYS.find(({ day }) => day === parseWireDate(date)?.getDay())?.short;
  return `Next: ${weekday}, ${formatWireDate(date)}`;
}
