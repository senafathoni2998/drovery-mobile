/**
 * The weight a user typed, in kg. "1,5" and "1.5" are the same number: an Indonesian number pad
 * has a comma where an English one has a point.
 *
 * Null for anything else. parseFloat would read "1,5" as 1 and "1 kg" as 1, and the customer
 * would be quoted and charged for a weight they did not enter.
 */
export function parseWeight(value: string): number | null {
  const text = value.trim().replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(text) ? Number(text) : null;
}
