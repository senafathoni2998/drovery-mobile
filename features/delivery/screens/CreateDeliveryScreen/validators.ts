// ==================== VALIDATORS ====================

import { jakartaTime } from "@/features/delivery/utils/jakartaTime";
import {
  parseWireDate,
  parseWireTime,
} from "@/features/delivery/utils/pickupDateTime";
import { parseWeight } from "@/features/delivery/utils/weight";
import { t } from "@/i18n";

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
  if (num === null || num <= 0) return t("Enter a valid weight greater than 0");
  const max = MAX_WEIGHT_KG[packageSize];
  if (max !== undefined && num > max)
    return t("{weight} kg exceeds the {max} kg limit for {size} packages", { weight: num, max, size: t(packageSize) });
  return true;
}

/** As the server takes it: it can be left out, and what people put between the digits is fine. */
export function validatePhone(value: string): true | string {
  const digits = value.replace(/[\s().-]/g, "");
  return !digits || /^\+?\d{7,15}$/.test(digits) || t("Check this phone number");
}

/** The server takes a pickup at most this far ahead. */
const MAX_DAYS_AHEAD = 60;

/**
 * Validates that the pickup date is not in the past, and not too far ahead.
 * @param value - wire date, "YYYY-MM-DD" (see features/delivery/utils/pickupDateTime)
 */
export function validatePickupDate(value: string): true | string {
  // Rejecting a malformed value here matters: the backend treats anything it can't
  // parse as "dispatch now", so a bad date must never reach it silently.
  if (!parseWireDate(value)) return t("Choose a pickup date");
  if (value < jakartaTime().date) return t("Pickup date cannot be in the past");
  if (value > jakartaTime(Date.now() + MAX_DAYS_AHEAD * 24 * 60 * 60_000).date)
    return t("Pickup can be at most {days} days ahead", { days: MAX_DAYS_AHEAD });
  return true;
}

/**
 * Validates that the pickup time is in the future when the date is today.
 * @param value - wire time, 24-hour "HH:MM"
 * @param pickupDate - the currently selected wire date
 */
export function validatePickupTime(value: string, pickupDate: string): true | string {
  if (!parseWireTime(value)) return t("Choose a pickup time");
  const now = jakartaTime();
  if (pickupDate === now.date && value <= now.time)
    return t("Pickup time must be later than the current time");
  return true;
}
