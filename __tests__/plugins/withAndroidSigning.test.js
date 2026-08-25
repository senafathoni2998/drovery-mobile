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
