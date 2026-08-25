# Android Production Release Pipeline — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a signed, Play-Store-ready Android App Bundle for Drovery Mobile, built by GitHub Actions against the production backend, with a complete first-party asset set and store listing kit.

**Architecture:** A dynamic `app.config.ts` overlays build-time environment values onto the static `app.json`. An Expo config plugin injects a release signing config into the Gradle project that `expo prebuild` regenerates on every run, so nothing under `/android` is ever committed. Three GitHub Actions workflows split the concerns: quality gate, release build + optional Play submission, and GitHub Pages for the legal documents.

**Tech Stack:** Expo SDK 54.0.33 · React Native 0.81.5 · TypeScript 5.9.2 · Jest 29 (`jest-expo`) · `@expo/config-plugins` 54.0.4 · Gradle / AGP via Expo prebuild · GitHub Actions · pycairo (asset generation)

**Spec:** `docs/superpowers/specs/2026-08-25-android-production-release-design.md`

## Global Constraints

Every task's requirements implicitly include this section. Exact values, copied from the spec:

- Android application ID: `com.drovery.mobile`
- App display name (launcher + `expo.name`): `Drovery`
- Production API base URL: `https://droverybackend.senafathoni.dev/api/v1` — includes the `/api/v1` prefix
- Brand gradient: `#14B8A6` → `#06B6D4`. Primary solid: `#0D9488`. Source of truth: `styles/common.ts`
- CI toolchain, pinned explicitly, never inherited from runner defaults: **Node 20**, **JDK 17 (Temurin)**
- `versionCode` comes from `ANDROID_VERSION_CODE`, set to `github.run_number` in CI, default `1`
- Upload keystore: RSA 2048, 10000 days validity
- Adaptive icon foreground content must fit the centre **61%** safe zone
- **Never commit:** `*.jks`, `*.keystore`, any Play service-account JSON, any keystore password
- GitHub Pages base URL: `https://senafathoni2998.github.io/drovery-mobile/`
- Absent credentials must be **omitted from the config object**, never set to a placeholder string or empty string. Verified: `@expo/config-plugins/build/android/GoogleMapsApiKey.js:31` removes the manifest meta-data when the key is null; `GoogleServices.js:112` skips the Gradle plugin when `googleServicesFile` is absent.
- Work happens on branch `feat/android-production-release`, already created.

## File Structure

**New files**

| Path | Responsibility |
| --- | --- |
| `app.config.ts` | Overlay build-time env onto `app.json`. Pure function, no side effects. |
| `plugins/withAndroidSigning.js` | Expo config plugin: inject a release signing config into `android/app/build.gradle`. Exports the pure transform for testing. |
| `scripts/generate-keystore.sh` | `keytool` wrapper producing the upload keystore outside the repo tree. |
| `scripts/generate-assets.py` | pycairo renderer: every icon, splash, and store graphic from one vector definition. |
| `scripts/capture-screenshots.sh` | Drive an emulator and capture the eight store screenshots. |
| `scripts/build-legal-html.mjs` | Render `docs/*.html` from the in-app legal content module. |
| `features/profile/screens/TermsPrivacyScreen/content.ts` | Single source of truth for Terms and Privacy copy, consumed by the screen **and** the website generator. |
| `.github/workflows/ci.yml` | Lint, typecheck, test on PR and push. |
| `.github/workflows/android-release.yml` | Build the signed AAB; optionally submit to Play. |
| `.github/workflows/pages.yml` | Publish `docs/` to GitHub Pages. |
| `docs/RELEASE.md` | Release runbook and credential-enablement guide. |
| `docs/privacy-policy.html`, `docs/terms.html`, `docs/index.html` | Generated legal pages. |
| `store/listing/*.txt`, `store/listing/data-safety.md` | Play listing copy. |
| `store/icon-512.png`, `store/feature-graphic.png`, `store/screenshots/01..08.png` | Play listing graphics. |
| `assets/images/notification-icon.png` | Status-bar silhouette. |
| `__tests__/app.config.test.ts`, `__tests__/plugins/withAndroidSigning.test.js` | Tests for the two pieces of real logic. |
| `__tests__/fixtures/app-build.gradle.txt` | Real prebuilt Gradle file, captured in Task 4. |

**Modified:** `app.json` · `config/env.ts` · `__tests__/config/env.test.ts` · `features/profile/screens/TermsPrivacyScreen/TermsPrivacyScreen.tsx` · `package.json` · `.gitignore` · `README.md`

**Deleted:** `.github/workflows/android-build.yml` · `eas.json` · `PLAY-AUTO-SUBMIT-TODO.md` · `assets/images/react-logo.png` · `assets/images/react-logo@2x.png` · `assets/images/react-logo@3x.png` · `assets/images/partial-react-logo.png`

---

### Task 1: Dynamic app config

Introduces `app.config.ts`. This is the only place build-time environment reaches the native project, so it is written test-first.

**Files:**
- Create: `app.config.ts`
- Create: `__tests__/app.config.test.ts`
- Modify: `app.json`

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces: `app.config.ts` default export `(ctx: ConfigContext) => ExpoConfig`. Reads env vars `ANDROID_VERSION_CODE`, `ANDROID_VERSION_NAME`, `GOOGLE_MAPS_API_KEY`, `GOOGLE_SERVICES_JSON_PATH`, `EAS_PROJECT_ID`. Task 7 sets all of these in CI.

- [ ] **Step 1: Write the failing test**

Create `__tests__/app.config.test.ts`:

```ts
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
```

- [ ] **Step 2: Run the test and confirm it fails**

Run: `npx jest __tests__/app.config.test.ts`
Expected: FAIL — `Cannot find module '../app.config'`.

- [ ] **Step 3: Write `app.config.ts`**

```ts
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

/** Parse a positive integer from the environment, or fall back. */
function positiveIntFromEnv(name: string, fallback: number): number {
  const raw = process.env[name];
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
    versionCode: positiveIntFromEnv('ANDROID_VERSION_CODE', 1),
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
      ...(easProjectId ? { eas: { projectId: easProjectId } } : {}),
    },
  } as ExpoConfig;
};
```

- [ ] **Step 4: Run the test and confirm it passes**

Run: `npx jest __tests__/app.config.test.ts`
Expected: PASS, 14 tests.

- [ ] **Step 5: Clean `app.json`**

Three edits, all in `app.json`:

1. `"name": "drovery-mobile"` → `"name": "Drovery"` (so a reader of `app.json` alone sees the truth; `app.config.ts` enforces it).
2. Delete the entire `android.config` block — the `googleMaps.apiKey` placeholder:

```json
      "config": {
        "googleMaps": {
          "apiKey": "YOUR_GOOGLE_MAPS_API_KEY"
        }
      }
```

Remember to remove the trailing comma left on the preceding `"predictiveBackGestureEnabled": false` line.

3. Add the notification icon to the `expo-notifications` plugin entry. The asset is produced in Task 3; referencing it now would break `prebuild` until then, so this step is **deferred to Task 3**. Do not add it here.

- [ ] **Step 6: Verify the whole suite still passes**

Run: `npx jest`
Expected: PASS. `__tests__/config/env.test.ts` still passes — Task 1 does not touch `config/env.ts`.

- [ ] **Step 7: Commit**

```bash
git add app.config.ts __tests__/app.config.test.ts app.json
git commit -m "feat(config): overlay build-time env onto app.json

Adds app.config.ts so CI can inject versionCode, Maps key, Firebase
config, and the EAS project id. Absent credentials are omitted rather
than placeholdered, which is what the Expo config plugins expect.

Removes the YOUR_GOOGLE_MAPS_API_KEY placeholder: a literal string in
the manifest fails authentication at runtime, whereas an absent key
makes the plugin drop the meta-data cleanly."
```

---

### Task 2: Production API default

`config/env.ts` falls back to `http://192.168.1.7:3000/api/v1`. A release build made without environment variables would compile a LAN address that resolves nowhere on a user's phone — a runtime failure where a build-time default would do.

**Files:**
- Modify: `config/env.ts:20-24`
- Modify: `__tests__/config/env.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `ENV.API_URL` resolution order — `EXPO_PUBLIC_API_URL` → (`__DEV__` ? LAN default : production default). `ENV`'s exported shape is unchanged, so no consumer needs touching.

- [ ] **Step 1: Write the failing tests**

Add to `__tests__/config/env.test.ts`. First extend the header constants:

```ts
const DEFAULT_LAN_IP = '192.168.1.7';
const DEFAULT_API_URL = `http://${DEFAULT_LAN_IP}:3000/api/v1`;
const PRODUCTION_API_URL = 'https://droverybackend.senafathoni.dev/api/v1';
```

Then extend `beforeEach` to restore the dev flag, and add a new describe block:

```ts
// jest-expo sets __DEV__ = true. Tests that need the production branch flip it
// and put it back, so ordering between test files cannot matter.
const ORIGINAL_DEV = (global as any).__DEV__;

afterEach(() => {
  (global as any).__DEV__ = ORIGINAL_DEV;
});

describe('ENV.API_URL production default', () => {
  it('falls back to the hosted backend in a release build', () => {
    (global as any).__DEV__ = false;
    const ENV = loadEnv();
    expect(ENV.API_URL).toBe(PRODUCTION_API_URL);
  });

  it('never falls back to a LAN address in a release build', () => {
    (global as any).__DEV__ = false;
    const ENV = loadEnv();
    expect(ENV.API_URL).not.toContain(DEFAULT_LAN_IP);
  });

  it('lets an explicit EXPO_PUBLIC_API_URL win in a release build', () => {
    (global as any).__DEV__ = false;
    process.env.EXPO_PUBLIC_API_URL = 'https://staging.example.com/api/v1';
    const ENV = loadEnv();
    expect(ENV.API_URL).toBe('https://staging.example.com/api/v1');
  });

  it('still uses the LAN default in development', () => {
    (global as any).__DEV__ = true;
    const ENV = loadEnv();
    expect(ENV.API_URL).toBe(DEFAULT_API_URL);
  });
});
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `npx jest __tests__/config/env.test.ts`
Expected: FAIL — the two production tests get `http://192.168.1.7:3000/api/v1` instead of the hosted URL.

- [ ] **Step 3: Change the default in `config/env.ts`**

Replace lines 20–24 (the `LAN_IP` / `DEFAULT_API_URL` constants) with:

```ts
// Your dev machine's LAN IP — the development fallback when EXPO_PUBLIC_API_URL is unset.
const LAN_IP = '192.168.1.7';
const DEV_API_URL = `http://${LAN_IP}:3000/api/v1`;

// The hosted backend. This is the fallback in a release build: a bundle that
// shipped with the LAN address would fail on every device, and failing at
// build time is not an option because EXPO_PUBLIC_* vars are optional.
const PRODUCTION_API_URL = 'https://droverybackend.senafathoni.dev/api/v1';

const DEFAULT_API_URL = __DEV__ ? DEV_API_URL : PRODUCTION_API_URL;
```

The `ENV` object below is unchanged — it already reads `process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_URL`.

`__DEV__` is a React Native global. If `npm run typecheck` reports `Cannot find name '__DEV__'`, add this line above the constants rather than reaching for `any`:

```ts
declare const __DEV__: boolean;
```

- [ ] **Step 4: Run the tests and confirm they pass**

Run: `npx jest __tests__/config/env.test.ts`
Expected: PASS, all 12 tests including the 4 new ones.

- [ ] **Step 5: Update the documentation table in `config/env.ts`**

The header comment block ends with a list of how to point the app at a backend. Add one line after the `iOS simulator / web` entry:

```
//   - Release build:             https://droverybackend.senafathoni.dev/api/v1 (automatic)
```

- [ ] **Step 6: Run the full suite**

Run: `npx jest`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add config/env.ts __tests__/config/env.test.ts
git commit -m "fix(env): default release builds to the hosted backend

A release bundle built without EXPO_PUBLIC_API_URL compiled in the LAN
address 192.168.1.7, which resolves nowhere on a user's device. The
fallback is now conditional on __DEV__: development keeps the LAN
default, production points at droverybackend.senafathoni.dev."
```

---

### Task 3: Brand assets

Replaces every Expo template image with the approved drone-and-package mark, rendered from one vector definition so the whole set stays consistent and reproducible.

**Files:**
- Create: `scripts/generate-assets.py`
- Overwrite: `assets/images/icon.png`, `android-icon-foreground.png`, `android-icon-background.png`, `android-icon-monochrome.png`, `splash-icon.png`, `favicon.png`
- Create: `assets/images/notification-icon.png`
- Delete: `assets/images/react-logo.png`, `react-logo@2x.png`, `react-logo@3x.png`, `partial-react-logo.png`
- Modify: `app.json` (notification icon), `package.json` (script)

**Interfaces:**
- Consumes: brand colours from `styles/common.ts` — gradient `#14B8A6` → `#06B6D4`, primary `#0D9488`.
- Produces: `draw_mark(cr, size, extent, color)` inside the script. Task 9 imports this module to render the store graphics, so its signature is fixed here.

**Prerequisite:** `python3 -c "import cairo"` must succeed. It does on this machine (pycairo present, `cairosvg` and `numpy` are not needed).

- [ ] **Step 1: Write the asset generator**

Create `scripts/generate-assets.py`:

```python
#!/usr/bin/env python3
"""Render every Drovery brand asset from one vector definition.

Deterministic: same input, same bytes. Outputs are committed, so no build
step depends on Python being installed.

Run: python3 scripts/generate-assets.py
"""
import cairo, math, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMAGES = os.path.join(ROOT, "assets", "images")

# Brand palette — mirrors styles/common.ts colors.gradient.primary
TEAL = (0x14 / 255, 0xB8 / 255, 0xA6 / 255)
CYAN = (0x06 / 255, 0xB6 / 255, 0xD4 / 255)

# ── Mark geometry, in an arbitrary design space centred on the origin ────────
# A side-view drone carrying a package. Stroke weights were set by the 48 px
# legibility test: anything thinner disappears at launcher size.
ROTOR_CENTRES = (-110, 110)
ROTOR_Y, ROTOR_HALF, ROTOR_W = -118, 48, 28
MAST_W, MAST_TOP, MAST_BOTTOM = 20, -118, -58
FUSELAGE = (-134, -58, 268, 46, 23)          # x, y, w, h, radius
TETHER_W, TETHER_TOP, TETHER_BOTTOM = 16, -12, 22
PACKAGE = (-74, 22, 148, 124, 24)            # x, y, w, h, radius
SEAM_W = 14

# Bounding box including stroke caps, computed once so every output can be
# fitted precisely rather than eyeballed.
_cap = max(ROTOR_W, MAST_W, TETHER_W) / 2
BBOX_X = max(abs(ROTOR_CENTRES[0]) + ROTOR_HALF + _cap, abs(FUSELAGE[0]))
BBOX_TOP = ROTOR_Y - _cap
BBOX_BOTTOM = PACKAGE[1] + PACKAGE[3]
BBOX_CY = (BBOX_TOP + BBOX_BOTTOM) / 2
BBOX_HALF_H = (BBOX_BOTTOM - BBOX_TOP) / 2
BBOX_RADIUS = math.hypot(BBOX_X, BBOX_HALF_H)   # half-diagonal, for circle fits


def rrect(cr, x, y, w, h, r):
    cr.new_sub_path()
    cr.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    cr.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    cr.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    cr.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
    cr.close_path()


def draw_mark(cr, size, extent=0.72, color=(1, 1, 1), seam_color=None, fit="width"):
    """Draw the mark centred in a `size` x `size` canvas.

    fit="width"  -> the bounding box WIDTH occupies `extent` of the canvas.
    fit="circle" -> the bounding box fits inside a centred circle whose
                    DIAMETER is `extent` of the canvas. Use 0.61 for the
                    Android adaptive-icon safe zone, which guarantees no
                    clipping under any launcher mask.
    seam_color   -> colour of the package seam; None punches nothing.
    """
    scale = (extent * size / (2 * BBOX_X)) if fit == "width" \
        else (extent * size / 2) / BBOX_RADIUS

    cr.save()
    cr.translate(size / 2, size / 2)
    cr.scale(scale, scale)
    cr.translate(0, -BBOX_CY)

    cr.set_source_rgb(*color)
    cr.set_line_cap(cairo.LINE_CAP_ROUND)

    cr.set_line_width(ROTOR_W)
    for dx in ROTOR_CENTRES:
        cr.move_to(dx - ROTOR_HALF, ROTOR_Y)
        cr.line_to(dx + ROTOR_HALF, ROTOR_Y)
    cr.stroke()

    cr.set_line_width(MAST_W)
    for dx in ROTOR_CENTRES:
        cr.move_to(dx, MAST_TOP)
        cr.line_to(dx, MAST_BOTTOM)
    cr.stroke()

    rrect(cr, *FUSELAGE)
    cr.fill()

    cr.set_line_width(TETHER_W)
    cr.move_to(0, TETHER_TOP)
    cr.line_to(0, TETHER_BOTTOM)
    cr.stroke()

    rrect(cr, *PACKAGE)
    cr.fill()

    if seam_color is not None:
        px, py, pw, ph, _ = PACKAGE
        cr.set_source_rgb(*seam_color)
        cr.set_line_width(SEAM_W)
        cr.set_line_cap(cairo.LINE_CAP_BUTT)
        cr.move_to(px, py + ph * 0.32)
        cr.line_to(px + pw, py + ph * 0.32)
        cr.stroke()
        cr.move_to(0, py)
        cr.line_to(0, py + ph * 0.32)
        cr.stroke()

    cr.restore()


def gradient_fill(cr, size):
    g = cairo.LinearGradient(0, 0, size, size)
    g.add_color_stop_rgb(0, *TEAL)
    g.add_color_stop_rgb(1, *CYAN)
    cr.set_source(g)
    cr.paint()


def surface(size):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, size, size)
    return s, cairo.Context(s)


def write(surf, *parts):
    path = os.path.join(*parts)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    surf.write_to_png(path)
    print("wrote", os.path.relpath(path, ROOT))


def main():
    # icon.png — full-bleed gradient, seam punched in teal. Used by iOS and as
    # the Play listing icon source.
    s, cr = surface(1024)
    gradient_fill(cr, 1024)
    draw_mark(cr, 1024, extent=0.72, seam_color=TEAL, fit="width")
    write(s, IMAGES, "icon.png")

    # Adaptive icon foreground — fitted to the 61% safe zone so no launcher
    # mask can clip a rotor tip. Transparent: the background layer sits behind.
    s, cr = surface(512)
    draw_mark(cr, 512, extent=0.61, fit="circle")
    write(s, IMAGES, "android-icon-foreground.png")

    # Adaptive icon background — gradient only, no mark.
    s, cr = surface(512)
    gradient_fill(cr, 512)
    write(s, IMAGES, "android-icon-background.png")

    # Monochrome layer for Android themed icons: silhouette only, no seam.
    # The system recolours it, so the fill colour is irrelevant; alpha is not.
    s, cr = surface(432)
    draw_mark(cr, 432, extent=0.61, fit="circle")
    write(s, IMAGES, "android-icon-monochrome.png")

    # Splash — mark on transparent. app.json renders it at imageWidth 200 over
    # a white (light) / black (dark) background.
    s, cr = surface(1024)
    draw_mark(cr, 1024, extent=0.80, color=TEAL, fit="width")
    write(s, IMAGES, "splash-icon.png")

    # Status-bar notification icon. Android discards colour and keeps ALPHA
    # only, so this MUST be a transparent silhouette. Without it the launcher
    # icon is used and renders as a solid white square.
    s, cr = surface(96)
    draw_mark(cr, 96, extent=0.86, fit="width")
    write(s, IMAGES, "notification-icon.png")

    # Web favicon.
    s, cr = surface(48)
    gradient_fill(cr, 48)
    draw_mark(cr, 48, extent=0.78, fit="width")
    write(s, IMAGES, "favicon.png")


if __name__ == "__main__":
    main()
```

- [ ] **Step 2: Run it**

Run: `python3 scripts/generate-assets.py`
Expected: seven `wrote assets/images/...` lines, no traceback.

- [ ] **Step 3: Verify the output dimensions**

Run:

```bash
for f in icon:1024 android-icon-foreground:512 android-icon-background:512 \
         android-icon-monochrome:432 splash-icon:1024 notification-icon:96 favicon:48; do
  name="${f%%:*}"; want="${f##*:}"
  got=$(identify -format '%wx%h' "assets/images/$name.png")
  [ "$got" = "${want}x${want}" ] && echo "ok   $name $got" || echo "FAIL $name got $got want ${want}x${want}"
done
```

Expected: seven `ok` lines and no `FAIL`.

Then confirm the notification icon really is transparent — this is the failure mode that produces a white square on device:

```bash
identify -format '%[channels]\n' assets/images/notification-icon.png
```

Expected: `srgba` (an alpha channel is present). If it prints `srgb`, the icon is opaque and wrong.

- [ ] **Step 4: Look at the result**

Open `assets/images/icon.png` and `assets/images/android-icon-foreground.png` and confirm the mark reads as a drone carrying a package, is centred, and is not clipped. This is a judgement step — if it looks wrong, adjust the geometry constants at the top of the script and re-run rather than accepting it.

- [ ] **Step 5: Delete the template images**

```bash
git rm assets/images/react-logo.png assets/images/react-logo@2x.png \
       assets/images/react-logo@3x.png assets/images/partial-react-logo.png
```

Confirm nothing referenced them:

```bash
grep -rn "react-logo\|partial-react" app features services contexts styles utils app.json 2>/dev/null || echo "no references — safe"
```

Expected: `no references — safe`. If anything matches, fix that reference before continuing.

- [ ] **Step 6: Wire the notification icon into `app.json`**

This is the step deferred from Task 1. In the `expo-notifications` plugin entry, add the `icon` key:

```json
      [
        "expo-notifications",
        {
          "icon": "./assets/images/notification-icon.png",
          "color": "#0D9488"
        }
      ],
```

The plugin accepts `icon` — confirmed at `node_modules/expo-notifications/plugin/build/withNotifications.d.ts:9`.

- [ ] **Step 7: Add an npm script**

In `package.json`, under `scripts`, add:

```json
    "assets": "python3 scripts/generate-assets.py",
```

- [ ] **Step 8: Run the test suite**

Run: `npx jest`
Expected: PASS. No test reads these images, but this catches an accidental `app.json` syntax error from Step 6.

- [ ] **Step 9: Commit**

```bash
git add scripts/generate-assets.py assets/images app.json package.json
git commit -m "feat(assets): replace the Expo template icons with Drovery branding

Every icon, the splash mark, and the favicon now render from one vector
definition in scripts/generate-assets.py, so the set cannot drift.

Adds the notification icon, which was missing. Android keeps only the
alpha channel of the status-bar icon; with no dedicated transparent
asset it falls back to the launcher icon and draws a white square."
```

---

### Task 4: Android release signing plugin

`/android` is gitignored and regenerated by `expo prebuild` on every build, so `app/build.gradle` cannot be edited by hand or committed. A config plugin rewrites it during prebuild instead.

**Files:**
- Create: `plugins/withAndroidSigning.js`
- Create: `__tests__/plugins/withAndroidSigning.test.js`
- Create: `__tests__/fixtures/app-build.gradle.txt`
- Modify: `app.json` (register the plugin)

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces: `plugins/withAndroidSigning.js` exporting the plugin as `module.exports`, plus `module.exports.addReleaseSigningConfig(buildGradle: string) => string` and `module.exports.MARKER: string`. Tasks 5 and 7 rely on the four Gradle properties it reads: `DROVERY_KEYSTORE_FILE`, `DROVERY_KEYSTORE_PASSWORD`, `DROVERY_KEY_ALIAS`, `DROVERY_KEY_PASSWORD`.

- [ ] **Step 1: Capture the real Gradle file as a fixture**

The Expo template is downloaded at prebuild time and is not in `node_modules`, so the fixture must come from a real prebuild. This step needs network access.

```bash
npx expo prebuild --platform android --no-install --clean
mkdir -p __tests__/fixtures
cp android/app/build.gradle __tests__/fixtures/app-build.gradle.txt
```

Sanity-check the two anchors the transform depends on:

```bash
grep -n "signingConfigs {" __tests__/fixtures/app-build.gradle.txt
grep -n "signingConfig signingConfigs.debug" __tests__/fixtures/app-build.gradle.txt
```

Expected: one match each. **If either is missing the plugin design does not apply to this template version — stop and report rather than adapting the transform to guesswork.**

- [ ] **Step 2: Write the failing test**

Create `__tests__/plugins/withAndroidSigning.test.js`:

```js
const fs = require('fs');
const path = require('path');
const { addReleaseSigningConfig, MARKER } = require('../../plugins/withAndroidSigning');

const FIXTURE = fs.readFileSync(
  path.join(__dirname, '..', 'fixtures', 'app-build.gradle.txt'),
  'utf8',
);

describe('addReleaseSigningConfig', () => {
  it('adds a release signing config that reads Gradle properties', () => {
    const out = addReleaseSigningConfig(FIXTURE);
    expect(out).toContain(MARKER);
    expect(out).toContain("project.findProperty('DROVERY_KEYSTORE_FILE')");
    expect(out).toContain("project.findProperty('DROVERY_KEYSTORE_PASSWORD')");
    expect(out).toContain("project.findProperty('DROVERY_KEY_ALIAS')");
    expect(out).toContain("project.findProperty('DROVERY_KEY_PASSWORD')");
  });

  it('places the release config inside the signingConfigs block', () => {
    const out = addReleaseSigningConfig(FIXTURE);
    const signingIdx = out.indexOf('signingConfigs {');
    const markerIdx = out.indexOf(MARKER);
    const buildTypesIdx = out.indexOf('buildTypes {');
    expect(signingIdx).toBeGreaterThan(-1);
    expect(markerIdx).toBeGreaterThan(signingIdx);
    expect(markerIdx).toBeLessThan(buildTypesIdx);
  });

  it('switches the release build type to the release signing config', () => {
    const out = addReleaseSigningConfig(FIXTURE);
    expect(out).toContain(
      "signingConfig project.hasProperty('DROVERY_KEYSTORE_FILE') ? signingConfigs.release : signingConfigs.debug",
    );
  });

  it('leaves the debug build type signing untouched', () => {
    const out = addReleaseSigningConfig(FIXTURE);
    const debugBlock = out.slice(out.indexOf('buildTypes {'), out.indexOf('release {', out.indexOf('buildTypes {')));
    expect(debugBlock).toContain('signingConfigs.debug');
  });

  it('is idempotent — prebuild may run the mod more than once', () => {
    const once = addReleaseSigningConfig(FIXTURE);
    expect(addReleaseSigningConfig(once)).toBe(once);
  });

  it('throws when the signingConfigs anchor is missing', () => {
    expect(() => addReleaseSigningConfig('android {\n  buildTypes {}\n}')).toThrow(
      /signingConfigs/,
    );
  });

  it('throws when the release build type anchor is missing', () => {
    const noAnchor = 'android {\n  signingConfigs {\n    debug {}\n  }\n  buildTypes {\n    release {}\n  }\n}';
    expect(() => addReleaseSigningConfig(noAnchor)).toThrow(/release build type/);
  });
});
```

The two `throws` tests matter more than they look. If a future Expo version renames these anchors, a silent no-op would produce an **unsigned** bundle that fails at upload with a confusing error. Failing loudly during prebuild is the correct behaviour.

- [ ] **Step 3: Run the test and confirm it fails**

Run: `npx jest __tests__/plugins/withAndroidSigning.test.js`
Expected: FAIL — `Cannot find module '../../plugins/withAndroidSigning'`.

- [ ] **Step 4: Write the plugin**

Create `plugins/withAndroidSigning.js`:

```js
const { withAppBuildGradle } = require('@expo/config-plugins');

// Marks our injected block so re-running the mod is a no-op.
const MARKER = '// drovery:release-signing';

const RELEASE_SIGNING_CONFIG = `
        ${MARKER}
        release {
            storeFile file(project.findProperty('DROVERY_KEYSTORE_FILE') ?: 'upload.jks')
            storePassword project.findProperty('DROVERY_KEYSTORE_PASSWORD') ?: ''
            keyAlias project.findProperty('DROVERY_KEY_ALIAS') ?: ''
            keyPassword project.findProperty('DROVERY_KEY_PASSWORD') ?: ''
        }`;

// Selecting the config at evaluation time keeps local `assembleRelease` working
// with the debug key when no keystore is configured, while CI — which always
// sets the property — gets a properly signed artifact.
const RELEASE_SIGNING_SELECTOR =
  "signingConfig project.hasProperty('DROVERY_KEYSTORE_FILE') ? signingConfigs.release : signingConfigs.debug";

// Anchored on `buildTypes {` first so the `release {` we just inserted into
// `signingConfigs {` (which appears earlier in the file) cannot be matched.
const RELEASE_BUILD_TYPE =
  /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/;

/**
 * Inject a release signing config into android/app/build.gradle.
 * Pure and exported so it can be tested against a real prebuilt fixture.
 */
function addReleaseSigningConfig(buildGradle) {
  if (buildGradle.includes(MARKER)) return buildGradle;

  if (!/signingConfigs\s*\{/.test(buildGradle)) {
    throw new Error(
      'withAndroidSigning: no `signingConfigs {` block found in android/app/build.gradle. ' +
        'The Expo Android template has changed — update plugins/withAndroidSigning.js and ' +
        'refresh __tests__/fixtures/app-build.gradle.txt. Refusing to continue, because a ' +
        'silent no-op here produces an unsigned bundle.',
    );
  }

  let out = buildGradle.replace(
    /signingConfigs\s*\{/,
    (match) => `${match}\n${RELEASE_SIGNING_CONFIG}\n`,
  );

  if (!RELEASE_BUILD_TYPE.test(out)) {
    throw new Error(
      'withAndroidSigning: could not find `signingConfig signingConfigs.debug` inside the ' +
        'release build type. The Expo Android template has changed — update ' +
        'plugins/withAndroidSigning.js and refresh the test fixture.',
    );
  }

  return out.replace(RELEASE_BUILD_TYPE, `$1${RELEASE_SIGNING_SELECTOR}`);
}

const withAndroidSigning = (config) =>
  withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== 'groovy') {
      throw new Error(
        `withAndroidSigning: expected a Groovy build.gradle, got ${cfg.modResults.language}.`,
      );
    }
    cfg.modResults.contents = addReleaseSigningConfig(cfg.modResults.contents);
    return cfg;
  });

module.exports = withAndroidSigning;
module.exports.addReleaseSigningConfig = addReleaseSigningConfig;
module.exports.MARKER = MARKER;
```

- [ ] **Step 5: Run the test and confirm it passes**

Run: `npx jest __tests__/plugins/withAndroidSigning.test.js`
Expected: PASS, 7 tests.

- [ ] **Step 6: Register the plugin**

In `app.json`, append to the `plugins` array, after the `@stripe/stripe-react-native` entry:

```json
      "./plugins/withAndroidSigning"
```

- [ ] **Step 7: Prove the plugin actually runs during prebuild**

```bash
npx expo prebuild --platform android --no-install --clean
grep -n "drovery:release-signing" android/app/build.gradle
grep -n "DROVERY_KEYSTORE_FILE" android/app/build.gradle
```

Expected: the marker appears once, and `DROVERY_KEYSTORE_FILE` appears in both the signing config and the build-type selector. A unit test passing while the real prebuild does nothing is exactly the failure this step catches.

- [ ] **Step 8: Ignore the fixture's sibling build output**

Confirm `/android` is still ignored and the fixture is not:

```bash
git status --short
```

Expected: `android/` does not appear (already in `.gitignore`); `__tests__/fixtures/app-build.gradle.txt` appears as untracked.

- [ ] **Step 9: Run the full suite**

Run: `npx jest`
Expected: PASS.

- [ ] **Step 10: Commit**

```bash
git add plugins/withAndroidSigning.js __tests__/plugins/withAndroidSigning.test.js \
        __tests__/fixtures/app-build.gradle.txt app.json
git commit -m "feat(android): inject a release signing config during prebuild

/android is regenerated on every build, so build.gradle cannot be
committed. A config plugin adds the release signingConfig instead,
reading credentials from Gradle properties.

The transform throws rather than no-opping when the Expo template's
anchors are missing: a silent no-op would ship an unsigned bundle that
only fails at upload time."
```

---

### Task 5: Upload keystore and a locally proven signed build

Produces the signing key and proves the entire build path works on this machine **before** any of it is trusted to CI. Debugging Gradle through the Actions log is far slower than debugging it locally.

**Files:**
- Create: `scripts/generate-keystore.sh`
- Modify: `.gitignore`

**Interfaces:**
- Consumes: `plugins/withAndroidSigning.js` from Task 4 — specifically the four `DROVERY_*` Gradle properties.
- Produces: a keystore at `~/.drovery-keys/drovery-upload.jks` (outside the repo) and four secret values for Tasks 7 and 11.

- [ ] **Step 1: Write the keystore generator**

Create `scripts/generate-keystore.sh`:

```bash
#!/usr/bin/env bash
# Generate the Drovery Play upload keystore.
#
# Deliberately interactive: keytool takes passwords on the prompt, never on the
# command line, so they never appear in `ps` output or shell history.
#
# Run once, ever. Back the result up offline.
set -euo pipefail

OUT_DIR="${DROVERY_KEY_DIR:-$HOME/.drovery-keys}"
KEYSTORE="$OUT_DIR/drovery-upload.jks"
ALIAS="${DROVERY_KEY_ALIAS:-drovery-upload}"
DNAME="CN=Drovery, OU=Mobile, O=Drovery, L=Jakarta, ST=DKI Jakarta, C=ID"

if [[ -f "$KEYSTORE" ]]; then
  echo "Refusing to overwrite the existing keystore at:" >&2
  echo "  $KEYSTORE" >&2
  echo "Replacing an upload key makes Play reject every future build." >&2
  exit 1
fi

mkdir -p "$OUT_DIR"
chmod 700 "$OUT_DIR"

echo "Creating the Drovery upload key (RSA 2048, 10000 days)."
echo "You will be asked for a keystore password, then to confirm it."
echo

keytool -genkeypair -v \
  -keystore "$KEYSTORE" \
  -alias "$ALIAS" \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -dname "$DNAME"

chmod 600 "$KEYSTORE"

cat <<INFO

Done.

  Keystore : $KEYSTORE
  Alias    : $ALIAS

Next:

  1. Back this file up somewhere offline. It is not in the repository and
     cannot be regenerated. Losing it is recoverable only by contacting Play
     support to reset the upload key.

  2. Print the SHA-256 fingerprint — you need it to restrict the Google Maps
     API key to this app:

       keytool -list -v -keystore "$KEYSTORE" -alias "$ALIAS" | grep 'SHA256:'

  3. Produce the value for the ANDROID_KEYSTORE_BASE64 GitHub secret:

       base64 -w0 "$KEYSTORE"

INFO
```

Make it executable:

```bash
chmod +x scripts/generate-keystore.sh
```

- [ ] **Step 2: Harden `.gitignore`**

`.gitignore` already has `*.jks`, `*.p12`, `*.key`. Add explicit entries for the other shapes this project can produce. Insert after the existing `*.mobileprovision` line:

```gitignore
*.keystore
google-services.json
google-play-service-account*.json
play-service-account*.json
```

Verify nothing sensitive is already tracked:

```bash
git ls-files | grep -iE '\.(jks|keystore|p12|pem)$|service-account|google-services' || echo "clean — nothing sensitive tracked"
```

Expected: `clean — nothing sensitive tracked`.

- [ ] **Step 3: Generate the keystore**

Run: `./scripts/generate-keystore.sh`

Enter a strong password at the prompt, twice. When keytool asks whether the key password should match the keystore password, accept — the plugin passes the same value for both.

Expected: `~/.drovery-keys/drovery-upload.jks` exists.

Verify:

```bash
keytool -list -keystore ~/.drovery-keys/drovery-upload.jks
```

Expected: one entry, alias `drovery-upload`, type `PrivateKeyEntry`.

- [ ] **Step 4: Build a signed release bundle locally**

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export ANDROID_VERSION_NAME=1.0.0
export ANDROID_VERSION_CODE=1
export EXPO_PUBLIC_AUTH_MODE=api
export EXPO_PUBLIC_API_URL=https://droverybackend.senafathoni.dev/api/v1

npx expo prebuild --platform android --no-install --clean

# ORG_GRADLE_PROJECT_<name> is how Gradle reads a project property from the
# environment. Passing -P on the command line would expose the password in
# process listings.
export ORG_GRADLE_PROJECT_DROVERY_KEYSTORE_FILE="$HOME/.drovery-keys/drovery-upload.jks"
read -rsp 'Keystore password: ' ORG_GRADLE_PROJECT_DROVERY_KEYSTORE_PASSWORD; echo
export ORG_GRADLE_PROJECT_DROVERY_KEYSTORE_PASSWORD
export ORG_GRADLE_PROJECT_DROVERY_KEY_ALIAS=drovery-upload
export ORG_GRADLE_PROJECT_DROVERY_KEY_PASSWORD="$ORG_GRADLE_PROJECT_DROVERY_KEYSTORE_PASSWORD"

cd android && ./gradlew bundleRelease --no-daemon && cd ..
```

Expected: `BUILD SUCCESSFUL`, and `android/app/build/outputs/bundle/release/app-release.aab` exists.

This step is slow the first time — Gradle downloads the Android toolchain. Ten to twenty minutes is normal.

- [ ] **Step 5: Verify the bundle is signed with YOUR key, not the debug key**

```bash
AAB=android/app/build/outputs/bundle/release/app-release.aab
ls -lh "$AAB"
keytool -printcert -jarfile "$AAB" | grep -E 'Owner|SHA256'
keytool -list -v -keystore ~/.drovery-keys/drovery-upload.jks -alias drovery-upload | grep 'SHA256:'
```

Expected: the `SHA256` fingerprint from the bundle **matches** the one from the keystore, and `Owner` reads `CN=Drovery, OU=Mobile, O=Drovery, ...`.

If `Owner` says `CN=Android Debug` the plugin did not take effect — go back to Task 4 Step 7 rather than proceeding.

- [ ] **Step 6: Verify the production URL is actually in the bundle**

The whole point of Task 2 is that the shipped bundle talks to production. Confirm it rather than assuming:

```bash
unzip -p android/app/build/outputs/bundle/release/app-release.aab \
  base/assets/index.android.bundle 2>/dev/null | strings | grep -o 'https://droverybackend[^"]*' | head -3
unzip -p android/app/build/outputs/bundle/release/app-release.aab \
  base/assets/index.android.bundle 2>/dev/null | strings | grep -c '192\.168\.1\.7' || true
```

Expected: the first command prints `https://droverybackend.senafathoni.dev/api/v1`. The second prints `0`.

If the LAN address appears, stop — the release build would ship pointing at a private network.

- [ ] **Step 7: Record the four secret values**

Print the base64 keystore. Do **not** paste it into a file inside the repo:

```bash
base64 -w0 ~/.drovery-keys/drovery-upload.jks
```

The four GitHub repository secrets to create later, in Task 11's runbook:

| Secret | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | output of the command above |
| `ANDROID_KEYSTORE_PASSWORD` | the password chosen in Step 3 |
| `ANDROID_KEY_ALIAS` | `drovery-upload` |
| `ANDROID_KEY_PASSWORD` | same as `ANDROID_KEYSTORE_PASSWORD` |

- [ ] **Step 8: Commit**

Only the script and the gitignore change. The keystore and the bundle are not in the repo, and `git status` must confirm that.

```bash
git status --short
git add scripts/generate-keystore.sh .gitignore
git commit -m "feat(android): add the upload keystore generator

keytool takes the password on the prompt rather than the command line so
it never reaches process listings or shell history. The keystore is
written to ~/.drovery-keys, outside the repository, and the script
refuses to overwrite an existing one."
```

---

### Task 6: Continuous integration

The repository has a Jest suite that runs nowhere. A release pipeline that builds untested code is worse than no pipeline.

**Files:**
- Create: `.github/workflows/ci.yml`
- Modify: `package.json`

**Interfaces:**
- Consumes: `npm test`, `npm run lint` from `package.json`.
- Produces: an `npm run typecheck` script that Task 7 does not use but a developer will.

- [ ] **Step 1: Add a typecheck script**

In `package.json`, under `scripts`, add:

```json
    "typecheck": "tsc --noEmit",
```

- [ ] **Step 2: Verify it passes on the current tree**

Run: `npm run typecheck`
Expected: no output, exit 0. If it reports errors, fix them now — a red CI gate on its first run teaches everyone to ignore it.

- [ ] **Step 3: Write the workflow**

Create `.github/workflows/ci.yml`:

```yaml
name: CI

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

# A newer push to the same ref supersedes the older run.
concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

jobs:
  quality:
    name: Lint, typecheck, test
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Typecheck
        run: npm run typecheck

      - name: Lint
        run: npm run lint

      - name: Test
        run: npm test -- --ci
```

- [ ] **Step 4: Verify each command locally, exactly as CI will run it**

```bash
npm run typecheck
npm run lint
npm test -- --ci
```

Expected: all three exit 0. `npm run lint` shells out to `expo lint`; if it tries to install ESLint interactively, replace the Lint step's `run:` with `npx eslint .` and re-verify.

- [ ] **Step 5: Commit**

```bash
git add .github/workflows/ci.yml package.json
git commit -m "ci: run lint, typecheck, and tests on every PR

The Jest suite existed but ran nowhere. Adds a typecheck script and
gates PRs and main on all three."
```

---

### Task 7: Release workflow

Builds the signed bundle and, when asked and able, submits it to Google Play. One workflow serves both rollout phases: the artifact is always produced, and submission is gated on a secret that does not exist yet.

**Files:**
- Create: `.github/workflows/android-release.yml`
- Delete: `.github/workflows/android-build.yml`, `eas.json`

**Interfaces:**
- Consumes: `app.config.ts` env vars (Task 1), `DROVERY_*` Gradle properties (Task 4), the four keystore secrets (Task 5), `store/listing/whatsnew/` (Task 9).
- Produces: workflow artifact `drovery-<versionName>-<versionCode>` containing `app-release.aab`.

**Constraint restated, because it is permanent:** `versionCode` comes from `github.run_number`, which is per-workflow-file. Renaming or recreating `android-release.yml` resets it to 1 and Play will reject the upload. Treat the filename as immutable.

- [ ] **Step 1: Write the workflow**

Create `.github/workflows/android-release.yml`:

```yaml
name: Android Release

# Builds a signed .aab and optionally publishes it to Google Play.
#
# Phase 1 (no Play app yet): run with submit=false, download the artifact, and
# upload it by hand in Play Console. Google requires one manual upload before
# the Play Developer API will accept anything for a new app.
#
# Phase 2: add the PLAY_SERVICE_ACCOUNT_JSON secret and run with submit=true.
# Nothing in this file changes between the two phases.
#
# See docs/RELEASE.md for the full runbook.

on:
  workflow_dispatch:
    inputs:
      track:
        description: 'Play track'
        type: choice
        options: [internal, alpha, beta, production]
        default: internal
      release_status:
        description: 'Play release status'
        type: choice
        options: [draft, completed]
        default: draft
      submit:
        description: 'Submit to Google Play (needs PLAY_SERVICE_ACCOUNT_JSON)'
        type: boolean
        default: false
  push:
    tags: ['v*']

permissions:
  contents: read

concurrency:
  group: android-release
  cancel-in-progress: false

env:
  # EXPO_PUBLIC_* values are inlined into the JS bundle by Metro, which runs
  # inside `gradlew bundleRelease`. They are public by definition, so they live
  # here rather than in secrets.
  EXPO_PUBLIC_AUTH_MODE: api
  EXPO_PUBLIC_API_URL: https://droverybackend.senafathoni.dev/api/v1
  EXPO_PUBLIC_API_TIMEOUT: '15000'
  EXPO_NO_TELEMETRY: '1'

jobs:
  build:
    name: Build signed AAB
    runs-on: ubuntu-latest
    outputs:
      version_name: ${{ steps.version.outputs.name }}
      version_code: ${{ steps.version.outputs.code }}
      artifact: ${{ steps.version.outputs.artifact }}
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm

      - name: Setup JDK
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'
          cache: gradle

      - name: Setup Android SDK
        uses: android-actions/setup-android@v3

      - name: Resolve version
        id: version
        run: |
          set -euo pipefail
          if [ "$GITHUB_REF_TYPE" = "tag" ]; then
            NAME="${GITHUB_REF_NAME#v}"
          else
            NAME="$(node -p "require('./app.json').expo.version")"
          fi
          CODE="$GITHUB_RUN_NUMBER"
          echo "name=$NAME"                        >> "$GITHUB_OUTPUT"
          echo "code=$CODE"                        >> "$GITHUB_OUTPUT"
          echo "artifact=drovery-$NAME-$CODE"      >> "$GITHUB_OUTPUT"
          echo "Building versionName=$NAME versionCode=$CODE"

      - name: Install dependencies
        run: npm ci

      - name: Test before releasing
        run: npm test -- --ci

      - name: Prebuild the Android project
        env:
          ANDROID_VERSION_NAME: ${{ steps.version.outputs.name }}
          ANDROID_VERSION_CODE: ${{ steps.version.outputs.code }}
          # Absent secrets arrive as empty strings; app.config.ts treats those
          # as unset and omits the fields entirely.
          GOOGLE_MAPS_API_KEY: ${{ secrets.GOOGLE_MAPS_API_KEY }}
          EAS_PROJECT_ID: ${{ secrets.EAS_PROJECT_ID }}
        run: npx expo prebuild --platform android --no-install --clean

      - name: Decode the upload keystore
        env:
          KEYSTORE_B64: ${{ secrets.ANDROID_KEYSTORE_BASE64 }}
        run: |
          set -euo pipefail
          if [ -z "$KEYSTORE_B64" ]; then
            echo "::error::ANDROID_KEYSTORE_BASE64 is not set. Refusing to produce an unsigned bundle. See docs/RELEASE.md."
            exit 1
          fi
          printf '%s' "$KEYSTORE_B64" | base64 -d > "$RUNNER_TEMP/upload.jks"
          test -s "$RUNNER_TEMP/upload.jks"

      - name: Build the release bundle
        working-directory: android
        env:
          ORG_GRADLE_PROJECT_DROVERY_KEYSTORE_FILE: ${{ runner.temp }}/upload.jks
          ORG_GRADLE_PROJECT_DROVERY_KEYSTORE_PASSWORD: ${{ secrets.ANDROID_KEYSTORE_PASSWORD }}
          ORG_GRADLE_PROJECT_DROVERY_KEY_ALIAS: ${{ secrets.ANDROID_KEY_ALIAS }}
          ORG_GRADLE_PROJECT_DROVERY_KEY_PASSWORD: ${{ secrets.ANDROID_KEY_PASSWORD }}
          EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY: ${{ secrets.STRIPE_PUBLISHABLE_KEY }}
        run: ./gradlew bundleRelease --no-daemon --stacktrace

      - name: Shred the keystore
        if: always()
        run: rm -f "$RUNNER_TEMP/upload.jks"

      - name: Verify the bundle is signed and points at production
        run: |
          set -euo pipefail
          AAB=android/app/build/outputs/bundle/release/app-release.aab
          test -f "$AAB"
          echo "--- signing certificate ---"
          keytool -printcert -jarfile "$AAB" | grep -E 'Owner|SHA256'
          if keytool -printcert -jarfile "$AAB" | grep -q 'CN=Android Debug'; then
            echo "::error::Bundle is debug-signed. The signing plugin did not take effect."
            exit 1
          fi
          echo "--- backend URL baked into the JS bundle ---"
          unzip -p "$AAB" base/assets/index.android.bundle \
            | strings | grep -o 'https://droverybackend[^"]*' | head -1
          if unzip -p "$AAB" base/assets/index.android.bundle | strings | grep -q '192\.168\.'; then
            echo "::error::A LAN address is compiled into the bundle."
            exit 1
          fi

      - name: Upload the bundle
        uses: actions/upload-artifact@v4
        with:
          name: ${{ steps.version.outputs.artifact }}
          path: android/app/build/outputs/bundle/release/app-release.aab
          if-no-files-found: error
          retention-days: 90

  submit:
    name: Submit to Google Play
    needs: build
    runs-on: ubuntu-latest
    if: >-
      (github.event_name == 'workflow_dispatch' && inputs.submit) ||
      github.event_name == 'push'
    env:
      # A tag push always goes to the internal track as a draft. Only an
      # explicit dispatch can target a wider track.
      TRACK: ${{ github.event_name == 'push' && 'internal' || inputs.track }}
      STATUS: ${{ github.event_name == 'push' && 'draft' || inputs.release_status }}
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Check for Play credentials
        id: guard
        env:
          SA: ${{ secrets.PLAY_SERVICE_ACCOUNT_JSON }}
        run: |
          set -euo pipefail
          if [ -n "$SA" ]; then
            echo "ready=true" >> "$GITHUB_OUTPUT"
          elif [ "${{ github.event_name }}" = "workflow_dispatch" ]; then
            echo "::error::submit was requested but PLAY_SERVICE_ACCOUNT_JSON is not set. Complete Phase 1 in docs/RELEASE.md first."
            exit 1
          else
            echo "::warning::PLAY_SERVICE_ACCOUNT_JSON is not set — the bundle was built but not submitted. Download it from this run's artifacts. See docs/RELEASE.md."
            echo "ready=false" >> "$GITHUB_OUTPUT"
          fi

      - name: Download the bundle
        if: steps.guard.outputs.ready == 'true'
        uses: actions/download-artifact@v4
        with:
          name: ${{ needs.build.outputs.artifact }}
          path: dist

      - name: Upload to Google Play
        if: steps.guard.outputs.ready == 'true'
        uses: r0adkll/upload-google-play@v1
        with:
          serviceAccountJsonPlainText: ${{ secrets.PLAY_SERVICE_ACCOUNT_JSON }}
          packageName: com.drovery.mobile
          releaseFiles: dist/app-release.aab
          track: ${{ env.TRACK }}
          status: ${{ env.STATUS }}
          whatsNewDirectory: store/listing/whatsnew
```

- [ ] **Step 2: Pin the third-party action to a commit SHA**

`r0adkll/upload-google-play` is not maintained by GitHub, and it receives the Play publishing credential. A moving `@v1` tag means an upstream compromise reaches this repository. Pin it:

```bash
# Look up the current v1 commit, then replace the ref in the workflow.
curl -s https://api.github.com/repos/r0adkll/upload-google-play/git/ref/tags/v1
```

Replace `uses: r0adkll/upload-google-play@v1` with `uses: r0adkll/upload-google-play@<sha>  # v1`.

Do the same check for `android-actions/setup-android@v3` if you want the same guarantee; the GitHub-owned `actions/*` are lower risk and may stay on tags.

- [ ] **Step 3: Validate the YAML parses**

```bash
python3 -c "import yaml,sys; [yaml.safe_load(open(f)) for f in sys.argv[1:]]; print('both workflows parse')" \
  .github/workflows/ci.yml .github/workflows/android-release.yml
```

Expected: `both workflows parse`. If `yaml` is missing, run `python3 -m pip install --user pyyaml` first.

- [ ] **Step 4: Remove the EAS path**

```bash
git rm .github/workflows/android-build.yml eas.json
```

Confirm nothing still references EAS as the build route:

```bash
grep -rn "eas build\|eas.json\|EXPO_TOKEN" --include='*.yml' --include='*.json' --include='*.md' . \
  --exclude-dir=node_modules --exclude-dir=.git || echo "no EAS references left"
```

Expected: matches only inside `README.md` and `PLAY-AUTO-SUBMIT-TODO.md`, both rewritten in Task 11. Nothing in `.github/`.

- [ ] **Step 5: Commit**

```bash
git add .github/workflows/android-release.yml
git commit -m "ci: build and publish the signed Android bundle

One workflow covers both rollout phases: the .aab is always uploaded as
an artifact, and submission is gated on PLAY_SERVICE_ACCOUNT_JSON, which
does not exist until the first manual Play upload is done.

Verifies before uploading that the bundle is not debug-signed and that
no LAN address was compiled into it.

Removes the EAS build workflow and eas.json — two signing paths is how
you end up with a bundle Play rejects.

NOTE: versionCode is github.run_number, which is per workflow FILE.
Renaming android-release.yml resets it and breaks Play uploads."
```

---

### Task 8: Legal pages, generated from the in-app copy

Play requires a publicly reachable privacy policy URL. The app **already ships** the full Terms and Privacy text (`TermsPrivacyScreen.tsx`, 309 lines) — so rather than writing a second copy for the website, both render from one source.

**Deviation from the spec, noted deliberately:** the spec said the in-app screen would link out to hosted URLs. Extracting a shared source and generating the site from it is strictly better — it removes the drift risk entirely instead of managing it — and it keeps the screen working offline. The generated HTML goes to `site/` (gitignored, built in CI) rather than `docs/`, so the planning documents under `docs/superpowers/` are not published to the public web.

**Files:**
- Create: `features/profile/screens/TermsPrivacyScreen/legal-content.json`
- Create: `features/profile/screens/TermsPrivacyScreen/content.ts`
- Modify: `features/profile/screens/TermsPrivacyScreen/TermsPrivacyScreen.tsx`
- Create: `scripts/build-legal-html.mjs`
- Create: `.github/workflows/pages.yml`
- Modify: `.gitignore`, `package.json`

**Interfaces:**
- Produces: `content.ts` exporting `LegalSection = { title: string; body: string }`, `TERMS_SECTIONS: LegalSection[]`, `PRIVACY_SECTIONS: LegalSection[]`, `LEGAL_META: { appName, effectiveDate, contactEmail, privacyEmail }`. Task 9's listing copy cites the same URLs.

`resolveJsonModule` is already `true` via `expo/tsconfig.base`, so the JSON import needs no config change.

- [ ] **Step 1: Extract the copy into JSON**

Create `features/profile/screens/TermsPrivacyScreen/legal-content.json`. Move the `TERMS_SECTIONS` and `PRIVACY_SECTIONS` arrays out of `TermsPrivacyScreen.tsx` verbatim, into this shape:

```json
{
  "meta": {
    "appName": "Drovery",
    "effectiveDate": "2026-08-25",
    "contactEmail": "support@drovery.com",
    "privacyEmail": "privacy@drovery.com"
  },
  "terms": [
    { "title": "1. Acceptance of Terms", "body": "…" }
  ],
  "privacy": [
    { "title": "Information We Collect", "body": "…" }
  ]
}
```

**While moving it, fix the wording.** The existing copy describes a courier platform — "connecting senders with couriers", "before a driver is assigned", "Driver location is shared with you". Drovery is a *drone* delivery app. A Play reviewer comparing the listing to the policy will notice. Replace "courier"/"driver" with "drone"/"drone operator" throughout, keeping every other clause identical. Do not rewrite the legal substance; only the vehicle noun.

- [ ] **Step 2: Add the typed accessor**

Create `features/profile/screens/TermsPrivacyScreen/content.ts`:

```ts
import data from './legal-content.json';

export type LegalSection = { title: string; body: string };

/**
 * Single source of truth for the legal copy. The screen renders it, and
 * scripts/build-legal-html.mjs renders the same JSON into the public site, so
 * the app and the published policy cannot drift apart.
 */
export const TERMS_SECTIONS: LegalSection[] = data.terms;
export const PRIVACY_SECTIONS: LegalSection[] = data.privacy;
export const LEGAL_META = data.meta;
```

- [ ] **Step 3: Point the screen at it**

In `TermsPrivacyScreen.tsx`, delete the two inline arrays and the `// ── Data ──` block that holds them, then add near the other imports:

```ts
import { PRIVACY_SECTIONS, TERMS_SECTIONS } from './content';
```

Nothing else in the component changes — the section objects have the same shape.

- [ ] **Step 4: Verify the screen still typechecks and renders**

```bash
npm run typecheck
npx jest
```

Expected: both pass. If a test snapshots this screen, its output must be unchanged except for the courier→drone wording.

- [ ] **Step 5: Write the site generator**

Create `scripts/build-legal-html.mjs`:

```js
#!/usr/bin/env node
// Render the public legal pages from the same JSON the app screen uses.
// Output: site/  (gitignored — built in CI immediately before deployment)
import { mkdir, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, 'site');
const data = JSON.parse(
  readFileSync(
    join(ROOT, 'features/profile/screens/TermsPrivacyScreen/legal-content.json'),
    'utf8',
  ),
);

const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const CSS = `
:root { color-scheme: light dark; --bg:#F8FAFC; --fg:#1E293B; --muted:#475569;
        --card:#fff; --border:#E2E8F0; --brand:#0D9488; }
@media (prefers-color-scheme: dark) {
  :root { --bg:#0B1220; --fg:#E2E8F0; --muted:#94A3B8; --card:#111C2E; --border:#1E293B; }
}
* { box-sizing: border-box; }
body { margin:0; background:var(--bg); color:var(--fg);
       font:16px/1.65 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; }
header { background:linear-gradient(135deg,#14B8A6,#06B6D4); color:#fff; padding:48px 24px; }
header .wrap { max-width:760px; margin:0 auto; }
h1 { margin:0 0 8px; font-size:32px; letter-spacing:-0.02em; }
header p { margin:0; opacity:.9; }
main { max-width:760px; margin:0 auto; padding:32px 24px 72px; }
section { background:var(--card); border:1px solid var(--border); border-radius:16px;
          padding:20px 24px; margin-bottom:16px; }
h2 { margin:0 0 8px; font-size:18px; color:var(--brand); }
p { margin:0; color:var(--muted); }
nav { margin-bottom:24px; display:flex; gap:16px; flex-wrap:wrap; }
nav a { color:var(--brand); text-decoration:none; font-weight:600; }
nav a:hover { text-decoration:underline; }
footer { max-width:760px; margin:0 auto; padding:0 24px 48px; color:var(--muted); font-size:14px; }
`;

function page({ title, subtitle, sections }) {
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} — ${esc(data.meta.appName)}</title>
<style>${CSS}</style>
</head><body>
<header><div class="wrap">
  <h1>${esc(title)}</h1>
  <p>${esc(subtitle)}</p>
</div></header>
<main>
  <nav>
    <a href="./index.html">Home</a>
    <a href="./privacy-policy.html">Privacy Policy</a>
    <a href="./terms.html">Terms of Service</a>
  </nav>
${sections
  .map((s) => `  <section><h2>${esc(s.title)}</h2><p>${esc(s.body)}</p></section>`)
  .join('\n')}
</main>
<footer>
  <p>Questions? ${esc(data.meta.contactEmail)} · Privacy requests: ${esc(data.meta.privacyEmail)}</p>
</footer>
</body></html>
`;
}

const effective = `Effective ${data.meta.effectiveDate}`;

await mkdir(OUT, { recursive: true });
await writeFile(join(OUT, 'privacy-policy.html'),
  page({ title: 'Privacy Policy', subtitle: effective, sections: data.privacy }));
await writeFile(join(OUT, 'terms.html'),
  page({ title: 'Terms of Service', subtitle: effective, sections: data.terms }));
await writeFile(join(OUT, 'index.html'),
  page({
    title: data.meta.appName,
    subtitle: 'Drone delivery — legal documents',
    sections: [
      { title: 'Privacy Policy', body: 'How Drovery collects, uses, and protects your data. See the link above.' },
      { title: 'Terms of Service', body: 'The terms governing your use of Drovery. See the link above.' },
    ],
  }));

console.log('wrote site/index.html, site/privacy-policy.html, site/terms.html');
```

- [ ] **Step 6: Build and inspect the output**

```bash
node scripts/build-legal-html.mjs
ls -l site/
```

Open `site/privacy-policy.html` in a browser. Confirm every section from the app appears, the wording says drone rather than courier, and the page is readable on a narrow window.

- [ ] **Step 7: Ignore the build output and add the script**

Add to `.gitignore`, after the `dist/` entry:

```gitignore
site/
```

Add to `package.json` scripts:

```json
    "legal:build": "node scripts/build-legal-html.mjs",
```

- [ ] **Step 8: Write the Pages workflow**

Create `.github/workflows/pages.yml`:

```yaml
name: Legal pages

# Publishes the privacy policy and terms to GitHub Pages. Play requires a
# publicly reachable privacy policy URL:
#   https://senafathoni2998.github.io/drovery-mobile/privacy-policy.html
#
# The HTML is generated from the same JSON the in-app screen renders, so the
# published policy and the app can never disagree.

on:
  push:
    branches: [main]
    paths:
      - 'features/profile/screens/TermsPrivacyScreen/legal-content.json'
      - 'scripts/build-legal-html.mjs'
      - '.github/workflows/pages.yml'
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - name: Generate the pages
        run: node scripts/build-legal-html.mjs
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: site
      - id: deployment
        uses: actions/deploy-pages@v4
```

- [ ] **Step 9: Validate the YAML**

```bash
python3 -c "import yaml; yaml.safe_load(open('.github/workflows/pages.yml')); print('parses')"
```

Expected: `parses`.

**Manual prerequisite for the owner:** GitHub Pages must be switched to the "GitHub Actions" source once, at Settings → Pages → Build and deployment → Source. This is recorded in Task 11's runbook.

- [ ] **Step 10: Commit**

```bash
git add features/profile/screens/TermsPrivacyScreen scripts/build-legal-html.mjs \
        .github/workflows/pages.yml .gitignore package.json
git commit -m "feat(legal): publish the policy from the app's own copy

The Terms and Privacy text lived inline in TermsPrivacyScreen. It moves
to legal-content.json, which the screen and the site generator both
read, so the published policy Play links to cannot drift from what the
app shows.

Also corrects the copy: it described couriers and drivers. Drovery is a
drone delivery app."
```

---

### Task 9: Store graphics and listing copy

**Files:**
- Modify: `scripts/generate-assets.py` (add store outputs)
- Create: `store/icon-512.png`, `store/feature-graphic.png`
- Create: `store/listing/title.txt`, `short-description.txt`, `full-description.txt`, `data-safety.md`
- Create: `store/listing/whatsnew/whatsnew-en-US`

**Interfaces:**
- Consumes: `draw_mark`, `gradient_fill`, `surface`, `write` from Task 3.
- Produces: `store/listing/whatsnew/` — the directory `android-release.yml` passes as `whatsNewDirectory`. The filename `whatsnew-en-US` is the locale format that action expects; a wrong name silently ships no release notes.

- [ ] **Step 1: Extend the asset generator**

In `scripts/generate-assets.py`, add a `STORE` path constant next to `IMAGES`:

```python
STORE = os.path.join(ROOT, "store")
```

Then add this function above `main()`:

```python
def store_assets():
    """Play listing graphics. Dimensions are fixed by Google and not negotiable:
    icon 512x512, feature graphic 1024x500."""
    s, cr = surface(512)
    gradient_fill(cr, 512)
    draw_mark(cr, 512, extent=0.72, seam_color=TEAL, fit="width")
    write(s, STORE, "icon-512.png")

    # Feature graphic — 1024x500, so it needs its own surface, not surface().
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, 1024, 500)
    cr = cairo.Context(surf)
    g = cairo.LinearGradient(0, 0, 1024, 500)
    g.add_color_stop_rgb(0, *TEAL)
    g.add_color_stop_rgb(1, *CYAN)
    cr.set_source(g)
    cr.paint()

    # Mark on the left, wordmark on the right. draw_mark centres itself on
    # (size/2, size/2) — passing size=500 on a 1024x500 canvas already places
    # it at x=250, which is where we want it. Do NOT add a translate here.
    # At extent=0.60 the mark spans x 100..400, clearing the text at x=430.
    draw_mark(cr, 500, extent=0.60, seam_color=None, fit="width")

    cr.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    cr.set_source_rgb(1, 1, 1)
    cr.set_font_size(92)
    cr.move_to(430, 240)
    cr.show_text("Drovery")
    cr.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
    cr.set_font_size(34)
    cr.move_to(434, 300)
    cr.show_text("Drone delivery, tracked live")
    write(surf, STORE, "feature-graphic.png")
```

Call it from `main()` as the last line:

```python
    store_assets()
```

- [ ] **Step 2: Generate and verify the exact dimensions**

```bash
python3 scripts/generate-assets.py
identify -format '%f %wx%h\n' store/icon-512.png store/feature-graphic.png
```

Expected exactly:

```
icon-512.png 512x512
feature-graphic.png 1024x500
```

Google rejects anything else. Open `store/feature-graphic.png` and confirm the wordmark is not clipped and the mark is not overlapping the text; adjust the `translate` and `move_to` values if it is.

- [ ] **Step 3: Write the listing copy**

`store/listing/title.txt` — Play caps this at 30 characters:

```
Drovery — Drone Delivery
```

`store/listing/short-description.txt` — capped at 80:

```
Send packages by drone. Track the flight live and confirm handoff with QR.
```

`store/listing/full-description.txt` — capped at 4000:

```
Drovery delivers your package by drone and lets you watch the whole flight.

Request a delivery in under a minute: enter pickup and drop-off, get an instant
price, pay, and hand your package over. From there you follow the drone on a live
map until it arrives.

WHAT YOU CAN DO

• Request a delivery — enter addresses, see the price before you confirm, and pay
  in the app.
• Track the flight live — a real-time map shows exactly where your package is.
• Confirm handoff with QR — a code proves the package reached the right person.
• Get proof of delivery — a photo, location, and notes captured on arrival.
• Review your orders — current, scheduled, completed, and canceled, all filterable.
• Save addresses and favourites — your regular pickup and drop-off points, one tap away.
• Schedule recurring deliveries — set it once for a delivery that repeats.
• Manage payments — saved payment methods and secure card entry.
• Use wallet credit — apply your balance to any charge.
• Apply promo codes — discounts validated before you pay.
• Refer friends — invite people and track your bonuses.
• Get support — open a ticket with threaded replies, or check the FAQ.
• Stay notified — push updates as your delivery changes status.

HOW A DELIVERY MOVES

Scheduled → Pending → Confirmed → Drone assigned → Pickup in progress →
In transit → Awaiting handoff → Delivered.

If something goes wrong the app tells you plainly, with states for returning,
delivery failed, and returned to base.

PERMISSIONS AND WHY

• Location — to set accurate pickup and delivery points and to show the drone on
  the map. Foreground only; Drovery never tracks your location in the background.
• Camera — to scan handoff QR codes and take the proof-of-delivery photo.
• Notifications — to tell you when your delivery status changes.

Privacy Policy: https://senafathoni2998.github.io/drovery-mobile/privacy-policy.html
Terms of Service: https://senafathoni2998.github.io/drovery-mobile/terms.html
Support: support@drovery.com
```

`store/listing/whatsnew/whatsnew-en-US` — capped at 500:

```
First release.

• Request a drone delivery and pay in the app
• Follow your package live on a map
• Confirm handoff with a QR code
• Photo proof of delivery on arrival
• Saved addresses, recurring deliveries, wallet credit, and promo codes
```

- [ ] **Step 4: Check every length limit**

```bash
cd store/listing
for f in title.txt:30 short-description.txt:80 full-description.txt:4000 whatsnew/whatsnew-en-US:500; do
  name="${f%%:*}"; max="${f##*:}"
  n=$(tr -d '\n' < "$name" | wc -m | tr -d ' ')
  [ "$n" -le "$max" ] && echo "ok   $name $n/$max" || echo "FAIL $name $n/$max — OVER LIMIT"
done
cd ../..
```

Expected: four `ok` lines. Trim any that fail — Play rejects the whole listing on an over-length field.

- [ ] **Step 5: Write the Data Safety declaration**

Create `store/listing/data-safety.md`. This is not uploaded; it is the reference the owner types into the Play Console form, and it must match what the app actually does. A mismatch is a policy violation, not a paperwork error.

```markdown
# Play Data Safety — Drovery

Fill the Play Console form from this. Every entry below was checked against the
permissions the app actually requests and the data the backend actually stores.

## Data collected and shared

| Data type | Collected | Shared | Purpose | Optional? |
| --- | --- | --- | --- | --- |
| Name | Yes | No | Account management, delivery handoff | Required |
| Email address | Yes | No | Account management, transactional email | Required |
| Phone number | Yes | No | Delivery coordination | Required |
| Physical address | Yes | No | Pickup and delivery points | Required |
| Approximate location | Yes | No | Address entry and price estimation | Required |
| Precise location | Yes | No | Pickup/drop-off pinning, live tracking map | Required |
| Payment info | Yes | Yes — payment processor (Stripe) | Processing delivery charges | Required |
| Purchase history | Yes | No | Order history, support, disputes | Required |
| Photos | Yes | No | Proof of delivery | Required for the handoff step |
| App interactions | Yes | No | Delivery status and app functionality | Required |
| Crash logs / diagnostics | No | No | — | — |
| Advertising ID | No | No | — | — |

## Answers to the form's other questions

- **Is data encrypted in transit?** Yes — TLS on all API and WebSocket traffic.
- **Can users request data deletion?** Yes — via `privacy@drovery.com`, per the
  "Your Rights" section of the privacy policy.
- **Is data collected required, or can users opt out?** The items above are
  required to perform a delivery. Notifications are optional.
- **Is any data used for advertising or marketing?** No.
- **Is any data sold?** No.

## Location specifics

The app declares `ACCESS_FINE_LOCATION` only, requested through
`expo-location` with a foreground usage string. There is **no**
`ACCESS_BACKGROUND_LOCATION`, so the prominent-disclosure flow for background
location does not apply. Do not tick background location on the form.

## Notes to check before submitting

- Payment card data is handled by Stripe's SDK; card numbers do not reach the
  Drovery backend. Declare payment info as shared with a processor.
- If the Stripe key ships empty, the app falls back to a manual card form.
  Confirm what that form transmits before declaring anything different.
```

- [ ] **Step 6: Commit**

```bash
git add scripts/generate-assets.py store
git commit -m "feat(store): add Play listing graphics and copy

Feature graphic and 512 icon render from the same vector definition as
the app icons. Listing copy, release notes, and a Data Safety reference
built from the permissions the app actually requests — foreground
location only, no background location, no advertising ID."
```

---

### Task 10: Store screenshots from a real device

Eight 1080×1920 captures of the app as it actually ships. This is the riskiest task in the plan — it depends on an emulator booting and the production backend answering. **If it fails, stop and report.** Do not substitute upscaled mockups; that decision belongs to the owner.

**Files:**
- Create: `scripts/capture-screenshots.sh`
- Create: `store/listing/screenshot-captions.txt`
- Create: `store/screenshots/raw/01..08.png` (gitignored), `store/screenshots/01..08.png`
- Modify: `scripts/generate-assets.py` (compositing), `.gitignore`

**Interfaces:**
- Consumes: `surface`/`write`/`TEAL`/`CYAN` from Task 3; the release APK built the same way as Task 5's bundle.
- Produces: `store/screenshots/NN.png`, exactly 1080×1920, ready to upload.

- [ ] **Step 1: Confirm the emulator toolchain exists**

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
export PATH="$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH"
which emulator adb
emulator -list-avds
```

Expected: both binaries resolve and at least one AVD is listed. If no AVD exists, create one with Android Studio's Device Manager (a Pixel 6 / API 34 image) before continuing — creating AVDs from the CLI needs `sdkmanager`, which is not installed here.

- [ ] **Step 2: Write the capture driver**

Create `scripts/capture-screenshots.sh`:

```bash
#!/usr/bin/env bash
# Drive an emulator and capture Play Store screenshots.
#
#   ./scripts/capture-screenshots.sh boot [avd]   boot an emulator at 1080x1920
#   ./scripts/capture-screenshots.sh install      build + install the release APK
#   ./scripts/capture-screenshots.sh shot 03      capture the CURRENT screen as raw/03.png
#   ./scripts/capture-screenshots.sh list         show which shots are captured
#
# Navigate the app by hand between `shot` calls — scripted UI walkthroughs are
# far more brittle than a person tapping through eight screens once.
set -euo pipefail

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RAW="$ROOT/store/screenshots/raw"
APK="$ROOT/android/app/build/outputs/apk/release/app-release.apk"

case "${1:-}" in
  boot)
    AVD="${2:-$(emulator -list-avds | head -1)}"
    [ -n "$AVD" ] || { echo "No AVD found. Create one in Android Studio." >&2; exit 1; }
    echo "Booting $AVD…"
    nohup emulator -avd "$AVD" -no-snapshot-save -no-boot-anim >/tmp/emulator.log 2>&1 &
    adb wait-for-device
    until [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ]; do
      sleep 2
    done
    # Play's recommended phone screenshot geometry.
    adb shell wm size 1080x1920
    adb shell wm density 420
    adb shell settings put global sysui_demo_allowed 1
    adb shell am broadcast -a com.android.systemui.demo -e command enter >/dev/null
    adb shell am broadcast -a com.android.systemui.demo -e command clock -e hhmm 0930 >/dev/null
    adb shell am broadcast -a com.android.systemui.demo -e command battery -e level 100 -e plugged false >/dev/null
    adb shell am broadcast -a com.android.systemui.demo -e command network -e wifi show -e level 4 >/dev/null
    adb shell am broadcast -a com.android.systemui.demo -e command notifications -e visible false >/dev/null
    echo "Ready. Status bar pinned to 9:30, full battery, full wifi, no notification clutter."
    ;;

  install)
    cd "$ROOT"
    export EXPO_PUBLIC_AUTH_MODE=api
    export EXPO_PUBLIC_API_URL=https://droverybackend.senafathoni.dev/api/v1
    export ANDROID_VERSION_NAME=1.0.0 ANDROID_VERSION_CODE=1
    npx expo prebuild --platform android --no-install
    (cd android && ./gradlew assembleRelease --no-daemon)
    [ -f "$APK" ] || { echo "No APK at $APK" >&2; exit 1; }
    adb install -r "$APK"
    adb shell monkey -p com.drovery.mobile -c android.intent.category.LAUNCHER 1 >/dev/null
    echo "Installed and launched. Sign in as demo@drovery.com / demo123."
    ;;

  shot)
    N="${2:?usage: shot NN}"
    mkdir -p "$RAW"
    adb exec-out screencap -p > "$RAW/$N.png"
    identify -format "captured $N %wx%h\n" "$RAW/$N.png"
    ;;

  list)
    ls -1 "$RAW" 2>/dev/null || echo "nothing captured yet"
    ;;

  *)
    sed -n '2,12p' "${BASH_SOURCE[0]}"
    exit 1
    ;;
esac
```

```bash
chmod +x scripts/capture-screenshots.sh
```

- [ ] **Step 3: Write the captions**

Create `store/listing/screenshot-captions.txt` — one `NN|caption` per line, in listing order. Keep each under about 40 characters so it fits the band:

```
01|Send a package by drone
02|Price before you confirm
03|Watch the flight live
04|Every status, in real time
05|Confirm handoff with QR
06|Photo proof on arrival
07|All your orders in one place
08|Wallet, promos, and referrals
```

- [ ] **Step 4: Capture the eight screens**

```bash
./scripts/capture-screenshots.sh boot
./scripts/capture-screenshots.sh install
```

Sign in with `demo@drovery.com` / `demo123`, then navigate and capture one at a time:

| Shot | Screen |
| --- | --- |
| 01 | Home dashboard |
| 02 | Price estimation |
| 03 | Live map tracking |
| 04 | Delivery workflow / status timeline |
| 05 | QR handoff |
| 06 | Proof-of-delivery capture |
| 07 | Orders list |
| 08 | Wallet or profile |

```bash
./scripts/capture-screenshots.sh shot 01   # repeat per screen
./scripts/capture-screenshots.sh list
```

Expected: each `captured NN 1080x1920`, and eight files listed.

**If the app cannot reach the backend** — login fails, screens sit empty — stop here and report. Screenshots of an app showing error states are worse than no screenshots, and faking data is not an option.

- [ ] **Step 5: Add the compositor**

In `scripts/generate-assets.py`, add near the other path constants:

```python
SHOTS = os.path.join(ROOT, "store", "screenshots")
```

and add this function, then call it from `main()` **only when raw captures exist**:

```python
def screenshots():
    """Composite raw captures into captioned 1080x1920 store screenshots.

    Skipped silently when no raw captures exist, so `python3
    scripts/generate-assets.py` stays runnable before Task 10 has been done.
    """
    raw_dir = os.path.join(SHOTS, "raw")
    caption_file = os.path.join(ROOT, "store", "listing", "screenshot-captions.txt")
    if not os.path.isdir(raw_dir) or not os.path.isfile(caption_file):
        print("skipping screenshots — no raw captures yet")
        return

    captions = {}
    with open(caption_file, encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line or "|" not in line:
                continue
            key, text = line.split("|", 1)
            captions[key.strip()] = text.strip()

    W, H, BAND = 1080, 1920, 210
    for key in sorted(captions):
        src_path = os.path.join(raw_dir, f"{key}.png")
        if not os.path.isfile(src_path):
            print(f"skipping {key} — no raw/{key}.png")
            continue

        src = cairo.ImageSurface.create_from_png(src_path)
        out = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
        cr = cairo.Context(out)

        g = cairo.LinearGradient(0, 0, W, H)
        g.add_color_stop_rgb(0, *TEAL)
        g.add_color_stop_rgb(1, *CYAN)
        cr.set_source(g)
        cr.paint()

        # Caption band across the top.
        cr.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
        cr.set_font_size(52)
        cr.set_source_rgb(1, 1, 1)
        text = captions[key]
        extents = cr.text_extents(text)
        cr.move_to((W - extents.width) / 2 - extents.x_bearing, 128)
        cr.show_text(text)

        # Device capture below it, scaled to fit the remaining height.
        avail_h = H - BAND - 40
        scale = min((W - 120) / src.get_width(), avail_h / src.get_height())
        dw, dh = src.get_width() * scale, src.get_height() * scale
        x, y = (W - dw) / 2, BAND

        cr.save()
        cr.translate(x, y)
        cr.scale(scale, scale)
        cr.set_source_surface(src, 0, 0)
        cr.paint()
        cr.restore()

        write(out, SHOTS, f"{key}.png")
```

Add to `main()`:

```python
    screenshots()
```

- [ ] **Step 5b: Ignore the raw captures**

Add to `.gitignore`:

```gitignore
store/screenshots/raw/
```

The raw frames are an intermediate; the composited files are the deliverable.

- [ ] **Step 6: Composite and verify**

```bash
python3 scripts/generate-assets.py
identify -format '%f %wx%h\n' store/screenshots/0*.png
```

Expected: eight lines, every one `1080x1920`. Open two or three and confirm the caption is legible and the app content is not cropped.

- [ ] **Step 7: Commit**

```bash
git add scripts/capture-screenshots.sh scripts/generate-assets.py \
        store/listing/screenshot-captions.txt store/screenshots .gitignore
git commit -m "feat(store): capture and composite the listing screenshots

Real captures from the shipping release build, not mockups. The driver
script pins the status bar to a clean state so the frames look
deliberate, and the compositor adds the caption band."
```

---

### Task 11: Release runbook, README, and cleanup

Everything built so far needs credentials and console actions that only the account owner can perform. This task writes that down and removes what the new pipeline supersedes.

**Files:**
- Create: `docs/RELEASE.md`
- Modify: `README.md`
- Delete: `PLAY-AUTO-SUBMIT-TODO.md`

- [ ] **Step 1: Write the runbook**

Create `docs/RELEASE.md`:

```markdown
# Drovery Mobile — Release Runbook

Android releases are built by `.github/workflows/android-release.yml`: `expo prebuild`
plus Gradle on a GitHub runner, signed with our own upload key, optionally published
to Google Play. No EAS, no build credits, no queue.

---

## ⚠️ Two permanent constraints

1. **Do not rename `.github/workflows/android-release.yml`.** `versionCode` comes from
   `github.run_number`, which is counted per workflow file. Renaming or recreating it
   restarts the count at 1, and Play permanently rejects any upload whose `versionCode`
   is not higher than the last one accepted.
2. **Do not lose `~/.drovery-keys/drovery-upload.jks`.** It is not in the repository.
   Keep an offline backup. Recovery is possible only by asking Play support to reset
   the upload key, and only if the app is enrolled in Play App Signing.

---

## One-time setup

### 1. GitHub secrets — required

Settings → Secrets and variables → Actions → New repository secret.

| Secret | Where it comes from |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | `base64 -w0 ~/.drovery-keys/drovery-upload.jks` |
| `ANDROID_KEYSTORE_PASSWORD` | the password you chose when running `scripts/generate-keystore.sh` |
| `ANDROID_KEY_ALIAS` | `drovery-upload` |
| `ANDROID_KEY_PASSWORD` | same as `ANDROID_KEYSTORE_PASSWORD` |

Without these the release workflow fails on purpose rather than producing an unsigned bundle.

### 2. GitHub Pages — required before Play submission

Settings → Pages → Build and deployment → Source → **GitHub Actions**.

Then run the **Legal pages** workflow once. The privacy policy Play asks for is:

```
https://senafathoni2998.github.io/drovery-mobile/privacy-policy.html
```

### 3. GitHub secrets — optional, each unlocks one feature

| Secret | Unlocks | Consequence if absent |
| --- | --- | --- |
| `GOOGLE_MAPS_API_KEY` | Map rendering | **Map screens render grey.** Tracking still works; you just cannot see it. |
| `EAS_PROJECT_ID` | Expo push token | `getExpoPushTokenAsync` is skipped; no remote push. |
| `STRIPE_PUBLISHABLE_KEY` | Native card sheet | Falls back to the manual card form. |
| `PLAY_SERVICE_ACCOUNT_JSON` | Automated Play upload | Build-only; download the artifact and upload by hand. |

---

## Phase 1 — first release (no Play app yet)

Google will not accept an API upload for an app that has never been uploaded manually.

1. **Actions → Android Release → Run workflow**, `submit: false`.
2. Download the `drovery-<version>-<code>` artifact and unzip it.
3. **Play Console → Create app.** Name `Drovery`, app not game, free.
4. Complete the required declarations: app access, ads, content rating, target audience,
   data safety (use `store/listing/data-safety.md`), and the privacy policy URL above.
5. Store listing: copy from `store/listing/`, upload `store/icon-512.png`,
   `store/feature-graphic.png`, and `store/screenshots/01..08.png`.
6. **Release → Testing → Internal testing → Create new release.** Upload the `.aab`.
7. When prompted, **accept Play App Signing.** This is what makes the upload key
   recoverable.

### Verify the first build before you trust it

Downloaded artifact in hand:

```bash
keytool -printcert -jarfile app-release.aab | grep -E 'Owner|SHA256'
```

`Owner` must read `CN=Drovery, …`. If it says `CN=Android Debug`, do not upload it.

---

## Phase 2 — automated publishing

1. Google Cloud Console → create a service account → enable the
   **Google Play Android Developer API** → create a JSON key.
   Walkthrough: <https://github.com/expo/fyi/blob/main/creating-google-service-account.md>
2. Play Console → **Users and permissions** → invite the service-account email →
   grant **Release to testing tracks** for **this app only**. Least privilege: it should
   not be able to touch any other app or account setting.
3. GitHub secret `PLAY_SERVICE_ACCOUNT_JSON` ← the entire JSON file contents, verbatim.
4. **Actions → Android Release → Run workflow**, `submit: true`, `track: internal`,
   `release_status: draft`. Confirm the draft appears in Play Console, then promote it there.

Once you trust the flow, widen it: `track: production`, `release_status: completed`.

---

## Releasing

**Tagged release** — builds and submits to the internal track as a draft:

```bash
# bump "version" in app.json first — that is the versionName users see
git tag v1.0.1
git push origin v1.0.1
```

**Manual release** — Actions → Android Release → Run workflow. Choose the track and
status. `versionName` comes from `app.json`; `versionCode` from the run number either way.

---

## ⚠️ Play policy check before planning a production date

Personal Play developer accounts created after late 2023 must run a closed test with at
least **12 testers opted in continuously for 14 days** before they may apply for
production access. Verify whether this applies to your account in Play Console before
promising a launch date — it is a policy gate, not a technical one, and this pipeline
cannot shorten it. Internal-track releases are unaffected.

---

## Enabling the deferred features

### Google Maps

1. Google Cloud Console → enable **Maps SDK for Android**.
2. Create an API key, then restrict it: Application restrictions → Android apps →
   add package `com.drovery.mobile` with the SHA-1 of the upload key:
   ```bash
   keytool -list -v -keystore ~/.drovery-keys/drovery-upload.jks -alias drovery-upload | grep SHA1
   ```
   Also add the SHA-1 Google shows under **Play App Signing**, or maps will work in your
   local builds and break for real users.
3. Add it as the `GOOGLE_MAPS_API_KEY` secret and re-run the release workflow.

### Push notifications

1. Create an Expo account, run `npx eas init` locally once to obtain a project id,
   and add it as the `EAS_PROJECT_ID` secret.
2. Create a Firebase project, add an Android app with package `com.drovery.mobile`,
   and upload the **FCM v1 service account key** to your Expo project's Android
   credentials.
3. Re-run the release workflow. `registerForPushNotifications()` already handles the
   absent case, so nothing in the app changes.

---

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| `Version code N has already been used` | `run_number` regressed — the workflow file was renamed. Bump past the highest used code. |
| Upload rejected, wrong signing key | The bundle was debug-signed. Check the workflow's verify step and `plugins/withAndroidSigning.js`. |
| Maps grey in production only | The API key is not restricted to the **Play App Signing** SHA-1, only to your upload key. |
| Push works in a dev build, not in production | FCM credentials are missing from the Expo project. |
| `withAndroidSigning: no signingConfigs block` | Expo bumped its Android template. Refresh `__tests__/fixtures/app-build.gradle.txt` and update the transform. |
```

- [ ] **Step 2: Update the README**

In `README.md`, replace the entire **Deployment** section (it describes the deleted EAS
workflow, `EXPO_TOKEN`, and `eas init`) with:

```markdown
## Deployment

Signed Android App Bundles are built by GitHub Actions — `expo prebuild` plus Gradle on
the runner, signed with our own upload key. There is no EAS dependency.

**Actions → Android Release → Run workflow**, or push a `v*` tag.

The `.aab` is always uploaded as a workflow artifact. Submission to Google Play happens
only when `PLAY_SERVICE_ACCOUNT_JSON` is configured. App ID: `com.drovery.mobile`.

Full setup, credentials, and the Play rollout procedure: **[`docs/RELEASE.md`](./docs/RELEASE.md)**.
```

Then fix these stale statements elsewhere in the README:

- **Project structure block** — `.github/ workflows/android-build.yml — EAS CI/CD for Play Store builds` and the `eas.json` line. Replace with the three current workflows and drop `eas.json`.
- **Caveats** — "Google Maps key in `app.json` is a placeholder" is no longer true; the key now comes from the `GOOGLE_MAPS_API_KEY` environment variable and is simply absent when unset.
- **The line above Caveats** — "Before any device/release build: replace the `YOUR_GOOGLE_MAPS_API_KEY` placeholder in `app.json`" — that placeholder no longer exists. Point at `docs/RELEASE.md` instead.
- **Configuration table** — add a row noting that release builds default `EXPO_PUBLIC_API_URL` to `https://droverybackend.senafathoni.dev/api/v1`.
- **Scripts table** — add `npm run typecheck`, `npm run assets`, and `npm run legal:build`.

- [ ] **Step 3: Delete the superseded TODO**

```bash
git rm PLAY-AUTO-SUBMIT-TODO.md
```

Its content — the auto-submit plan — is now implemented, and its Phase 1/Phase 2 guidance lives in `docs/RELEASE.md`.

- [ ] **Step 4: Check the README has no stale references left**

```bash
grep -nE "eas\.json|eas build|eas init|EXPO_TOKEN|android-build\.yml|YOUR_GOOGLE_MAPS_API_KEY|PLAY-AUTO-SUBMIT" README.md \
  || echo "README is clean"
```

Expected: `README is clean`.

- [ ] **Step 5: Full verification**

```bash
npm run typecheck
npm run lint
npx jest
python3 -c "import yaml,sys;[yaml.safe_load(open(f)) for f in sys.argv[1:]];print('workflows parse')" \
  .github/workflows/ci.yml .github/workflows/android-release.yml .github/workflows/pages.yml
git status --short
```

Expected: typecheck silent, lint clean, all tests pass, `workflows parse`, and `git status`
shows nothing sensitive — no `.jks`, no `android/`, no `site/`, no `store/screenshots/raw/`.

- [ ] **Step 6: Commit**

```bash
git add docs/RELEASE.md README.md
git commit -m "docs: add the release runbook and update the README

Documents both Play rollout phases, the credential-enablement steps for
Maps and push, and the two permanent constraints: never rename the
release workflow (versionCode is its run_number) and never lose the
upload keystore.

Removes PLAY-AUTO-SUBMIT-TODO.md — the auto-submit plan it described is
now implemented."
```

---

## Done means

- `npx jest`, `npm run typecheck`, `npm run lint` all pass.
- A `.aab` exists that `keytool -printcert -jarfile` shows is signed `CN=Drovery`, not `CN=Android Debug`.
- That bundle's JS contains `https://droverybackend.senafathoni.dev/api/v1` and no `192.168.*` address.
- Every icon in `assets/images/` is the Drovery mark; no React logo remains anywhere.
- `store/` holds a 512×512 icon, a 1024×500 feature graphic, eight 1080×1920 screenshots, and copy that is within every Play length limit.
- `docs/RELEASE.md` tells the owner exactly which secrets to add and in what order.
- `git status` is clean of keystores, service-account JSON, `android/`, and `site/`.

## Known-incomplete on purpose

These need account actions the repository cannot perform. Each is a single secret away, with no code change:

- **Maps render grey** until `GOOGLE_MAPS_API_KEY` exists.
- **No remote push** until `EAS_PROJECT_ID` and FCM credentials exist.
- **Manual Play upload** for the first release, because Google requires it.
- **Native Stripe sheet** falls back to the manual card form until `STRIPE_PUBLISHABLE_KEY` exists.
