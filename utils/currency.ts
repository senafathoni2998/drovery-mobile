// ==================== CURRENCY ====================
//
// One formatter, because the app previously had four — and two of them sat on the
// same screen: the checkout price bar rendered "$37" while the promo card directly
// above it rendered the SAME total as "Rp37.000" (a USD amount run through an
// id-ID formatter with a hardcoded "Rp"). Elsewhere: "$45.00", "45.00 USD".
//
// The backend prices in USD and hardcodes `currency: 'usd'` (payments.service.ts);
// `Delivery` has no currency column yet. So USD is the default, and the parameter
// exists so that when the server does start returning a currency, call sites pass
// it through instead of every screen inventing its own symbol again.

const SYMBOLS: Record<string, string> = {
  USD: '$',
  IDR: 'Rp',
};

/**
 * Formats a money amount for display.
 *
 * @param amount   value in MAJOR units (dollars), matching what the API returns
 * @param currency ISO 4217 code; defaults to the only one the backend emits today
 *
 * IDR is rendered without decimals (its minor unit is not used in practice);
 * everything else gets two.
 */
export function formatCurrency(
  amount: number | null | undefined,
  currency = 'USD',
): string {
  const code = (currency || 'USD').toUpperCase();
  const symbol = SYMBOLS[code] ?? `${code} `;

  if (amount == null || !Number.isFinite(amount)) return `${symbol}—`;

  const fractionDigits = code === 'IDR' ? 0 : 2;
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });

  return `${symbol}${formatted}`;
}
