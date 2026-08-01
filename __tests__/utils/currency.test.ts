import { formatCurrency } from "@/utils/currency";

// One formatter, because the app previously had four — two of them on the same
// checkout screen, where the price bar read "$37" and the promo card directly above
// rendered the SAME total as "Rp37.000".

describe("formatCurrency", () => {
  it("formats USD by default — the only currency the backend emits", () => {
    expect(formatCurrency(37)).toBe("$37.00");
    expect(formatCurrency(13.8)).toBe("$13.80");
    expect(formatCurrency(0)).toBe("$0.00");
  });

  it("groups thousands", () => {
    expect(formatCurrency(1234.5)).toBe("$1,234.50");
  });

  it("never renders a USD amount as Rupiah", () => {
    // The exact bug: 37 dollars shown as Rp37.000 because a hardcoded id-ID
    // formatter was applied to a USD value.
    expect(formatCurrency(37)).not.toContain("Rp");
  });

  it("formats IDR without decimals when explicitly asked", () => {
    expect(formatCurrency(37000, "IDR")).toBe("Rp37,000");
  });

  it("falls back to the code for an unknown currency rather than guessing a symbol", () => {
    expect(formatCurrency(10, "EUR")).toBe("EUR 10.00");
  });

  it("renders a placeholder while the quote is still loading", () => {
    // The confirm screen holds `null` until the server prices the delivery.
    expect(formatCurrency(null)).toBe("$—");
    expect(formatCurrency(undefined)).toBe("$—");
    expect(formatCurrency(NaN)).toBe("$—");
  });

  it("is case-insensitive about the currency code", () => {
    expect(formatCurrency(5, "usd")).toBe("$5.00");
  });
});
