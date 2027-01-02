import { palette } from '../styles/palette';
import type { DeliveryFailureReason, DeliveryStatus } from './api/types';
import { t } from '@/i18n';

/**
 * Single source of truth for how a delivery status is presented across the app
 * (detail timeline, track screen, home progress, order cards). Typed as a
 * Record<DeliveryStatus, …>, so adding a backend status is a COMPILE error until
 * it's handled everywhere — which is exactly the drift that previously left the
 * exception statuses (RETURNING / DELIVERY_FAILED / RETURNED_TO_BASE /
 * AWAITING_HANDOFF) rendering as "Pending" / step 0.
 */
export type DeliveryStatusKind =
  | 'pending' // not yet dispatched
  | 'active' // drone in flight on the happy path
  | 'awaiting' // arrived, waiting for the recipient handoff
  | 'success' // delivered
  | 'canceled' // canceled before dispatch
  | 'returning' // exception: drone flying the package home (transient)
  | 'failed' // exception: ended undelivered (terminal)
  | 'returned'; // exception: package made it back to base (terminal)

export interface DeliveryStatusMeta {
  label: string;
  kind: DeliveryStatusKind;
  color: string; // foreground (text/icon)
  bg: string; // chip background
  /** 0–100 for the home progress bar. */
  progressPct: number;
  /** Index into the detail screen's timeline, deliverySteps() (happy path). */
  step: number;
  /** Settled outcome — no further transitions. */
  terminal: boolean;
  /** An exception branch (off the happy path) — carries a failureReason. */
  exception: boolean;
}

// Chip tones of the Hijau akrab design. The names say what the tone means, not
// what colour it is: waiting is a quiet neutral chip, anything moving is green on
// mint, and only the two bad outcomes get their own colour.
const WAITING = { color: palette.ink, bg: palette.neutral };
const MOVING = { color: palette.greenDark, bg: palette.mint };
const DONE = { color: palette.greenDark, bg: palette.mint };
const STOPPED = { color: palette.red, bg: palette.redSoft };
const RETURNED = { color: palette.amberInk, bg: palette.amberSoft };

export const STATUS_META: Record<DeliveryStatus, DeliveryStatusMeta> = {
  SCHEDULED: { get label() { return t('Scheduled'); }, kind: 'pending', ...WAITING, progressPct: 5, step: 0, terminal: false, exception: false },
  PENDING: { get label() { return t('Pending'); }, kind: 'pending', ...WAITING, progressPct: 10, step: 0, terminal: false, exception: false },
  CONFIRMED: { get label() { return t('Confirmed'); }, kind: 'active', ...MOVING, progressPct: 20, step: 1, terminal: false, exception: false },
  DRONE_ASSIGNED: { get label() { return t('Drone Assigned'); }, kind: 'active', ...MOVING, progressPct: 35, step: 1, terminal: false, exception: false },
  PICKUP_IN_PROGRESS: { get label() { return t('Pickup in Progress'); }, kind: 'active', ...MOVING, progressPct: 50, step: 2, terminal: false, exception: false },
  IN_TRANSIT: { get label() { return t('In Transit'); }, kind: 'active', ...MOVING, progressPct: 75, step: 3, terminal: false, exception: false },
  AWAITING_HANDOFF: { get label() { return t('Awaiting Handoff'); }, kind: 'awaiting', ...MOVING, progressPct: 90, step: 4, terminal: false, exception: false },
  DELIVERED: { get label() { return t('Delivered'); }, kind: 'success', ...DONE, progressPct: 100, step: 5, terminal: true, exception: false },
  CANCELED: { get label() { return t('Canceled'); }, kind: 'canceled', ...STOPPED, progressPct: 0, step: 0, terminal: true, exception: false },
  RETURNING: { get label() { return t('Returning to Base'); }, kind: 'returning', ...RETURNED, progressPct: 60, step: 3, terminal: false, exception: true },
  DELIVERY_FAILED: { get label() { return t('Delivery Failed'); }, kind: 'failed', ...STOPPED, progressPct: 100, step: 4, terminal: true, exception: true },
  RETURNED_TO_BASE: { get label() { return t('Returned to Base'); }, kind: 'returned', ...RETURNED, progressPct: 100, step: 3, terminal: true, exception: true },
};

const FALLBACK: DeliveryStatusMeta = {
  get label() { return t('Unknown'); },
  kind: 'pending',
  color: palette.inkMuted,
  bg: palette.neutral,
  progressPct: 0,
  step: 0,
  terminal: false,
  exception: false,
};

/** Safe lookup — tolerates an unrecognized status string from the API. */
export function statusMeta(status: string | null | undefined): DeliveryStatusMeta {
  return (status && STATUS_META[status as DeliveryStatus]) || FALLBACK;
}

export function deliveryStatusLabel(status: string | null | undefined): string {
  return statusMeta(status).label;
}

const FAILURE_REASON_MESSAGE: Record<DeliveryFailureReason, string> = {
  get RECIPIENT_UNAVAILABLE() { return t('No one was available to receive the package.'); },
  get WEATHER_ABORT() { return t('The flight was aborted due to unsafe weather.'); },
  get UNSAFE_DROP_ZONE() { return t('The drop-off location was unsafe for landing.'); },
  get MECHANICAL() { return t('A drone fault interrupted the flight.'); },
  get ADMIN_ABORT() { return t('The delivery was stopped by Drovery support.'); },
  get OTHER() { return t('The delivery could not be completed.'); },
};

/** A human-readable explanation for an exception outcome, or null if none. */
export function failureReasonMessage(
  reason: DeliveryFailureReason | null | undefined,
): string | null {
  return reason ? FAILURE_REASON_MESSAGE[reason] : null;
}
