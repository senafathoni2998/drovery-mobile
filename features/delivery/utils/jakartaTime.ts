// ==================== PICKUP TIME — WHOSE CLOCK ====================
//
// Every pickup time is on the clock of where the drones fly: Jakarta and Bandung, UTC+7 all year.
// The server reads it that way. The app used to check it against the clock of the phone, and in
// Makassar "in half an hour" was then half an hour ago, which the server takes for "now".

const MINUTE = 60_000;
const OFFSET = 7 * 60 * MINUTE;

export interface PickupMoment {
  /** "YYYY-MM-DD" and "HH:MM", see pickupDateTime. */
  date: string;
  time: string;
}

/** What the calendar and the clock in Jakarta say at a moment. */
export function jakartaTime(moment: number = Date.now()): PickupMoment {
  const iso = new Date(moment + OFFSET).toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
}

/** Where choosing a time starts: in about half an hour, on a round five minutes. */
export const suggestedPickup = (): PickupMoment =>
  jakartaTime(Math.ceil((Date.now() + 30 * MINUTE) / (5 * MINUTE)) * 5 * MINUTE);

/** Whether the clock of this phone shows another time. Then the app says whose time it means. */
export const isOnAnotherClock = (): boolean => new Date().getTimezoneOffset() !== -7 * 60;
