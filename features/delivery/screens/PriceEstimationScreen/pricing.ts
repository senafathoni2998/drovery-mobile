// ==================== PRICING HELPERS ====================

export const SIZE_BASE_FEE: Record<string, number> = {
  Small: 3,
  Medium: 6,
  Large: 10,
  XL: 16,
};

export const TYPE_SURCHARGE: Record<string, number> = {
  fragile: 2,
  electronics: 2,
  food: 1,
  healthcare: 1,
};

export const WEIGHT_RATE = 3; // $ per kg
export const BASE_FEE = 2;

export interface PriceBreakdown {
  baseFee: number;
  sizeFee: number;
  weightFee: number;
  typeFee: number;
  total: number;
}

export interface PriceEstimationFormData {
  from: string;
  to: string;
  packageSize: string;
  packageWeight: string;
  packageTypes: string[];
}

// calcBreakdownLocal lived here: a client-side price with NO distance term, used
// as a fallback on the screen whose whole purpose is showing a price. Deleted for
// the same reason as ConfirmationDeliveryScreen's calcPrice — PricingService is
// the only source, and an unavailable quote must read as unavailable, not cheap.
