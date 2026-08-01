import {
  geocodeAddress,
  estimateDelivery,
  PACKAGE_LABELS,
  PACKAGE_ACCENT,
} from "@/features/delivery/screens/ConfirmationDeliveryScreen/helpers";
import { geoApi } from "@/features/delivery/services/geoApi";

jest.mock("@/features/delivery/services/geoApi", () => ({
  geoApi: { geocode: jest.fn(), reverse: jest.fn() },
}));

// ── geocodeAddress (now via the backend /geo, not Nominatim directly) ───────────

describe("geocodeAddress", () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  it("returns coordinates from the backend geocode", async () => {
    (geoApi.geocode as jest.Mock).mockResolvedValueOnce({
      latitude: -6.2088,
      longitude: 106.8456,
    });

    const result = await geocodeAddress("Jakarta");

    expect(result).toEqual({ latitude: -6.2088, longitude: 106.8456 });
    expect(geoApi.geocode).toHaveBeenCalledWith("Jakarta");
  });

  it("returns null when the address can't be resolved", async () => {
    (geoApi.geocode as jest.Mock).mockResolvedValueOnce(null);

    const result = await geocodeAddress("NonexistentPlace12345");
    expect(result).toBeNull();
  });

  it("returns null on error (best-effort, never throws)", async () => {
    (geoApi.geocode as jest.Mock).mockRejectedValueOnce(
      new Error("Network error"),
    );

    const result = await geocodeAddress("Jakarta");
    expect(result).toBeNull();
  });
});

// ── estimateDelivery ──────────────────────────────────────────────────────────

describe("estimateDelivery", () => {
  // Input is now the wire time ("HH:MM"); output stays human ("12:30 PM").
  it("adds 2 hours to a morning time", () => {
    expect(estimateDelivery("2024-01-01", "10:30")).toBe("12:30 PM");
  });

  it("adds 2 hours to an afternoon time", () => {
    expect(estimateDelivery("2024-01-01", "14:00")).toBe("04:00 PM");
  });

  it("handles crossing noon", () => {
    expect(estimateDelivery("2024-01-01", "11:00")).toBe("01:00 PM");
  });

  it("wraps past midnight instead of overflowing", () => {
    // 23:00 + 2h = 01:00 the next day. The old helper produced "13:00 PM".
    expect(estimateDelivery("2024-01-01", "23:00")).toBe("01:00 AM");
  });

  it("pads minutes with a leading zero", () => {
    expect(estimateDelivery("2024-01-01", "09:05")).toBe("11:05 AM");
  });

  it("returns the original string when the format does not match", () => {
    const invalid = "not-a-time";
    expect(estimateDelivery("2024-01-01", invalid)).toBe(invalid);
  });

  it("rejects the legacy 12-hour format outright", () => {
    // Sending this to the backend is what made scheduled deliveries fly immediately,
    // so the helper must not quietly accept it either.
    expect(estimateDelivery("2024-01-01", "10:30 AM")).toBe("10:30 AM");
  });

  it("handles noon", () => {
    expect(estimateDelivery("2024-01-01", "12:00")).toBe("02:00 PM");
  });

  it("handles midnight", () => {
    expect(estimateDelivery("2024-01-01", "00:00")).toBe("02:00 AM");
  });
});

// ── Constants ─────────────────────────────────────────────────────────────────

describe("PACKAGE_LABELS", () => {
  it("has all expected package types", () => {
    const expected = ["food", "document", "fragile", "electronics", "clothing", "healthcare", "other"];
    expected.forEach((type) => {
      expect(PACKAGE_LABELS[type]).toBeDefined();
    });
  });

  it("maps food to Food", () => {
    expect(PACKAGE_LABELS.food).toBe("Food");
  });
});

describe("PACKAGE_ACCENT", () => {
  it("has accent colors for all package types", () => {
    const expected = ["food", "document", "fragile", "electronics", "clothing", "healthcare", "other"];
    expected.forEach((type) => {
      expect(PACKAGE_ACCENT[type]).toMatch(/^#[0-9A-Fa-f]{6}$/);
    });
  });
});
