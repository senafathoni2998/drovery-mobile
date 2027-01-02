import { deliveryTime, expectedArrival, formatPickup } from '@/features/delivery/utils/deliveryTime';
import type { ApiDelivery, DeliveryStatus } from '@/services/api/types';

// 31 Dec 2026, 15:00 in Jakarta. It is that day from Los Angeles to Tokyo, wherever this runs.
beforeEach(() => jest.useFakeTimers({ now: new Date('2026-12-31T08:00:00Z') }));
afterEach(() => jest.useRealTimers());

const eta = (day: number, hours: number, minutes: number) => ({
  tracking: { eta: new Date(2026, 11, day, hours, minutes).toISOString() },
});

function delivery(overrides: Record<string, unknown> = {}) {
  return {
    status: 'PENDING',
    pickupDate: '2026-12-31T00:00:00.000Z',
    pickupTime: '10:05',
    estimatedDelivery: null,
    tracking: null,
    ...overrides,
  } as unknown as ApiDelivery;
}

describe('deliveryTime', () => {
  it('is the pickup, and says so, while the arrival is not known', () => {
    expect(deliveryTime(delivery())).toEqual({
      label: 'Pickup',
      time: '10:05 AM',
      text: 'Pickup 10:05 AM',
    });
  });

  it('is the arrival as soon as the server sends one', () => {
    expect(deliveryTime(delivery({ status: 'IN_TRANSIT', ...eta(31, 14, 12) }))).toEqual({
      label: 'Arrives by',
      time: '02:12 PM',
      text: 'Arrives by 02:12 PM',
    });
  });

  it('is no time at all, but that it is there, once the drone has arrived', () => {
    expect(deliveryTime(delivery({ status: 'AWAITING_HANDOFF', ...eta(31, 11, 0) }))).toEqual({
      label: 'Drone',
      time: 'Arrived',
      text: 'Drone arrived',
    });
  });

  it('names the day when it is not today', () => {
    expect(deliveryTime(delivery({ status: 'SCHEDULED', pickupDate: '2027-01-02T00:00:00.000Z' }))).toEqual({
      label: 'Pickup Jan 2, 2027',
      time: '10:05 AM',
      text: 'Pickup Jan 2, 2027, 10:05 AM',
    });
    expect(deliveryTime(delivery({ status: 'IN_TRANSIT', ...eta(32, 0, 20) }))).toEqual({
      label: 'Arrives Jan 1, 2027',
      time: '12:20 AM',
      text: 'Arrives Jan 1, 2027, 12:20 AM',
    });
  });

  it('announces no arrival for a drone that is no longer coming', () => {
    expect(deliveryTime(delivery({ status: 'RETURNING', ...eta(31, 14, 12) }))?.text).toBe('Pickup 10:05 AM');
  });

  it.each<DeliveryStatus>(['DELIVERED', 'CANCELED', 'DELIVERY_FAILED', 'RETURNED_TO_BASE'])(
    'is nothing for a settled delivery (%s)',
    (status) => {
      expect(deliveryTime(delivery({ status, ...eta(31, 14, 12) }))).toBeNull();
    },
  );

  it('falls back to the pickup when the arrival cannot be read', () => {
    expect(deliveryTime(delivery({ status: 'IN_TRANSIT', tracking: { eta: 'soon' } }))?.text).toBe('Pickup 10:05 AM');
  });

  it('takes the day of a pickup for a day in Jakarta', () => {
    // 01:00 on New Year's Day there, whatever day it still is on the phone.
    jest.setSystemTime(new Date('2026-12-31T18:00:00Z'));
    expect(deliveryTime(delivery({ pickupDate: '2027-01-01T00:00:00.000Z' }))?.text).toBe('Pickup 10:05 AM');
    expect(deliveryTime(delivery())?.label).toBe('Pickup Dec 31, 2026');
  });

  it('says Pending when there is no pickup time either', () => {
    expect(deliveryTime(delivery({ pickupTime: '' }))?.text).toBe('Pickup Pending');
  });
});

describe('expectedArrival', () => {
  it('uses the estimate on the delivery itself when the tracking has none', () => {
    const estimatedDelivery = new Date(2026, 11, 31, 11, 0).toISOString();
    expect(expectedArrival(delivery({ estimatedDelivery }))).toEqual(new Date(estimatedDelivery));
  });
});

describe('formatPickup', () => {
  // The server stores the day as midnight UTC, so only its date part is used. Read as a moment it
  // would be the day before west of Greenwich, which shows with TZ=America/New_York npx jest.
  it('gives the day and time the customer booked', () => {
    expect(formatPickup(delivery())).toBe('Dec 31, 2026, 10:05 AM');
  });
});
