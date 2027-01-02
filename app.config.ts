import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Build-time configuration overlay.
 *
 * app.json stays the source of truth for everything static. This file layers on
 * the handful of values CI must inject: the version code, and credentials the
 * repository does not own.
 *
 * Absent credentials are OMITTED, never set to a placeholder or an empty string.
 * That is deliberate and load-bearing:
 *   - @expo/config-plugins .../GoogleMapsApiKey.js:31 removes the
 *     com.google.android.geo.API_KEY meta-data when the key is null. A
 *     placeholder string would instead be written into the manifest and fail
 *     authentication at runtime in a way that is very hard to diagnose.
 *   - .../GoogleServices.js:112 skips the Google Services Gradle plugin when
 *     googleServicesFile is absent, so the build succeeds without Firebase.
 */

/** A positive number from the environment, or the fallback. */
function positiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const mapsApiKey = process.env.GOOGLE_MAPS_API_KEY;
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON_PATH;
  const easProjectId = process.env.EAS_PROJECT_ID;

  // Rebuild the android block from scratch rather than spreading app.json's,
  // so a stale googleMaps entry there can never leak into a release build.
  const { config: inheritedAndroidConfig, ...androidRest } = config.android ?? {};
  const { googleMaps: _dropped, ...otherAndroidConfig } = inheritedAndroidConfig ?? {};

  const android: NonNullable<ExpoConfig['android']> = {
    ...androidRest,
    versionCode: positiveInt(process.env.ANDROID_VERSION_CODE, 1),
  };

  const androidConfig = mapsApiKey
    ? { ...otherAndroidConfig, googleMaps: { apiKey: mapsApiKey } }
    : otherAndroidConfig;
  if (Object.keys(androidConfig).length > 0) {
    android.config = androidConfig;
  }

  if (googleServicesFile) {
    android.googleServicesFile = googleServicesFile;
  }

  return {
    ...config,
    name: 'Drovery',
    slug: config.slug ?? 'drovery-mobile',
    version: process.env.ANDROID_VERSION_NAME || config.version || '1.0.0',
    android,
    extra: {
      ...config.extra,
      // Android closes an app that draws a map without a key, so the app has to know.
      hasMapsKey: !!mapsApiKey,
      ...(easProjectId ? { eas: { projectId: easProjectId } } : {}),
    },
  } as ExpoConfig;
};
