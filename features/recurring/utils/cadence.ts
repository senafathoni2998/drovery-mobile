import { jakartaTime } from '@/features/delivery/utils/jakartaTime';
import { formatWireDate, formatWireTime, parseWireDate } from '@/features/delivery/utils/pickupDateTime';
import type { RecurringDelivery } from '@/features/recurring/services/recurringApi';
import { t } from '@/i18n';

/** The days of the week from Monday on, with the numbers that the server uses. */
export const DAYS = [
  { day: 1, get short() { return t('Mon'); }, get name() { return t('Monday'); } },
  { day: 2, get short() { return t('Tue'); }, get name() { return t('Tuesday'); } },
  { day: 3, get short() { return t('Wed'); }, get name() { return t('Wednesday'); } },
  { day: 4, get short() { return t('Thu'); }, get name() { return t('Thursday'); } },
  { day: 5, get short() { return t('Fri'); }, get name() { return t('Friday'); } },
  { day: 6, get short() { return t('Sat'); }, get name() { return t('Saturday'); } },
  { day: 0, get short() { return t('Sun'); }, get name() { return t('Sunday'); } },
] as const;

type Rhythm = Pick<RecurringDelivery, 'freq' | 'daysOfWeek' | 'timeOfDay'>;

/** "Every day at 09:00 AM", or "Mon, Thu at 09:00 AM". */
export function cadenceOf({ freq, daysOfWeek, timeOfDay }: Rhythm): string {
  const days = DAYS.filter(({ day }) => daysOfWeek.includes(day));
  const isDaily = freq === 'DAILY' || days.length === DAYS.length;
  return t('{days} at {time}', {
    days: isDaily ? t('Every day') : days.map(({ short }) => short).join(', '),
    time: formatWireTime(timeOfDay),
  });
}

/** "Next: Mon, Jan 5, 2027", or why there is none. */
export function nextRunOf({ active, nextRunAt }: Pick<RecurringDelivery, 'active' | 'nextRunAt'>): string {
  if (!active) return t('Paused: no deliveries until you resume it');
  const moment = nextRunAt ? new Date(nextRunAt).getTime() : NaN;
  if (Number.isNaN(moment)) return t('Ended: no more deliveries');
  const { date } = jakartaTime(moment);
  const weekday = DAYS.find(({ day }) => day === parseWireDate(date)?.getDay())?.short ?? '';
  return t('Next: {day}, {date}', { day: weekday, date: formatWireDate(date) });
}
