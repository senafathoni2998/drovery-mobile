import * as Location from 'expo-location';

export interface Coords {
  latitude: number;
  longitude: number;
}

/**
 * Best-effort read of the device's current position.
 *
 * Returns `null` instead of throwing on every failure path — permission denied,
 * location services switched off, no GPS fix, a malformed payload. Those are
 * routine conditions on a real phone, not exceptional ones, and the map screens
 * all have a sensible fallback: leave the map on its default region and let the
 * user search or tap instead.
 *
 * This exists because the callers cannot safely handle a rejection themselves.
 * One of them runs inside an unawaited async IIFE in a `useEffect`, where a
 * rejected promise escapes as an unhandled rejection rather than surfacing
 * anywhere useful. Centralising the guard here means a new call site cannot
 * reintroduce that asymmetry by forgetting a `try`.
 */
export async function getCurrentCoordsSafely(
  accuracy: Location.Accuracy,
): Promise<Coords | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return null;

    const position = await Location.getCurrentPositionAsync({ accuracy });
    const { latitude, longitude } = position?.coords ?? {};
    if (typeof latitude !== 'number' || typeof longitude !== 'number') return null;

    return { latitude, longitude };
  } catch {
    return null;
  }
}
