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
