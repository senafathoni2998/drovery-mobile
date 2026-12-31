// ==================== HELPERS ====================

import { geoApi } from "@/features/delivery/services/geoApi";

export interface Coord {
  latitude: number;
  longitude: number;
}

// Single-result forward geocode via the backend's keyed/rate-managed /geo (the single source
// of truth) instead of calling Nominatim directly. Best-effort — never throws.
export async function geocodeAddress(address: string): Promise<Coord | null> {
  try {
    return await geoApi.geocode(address);
  } catch {
    return null;
  }
}

// `estimateDelivery` used to live here: the pickup time plus 2 hours, whatever the distance,
// shown as the arrival. Deleted deliberately. Nobody knows the arrival before the booking; the
// server sends one once the delivery is confirmed (see features/delivery/utils/deliveryTime).

// `calcPrice` used to live here — a client-side guess at the total (base + weight,
// no distance) that the confirm screen showed while the server charged something
// else entirely. Deleted deliberately: the price shown before payment must be the
// price the server quotes, so PricingService is the only source. See
// ConfirmationDeliveryScreen's estimate effect.

export const PACKAGE_LABELS: Record<string, string> = {
  food: "Food",
  document: "Document",
  fragile: "Fragile",
  electronics: "Electronics",
  clothing: "Clothing",
  healthcare: "Healthcare",
  other: "Other",
};

export const PACKAGE_ACCENT: Record<string, string> = {
  food: "#F97316",
  document: "#3B82F6",
  fragile: "#8B5CF6",
  electronics: "#06B6D4",
  clothing: "#EC4899",
  healthcare: "#10B981",
  other: "#64748B",
};
