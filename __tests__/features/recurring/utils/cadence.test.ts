import { cadenceOf, nextRunOf } from '@/features/recurring/utils/cadence';

describe('cadenceOf', () => {
  it.each([
    ['DAILY', [], '18:05', 'Every day at 06:05 PM'],
    ['WEEKLY', [5, 0, 1], '09:00', 'Mon, Fri, Sun at 09:00 AM'],
    ['WEEKLY', [0, 1, 2, 3, 4, 5, 6], '09:00', 'Every day at 09:00 AM'],
  ] as const)('%s %p at %s is "%s"', (freq, daysOfWeek, timeOfDay, text) => {
    expect(cadenceOf({ freq, daysOfWeek: [...daysOfWeek], timeOfDay })).toBe(text);
  });
});

describe('nextRunOf', () => {
  it('names the day in Jakarta, wherever the phone is', () => {
    // Monday there, and still Sunday in London.
    expect(nextRunOf({ active: true, nextRunAt: '2027-01-03T18:00:00.000Z' })).toBe('Next: Mon, Jan 4, 2027');
  });

  it('says why there is none', () => {
    expect(nextRunOf({ active: false, nextRunAt: '2027-01-03T18:00:00.000Z' })).toMatch(/^Paused/);
    expect(nextRunOf({ active: true, nextRunAt: null })).toMatch(/^Ended/);
  });
});
