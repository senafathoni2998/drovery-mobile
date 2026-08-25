import type { ConfigContext, ExpoConfig } from 'expo/config';
import buildConfig from '../app.config';

// A minimal stand-in for what Expo hands the config function: the parsed
// app.json. Deliberately hand-built rather than importing app.json, so the
// test pins behaviour instead of mirroring whatever app.json currently says.
function ctx(overrides: Partial<ExpoConfig> = {}): ConfigContext {
  return {
    config: {
      name: 'drovery-mobile',
      slug: 'drovery-mobile',
      version: '1.0.0',
      android: { package: 'com.drovery.mobile', edgeToEdgeEnabled: true },
      ...overrides,
    } as ExpoConfig,
    projectRoot: '/tmp/drovery',
    staticConfigPath: null,
    packageJsonPath: null,
  } as unknown as ConfigContext;
}

const ENV_KEYS = [
  'ANDROID_VERSION_CODE',
  'ANDROID_VERSION_NAME',
  'GOOGLE_MAPS_API_KEY',
  'GOOGLE_SERVICES_JSON_PATH',
  'EAS_PROJECT_ID',
] as const;

beforeEach(() => {
  for (const k of ENV_KEYS) delete process.env[k];
});

describe('app display name', () => {
  it('is Drovery, overriding the slug-derived name from app.json', () => {
    expect(buildConfig(ctx()).name).toBe('Drovery');
  });

  it('keeps the slug unchanged so the Expo project identity is stable', () => {
    expect(buildConfig(ctx()).slug).toBe('drovery-mobile');
  });
});

describe('versionCode', () => {
  it('defaults to 1 when ANDROID_VERSION_CODE is unset', () => {
    expect(buildConfig(ctx()).android?.versionCode).toBe(1);
  });

  it('reads ANDROID_VERSION_CODE as a number, not a string', () => {
    process.env.ANDROID_VERSION_CODE = '42';
    expect(buildConfig(ctx()).android?.versionCode).toBe(42);
  });

  it('falls back to 1 when ANDROID_VERSION_CODE is not a positive integer', () => {
    process.env.ANDROID_VERSION_CODE = 'not-a-number';
    expect(buildConfig(ctx()).android?.versionCode).toBe(1);
  });
});

describe('versionName', () => {
  it('uses app.json version when ANDROID_VERSION_NAME is unset', () => {
    expect(buildConfig(ctx()).version).toBe('1.0.0');
  });

  it('prefers ANDROID_VERSION_NAME when set', () => {
    process.env.ANDROID_VERSION_NAME = '1.4.2';
    expect(buildConfig(ctx()).version).toBe('1.4.2');
  });
});

describe('Google Maps key gating', () => {
  it('omits android.config entirely when GOOGLE_MAPS_API_KEY is unset', () => {
    const cfg = buildConfig(ctx());
    // Absence, not emptiness: an empty string would still reach the manifest.
    expect(cfg.android).not.toHaveProperty('config');
  });

  it('sets the key when GOOGLE_MAPS_API_KEY is present', () => {
    process.env.GOOGLE_MAPS_API_KEY = 'AIza-test-key';
    expect(buildConfig(ctx()).android?.config?.googleMaps?.apiKey).toBe('AIza-test-key');
  });

  it('drops a googleMaps block inherited from app.json when the env var is unset', () => {
    const inherited = ctx({
      android: {
        package: 'com.drovery.mobile',
        config: { googleMaps: { apiKey: 'YOUR_GOOGLE_MAPS_API_KEY' } },
      },
    } as Partial<ExpoConfig>);
    expect(buildConfig(inherited).android?.config?.googleMaps).toBeUndefined();
  });
});

describe('Firebase gating', () => {
  it('omits googleServicesFile when GOOGLE_SERVICES_JSON_PATH is unset', () => {
    expect(buildConfig(ctx()).android).not.toHaveProperty('googleServicesFile');
  });

  it('sets googleServicesFile when the path is provided', () => {
    process.env.GOOGLE_SERVICES_JSON_PATH = './google-services.json';
    expect(buildConfig(ctx()).android?.googleServicesFile).toBe('./google-services.json');
  });
});

describe('EAS project id gating', () => {
  it('omits extra.eas when EAS_PROJECT_ID is unset', () => {
    expect(buildConfig(ctx()).extra?.eas).toBeUndefined();
  });

  it('sets extra.eas.projectId when provided', () => {
    process.env.EAS_PROJECT_ID = 'abc-123';
    expect(buildConfig(ctx()).extra?.eas?.projectId).toBe('abc-123');
  });
});
