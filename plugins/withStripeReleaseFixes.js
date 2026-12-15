const fs = require('fs');
const path = require('path');
const { withDangerousMod, withProjectBuildGradle } = require('expo/config-plugins');

// Release-build workarounds for @stripe/stripe-react-native 0.81.0, the version
// Expo SDK 58 pins. Both mirror fixes Stripe shipped in 0.85.1; delete this
// plugin once Expo pins Stripe >= 0.85.1.
//
// 1. Stripe declares `compileOnly com.stripe:stripe-android-issuing-push-provisioning`,
//    which depends on Google's private play-services-tapandpay. AGP 9 resolves
//    compileOnly dependencies for release lint (lintVitalAnalyzeRelease), so
//    release builds fail with "Could not find
//    com.google.android.gms:play-services-tapandpay". Exclude it from the
//    Stripe subproject, as Stripe 0.85.1 does.
// 2. SDK 58 enables R8 in release builds by default. Stripe's consumer rules
//    in 0.81.0 lack `-dontwarn` for the absent push-provisioning classes, so
//    R8 aborts with "Missing class com.stripe.android.pushProvisioning.*".
//    Add the rule Stripe 0.85.1 ships.

const MARKER = '// drovery:stripe-tapandpay-exclude';
const PROGUARD_MARKER = '# drovery:stripe-push-provisioning-dontwarn';

const EXCLUDE_BLOCK = `
${MARKER}
subprojects { subproject ->
  if (subproject.name == 'stripe_stripe-react-native') {
    subproject.configurations.configureEach {
      exclude group: 'com.google.android.gms', module: 'play-services-tapandpay'
    }
  }
}
`;

const PROGUARD_BLOCK = `
${PROGUARD_MARKER}
-dontwarn com.stripe.android.pushProvisioning.**
`;

/** Append the tapandpay exclusion to android/build.gradle. Pure, for testing. */
function addTapAndPayExclude(buildGradle) {
  if (buildGradle.includes(MARKER)) return buildGradle;
  return `${buildGradle.trimEnd()}\n${EXCLUDE_BLOCK}`;
}

/** Append the push-provisioning -dontwarn to proguard-rules.pro. Pure, for testing. */
function addPushProvisioningDontWarn(proguardRules) {
  if (proguardRules.includes(PROGUARD_MARKER)) return proguardRules;
  return `${proguardRules.trimEnd()}\n${PROGUARD_BLOCK}`;
}

const withStripeReleaseFixes = (config) => {
  config = withProjectBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== 'groovy') {
      throw new Error(
        `withStripeReleaseFixes: expected a Groovy build.gradle, got ${cfg.modResults.language}.`,
      );
    }
    cfg.modResults.contents = addTapAndPayExclude(cfg.modResults.contents);
    return cfg;
  });

  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      const file = path.join(cfg.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
      fs.writeFileSync(file, addPushProvisioningDontWarn(current));
      return cfg;
    },
  ]);
};

module.exports = withStripeReleaseFixes;
module.exports.addTapAndPayExclude = addTapAndPayExclude;
module.exports.addPushProvisioningDontWarn = addPushProvisioningDontWarn;
module.exports.MARKER = MARKER;
module.exports.PROGUARD_MARKER = PROGUARD_MARKER;
