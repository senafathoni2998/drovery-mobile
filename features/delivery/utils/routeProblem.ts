import { t } from '@/i18n';
import type { PriceEstimate } from '@/services/api/types';

/** Why the server would refuse to fly a route. */
export interface RouteProblem {
  /** Its own sentence, the same one a booking would be refused with. */
  reason: string;
  /** Bad weather: the route itself is fine, only not right now. */
  temporary: boolean;
}

/**
 * Reads the refusal out of a quote. The server prices every route, also one it will not fly, so
 * a quote with a total is not yet an offer. Null when the route is fine, or when the server
 * could not place both addresses and so did not check.
 */
export function routeProblem(quote: PriceEstimate): RouteProblem | null {
  const check = quote.serviceability;
  if (!check || check.serviceable) return null;
  return {
    reason: check.reasons[0] ?? t('We can\'t fly this route right now.'),
    temporary: check.weatherHold,
  };
}
