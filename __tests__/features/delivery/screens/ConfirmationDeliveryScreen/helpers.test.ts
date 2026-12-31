import {
  geocodeAddress,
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
