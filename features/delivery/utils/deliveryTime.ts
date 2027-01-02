import { t } from '@/i18n';
import { statusMeta } from '@/services/deliveryStatus';
import type { ApiDelivery } from '@/services/api/types';
import { jakartaTime } from './jakartaTime';
import { formatWireDate, formatWireTime, toWireDate, toWireTime } from './pickupDateTime';

type Timed = Pick<ApiDelivery, 'status' | 'pickupDate' | 'pickupTime'> &
  Partial<Pick<ApiDelivery, 'tracking' | 'estimatedDelivery'>>;

export interface DeliveryTime {
  /** What the time is: "Arrives by" or "Pickup", with the day when that is not today. */
  label: string;
  /** "11:00 AM", or "Arrived" for a drone that is there. */
  time: string;
  /** Both on one line, for a list. */
  text: string;
}

/** The booked pickup in full: "Dec 31, 2026, 09:00 AM". */
export function formatPickup(delivery: Timed): string {
  return `${formatWireDate(pickupDay(delivery))}, ${formatWireTime(delivery.pickupTime)}`;
}

/** A moment on this phone's clock, written the same way. */
export function formatMoment(date: Date): string {
  return `${formatWireDate(toWireDate(date))}, ${clock(date)}`;
}

/** When the drone expects to reach the drop-off, while it is still on its way there. */
export function expectedArrival(delivery: Timed): Date | null {
  const { kind } = statusMeta(delivery.status);
  const eta = delivery.tracking?.eta ?? delivery.estimatedDelivery;
  if (!eta || (kind !== 'pending' && kind !== 'active')) return null;
  const date = new Date(eta);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * The one time a card has room for: the arrival when the server knows it, otherwise the pickup,
 * labelled as the pickup. Screens used to show the pickup time as the arrival.
 *
 * The server only sends an arrival once the delivery is confirmed, and only with a single
 * delivery: the lists behind Home and Orders come without it. Null once the delivery is settled.
 */
export function deliveryTime(delivery: Timed): DeliveryTime | null {
  if (statusMeta(delivery.status).terminal) return null;
  if (delivery.status === 'AWAITING_HANDOFF') {
    return { label: t('Drone'), time: t('Arrived'), text: t('Drone arrived') };
  }

  const arrival = expectedArrival(delivery);
  return arrival
    ? phrase(t('Arrives by'), t('Arrives'), toWireDate(arrival), clock(arrival), toWireDate(new Date()))
    : phrase(
        t('Pickup'),
        t('Pickup'),
        pickupDay(delivery),
        formatWireTime(delivery.pickupTime) || t('Pending'),
        jakartaTime().date,
      );
}

function phrase(
  today: string,
  otherDay: string,
  day: string,
  time: string,
  currentDay: string,
): DeliveryTime {
  if (day === currentDay) return { label: today, time, text: `${today} ${time}` };
  const label = `${otherDay} ${formatWireDate(day)}`;
  return { label, time, text: `${label}, ${time}` };
}

/** The server stores the booked day as midnight UTC; only its date part means anything. */
function pickupDay(delivery: Timed): string {
  return delivery.pickupDate.slice(0, 10);
}

function clock(date: Date): string {
  return formatWireTime(toWireTime(date.getHours(), date.getMinutes()));
}
