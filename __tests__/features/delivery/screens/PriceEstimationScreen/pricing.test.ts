import {
  SIZE_BASE_FEE,
  TYPE_SURCHARGE,
  WEIGHT_RATE,
  BASE_FEE,
} from "@/features/delivery/screens/PriceEstimationScreen/pricing";
import type { PriceEstimationFormData } from "@/features/delivery/screens/PriceEstimationScreen/pricing";

const baseData: PriceEstimationFormData = {
  from: "Jakarta",
  to: "Bandung",
  packageSize: "Small",
  packageWeight: "0",
  packageTypes: [],
};

// ── Constants ─────────────────────────────────────────────────────────────────

describe("SIZE_BASE_FEE", () => {
  it("defines fees for all four sizes", () => {
    expect(SIZE_BASE_FEE.Small).toBe(3);
    expect(SIZE_BASE_FEE.Medium).toBe(6);
    expect(SIZE_BASE_FEE.Large).toBe(10);
    expect(SIZE_BASE_FEE.XL).toBe(16);
  });
});

describe("TYPE_SURCHARGE", () => {
  it("charges $2 for fragile and electronics", () => {
    expect(TYPE_SURCHARGE.fragile).toBe(2);
    expect(TYPE_SURCHARGE.electronics).toBe(2);
  });

  it("charges $1 for food and healthcare", () => {
    expect(TYPE_SURCHARGE.food).toBe(1);
    expect(TYPE_SURCHARGE.healthcare).toBe(1);
  });
});

describe("BASE_FEE and WEIGHT_RATE", () => {
  it("base fee is $2", () => {
    expect(BASE_FEE).toBe(2);
  });

  it("weight rate is $3 per kg", () => {
    expect(WEIGHT_RATE).toBe(3);
  });
});

// ── calcBreakdownLocal ────────────────────────────────────────────────────────

// The calcBreakdownLocal suite was removed with the function. It asserted a
// client-side total that had no distance term — the exact number the screen must
// never show. The rate constants below are still exercised.
