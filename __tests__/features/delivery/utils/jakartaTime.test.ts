import { jakartaTime, suggestedPickup } from '@/features/delivery/utils/jakartaTime';

describe('the clock of Jakarta', () => {
  it.each([
    ['2026-03-16T02:05:00Z', '2026-03-16', '09:05'],
    ['2026-03-16T17:00:00Z', '2026-03-17', '00:00'], // tomorrow already
    ['2025-12-31T20:59:59Z', '2026-01-01', '03:59'],
  ])('at %s is %s, %s', (moment, date, time) => {
    expect(jakartaTime(Date.parse(moment))).toEqual({ date, time });
  });

  it.each([
    ['2026-03-16T02:00:00Z', '09:30'],
    ['2026-03-16T02:00:01Z', '09:35'], // never less than half an hour
    ['2026-03-16T16:58:00Z', '00:30'],
  ])('suggests a round time half an hour after %s', (now, time) => {
    jest.useFakeTimers({ now: new Date(now) });
    expect(suggestedPickup().time).toBe(time);
    jest.useRealTimers();
  });
});
