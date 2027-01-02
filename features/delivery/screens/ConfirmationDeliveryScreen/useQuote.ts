import { useEffect, useState } from "react";
import { geoApi } from "@/features/delivery/services/geoApi";
import { pricingApi } from "@/features/delivery/services/pricingApi";
import type { Draft } from "@/features/delivery/utils/draft";
import { routeProblem } from "@/features/delivery/utils/routeProblem";
import { parseWeight } from "@/features/delivery/utils/weight";
import { t } from "@/i18n";

export interface Coord {
  latitude: number;
  longitude: number;
}

/** What the server says about an order, before it is placed. Only `ready` can be ordered. */
export type Quote =
  | { state: "loading" }
  | { state: "ready"; total: number }
  /** The route is fine, only not right now: bad weather. */
  | { state: "waiting"; total: number; reason: string }
  /** Needs another address. */
  | { state: "refused"; reason: string }
  /** No answer, or not a useful one. Can be asked again. */
  | { state: "failed"; reason: string };

/**
 * Asks the server where the addresses are and what the delivery costs. There is no price without
 * it: the distance is the largest part, and a guess is how the app once showed $16 for an order
 * that cost $31.
 */
export function useQuote({ from, to, packageSize, packageWeight, packageTypes }: Draft) {
  const [quote, setQuote] = useState<Quote>({ state: "loading" });
  const [route, setRoute] = useState<{ from: Coord; to: Coord } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const types = packageTypes.join();

  useEffect(() => {
    let left = false;

    const ask = async (): Promise<Quote> => {
      const [pickup, dropoff] = await Promise.all([geoApi.geocode(from), geoApi.geocode(to)]);
      if (!pickup || !dropoff) {
        return { state: "refused", reason: pickup ? t("We can't find the drop-off address.") : t("We can't find the pickup address.") };
      }
      if (!left) setRoute({ from: pickup, to: dropoff });

      const answer = await pricingApi.estimate({
        packageSize,
        packageWeight: parseWeight(packageWeight) ?? 0,
        packageTypes: types.split(","),
        fromAddress: from,
        toAddress: to,
        fromLat: pickup.latitude,
        fromLng: pickup.longitude,
        toLat: dropoff.latitude,
        toLng: dropoff.longitude,
      });
      // The server prices a route that it will not fly as well.
      const problem = routeProblem(answer);
      if (problem?.temporary) return { state: "waiting", total: answer.total, reason: problem.reason };
      if (problem) return { state: "refused", reason: problem.reason };
      if (!answer.distanceKm) return { state: "refused", reason: t("Pickup and drop-off are the same place.") };
      return { state: "ready", total: answer.total };
    };

    setQuote({ state: "loading" });
    ask()
      .catch((error): Quote => ({
        state: "failed",
        reason: error instanceof Error ? error.message : t("Something went wrong."),
      }))
      .then((next) => {
        if (!left) setQuote(next);
      });
    return () => {
      left = true;
    };
  }, [from, to, packageSize, packageWeight, types, attempt]);

  return { quote, route, retry: () => setAttempt((n) => n + 1) };
}
