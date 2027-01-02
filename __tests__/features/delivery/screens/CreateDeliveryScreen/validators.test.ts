import {
  validateWeight,
  validatePickupDate,
  validatePickupTime,
  MAX_WEIGHT_KG,
} from "@/features/delivery/screens/CreateDeliveryScreen/validators";

// ── MAX_WEIGHT_KG ─────────────────────────────────────────────────────────────

describe("MAX_WEIGHT_KG", () => {
  it("defines limits for all four sizes", () => {
    expect(MAX_WEIGHT_KG.Small).toBe(0.5);
    expect(MAX_WEIGHT_KG.Medium).toBe(1.5);
    expect(MAX_WEIGHT_KG.Large).toBe(3);
    expect(MAX_WEIGHT_KG.XL).toBe(5);
  });
});

// ── validateWeight ────────────────────────────────────────────────────────────

describe("validateWeight", () => {
  it("returns true for valid weight within limit", () => {
    expect(validateWeight("0.3", "Small")).toBe(true);
    expect(validateWeight("1.5", "Medium")).toBe(true);
    expect(validateWeight("3", "Large")).toBe(true);
    expect(validateWeight("5", "XL")).toBe(true);
  });

  it("accepts a comma as the decimal mark", () => {
    expect(validateWeight("0,5", "Small")).toBe(true);
    expect(validateWeight("1,5", "Medium")).toBe(true);
    expect(validateWeight("1,6", "Medium")).toContain("1.5 kg limit for Medium");
  });

  it("returns error for a number followed by something else", () => {
    expect(validateWeight("1 kg", "Medium")).toBe(
      "Enter a valid weight greater than 0",
    );
  });

  it("returns error for zero weight", () => {
    expect(validateWeight("0", "Small")).toBe(
      "Enter a valid weight greater than 0",
    );
  });

  it("returns error for negative weight", () => {
    expect(validateWeight("-1", "Small")).toBe(
      "Enter a valid weight greater than 0",
    );
  });

  it("returns error for non-numeric string", () => {
    expect(validateWeight("abc", "Small")).toBe(
      "Enter a valid weight greater than 0",
    );
  });

  it("returns error when weight exceeds Small limit", () => {
    const result = validateWeight("0.6", "Small");
    expect(result).toContain("0.5 kg limit for Small");
  });

  it("returns error when weight exceeds Medium limit", () => {
    const result = validateWeight("2", "Medium");
    expect(result).toContain("1.5 kg limit for Medium");
  });

  it("returns true at exact limit boundary", () => {
    expect(validateWeight("0.5", "Small")).toBe(true);
    expect(validateWeight("5", "XL")).toBe(true);
  });

  it("returns true when size has no defined limit", () => {
    expect(validateWeight("100", "Unknown")).toBe(true);
  });
});

// ── the pickup ───────────────────────────────────────────────────────────────
// The clock that counts is the one of Jakarta, whatever the phone says.

describe("the pickup", () => {
  // 00:30 on the 16th in Jakarta. In London, and for this test run in CI, it is still the 15th.
  beforeEach(() => jest.useFakeTimers({ now: new Date("2024-06-15T17:30:00Z") }));
  afterEach(() => jest.useRealTimers());

  it.each([
    ["2024-06-16", true],
    ["2024-06-17", true],
    ["2024-08-15", true], // 60 days ahead, the last day the server takes
    ["2024-08-16", "Pickup can be at most 60 days ahead"],
    ["2024-06-15", "Pickup date cannot be in the past"],
    ["2023-01-01", "Pickup date cannot be in the past"],
    ["", "Choose a pickup date"],
    ["2026-02-31", "Choose a pickup date"],
    ["Jul 30, 2026", "Choose a pickup date"], // what the app once sent, and the drone left at once
  ])("on %s: %s", (date, answer) => {
    expect(validatePickupDate(date)).toBe(answer);
  });

  it.each([
    ["00:31", "2024-06-16", true],
    ["00:30", "2024-06-16", "Pickup time must be later than the current time"],
    ["00:10", "2024-06-16", "Pickup time must be later than the current time"],
    ["00:10", "2024-06-17", true],
    ["00:10", "", true], // the date field says what is wrong with the date
    ["09:30 AM", "2024-06-17", "Choose a pickup time"],
    ["", "2024-06-17", "Choose a pickup time"],
  ])("at %s on %s: %s", (time, date, answer) => {
    expect(validatePickupTime(time, date)).toBe(answer);
  });
});
