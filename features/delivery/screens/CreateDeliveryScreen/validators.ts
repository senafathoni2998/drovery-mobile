// ==================== VALIDATORS ====================

import {
  parseWireDate,
  parseWireTime,
} from "@/features/delivery/utils/pickupDateTime";
import { parseWeight } from "@/features/delivery/utils/weight";

// Mirrors the backend's MAX_WEIGHT_KG (src/common/constants/index.ts). Kept in sync
// by hand today — if these ever diverge, the server rejects what this form allowed.
export const MAX_WEIGHT_KG: Record<string, number> = {
  Small: 0.5,
  Medium: 1.5,
  Large: 3,
  XL: 5,
};

/**
 * Validates package weight against the selected size limit.
 * @param value - The weight string entered by the user
 * @param packageSize - The currently selected package size
 */
export function validateWeight(value: string, packageSize: string): true | string {
  const num = parseWeight(value);
  if (num === null || num <= 0) return "Enter a valid weight greater than 0";
  const max = MAX_WEIGHT_KG[packageSize];
  if (max !== undefined && num > max)
    return `${num} kg exceeds the ${max} kg limit for ${packageSize} packages`;
  return true;
}

/**
 * Validates that the pickup date is not in the past.
 * @param value - wire date, "YYYY-MM-DD" (see features/delivery/utils/pickupDateTime)
 */
export function validatePickupDate(value: string): true | string {
  const selected = parseWireDate(value);
  // Rejecting a malformed value here matters: the backend treats anything it can't
  // parse as "dispatch now", so a bad date must never reach it silently.
  if (!selected) return "Choose a pickup date";

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (selected < today) return "Pickup date cannot be in the past";
  return true;
}

/**
 * Validates that the pickup time is in the future when the date is today.
 * @param value - wire time, 24-hour "HH:MM"
 * @param pickupDate - the currently selected wire date
 */
export function validatePickupTime(value: string, pickupDate: string): true | string {
  const time = parseWireTime(value);
  if (!time) return "Choose a pickup time";
  if (!pickupDate) return true;

  const selected = parseWireDate(pickupDate);
  if (!selected) return true; // the date field owns that error

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (selected.getTime() !== today.getTime()) return true;

  const now = new Date();
  const pickedTime = new Date();
  pickedTime.setHours(time.hours, time.minutes, 0, 0);

  if (pickedTime <= now) return "Pickup time must be later than the current time";
  return true;
}
