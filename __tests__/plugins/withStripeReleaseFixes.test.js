/* global describe, it, expect */
const {
  addTapAndPayExclude,
  addPushProvisioningDontWarn,
  MARKER,
  PROGUARD_MARKER,
} = require('../../plugins/withStripeReleaseFixes');

const ROOT_BUILD_GRADLE = `buildscript {
  repositories {
    google()
    mavenCentral()
  }
}

apply plugin: "expo-root-project"
apply plugin: "com.facebook.react.rootproject"
`;

const PROGUARD_RULES = `# react-native-reanimated
-keep class com.swmansion.reanimated.** { *; }

# Add any project specific keep options here:
`;

describe('addTapAndPayExclude', () => {
  it('excludes play-services-tapandpay from the Stripe subproject only', () => {
    const out = addTapAndPayExclude(ROOT_BUILD_GRADLE);
    expect(out).toContain(MARKER);
    expect(out).toContain("subproject.name == 'stripe_stripe-react-native'");
    expect(out).toContain(
      "exclude group: 'com.google.android.gms', module: 'play-services-tapandpay'",
    );
  });

  it('keeps the original file content', () => {
    const out = addTapAndPayExclude(ROOT_BUILD_GRADLE);
    expect(out.startsWith(ROOT_BUILD_GRADLE.trimEnd())).toBe(true);
  });

  it('is idempotent', () => {
    const once = addTapAndPayExclude(ROOT_BUILD_GRADLE);
    expect(addTapAndPayExclude(once)).toBe(once);
  });
});

describe('addPushProvisioningDontWarn', () => {
  it('adds a -dontwarn for the absent push-provisioning classes', () => {
    const out = addPushProvisioningDontWarn(PROGUARD_RULES);
    expect(out).toContain(PROGUARD_MARKER);
    expect(out).toContain('-dontwarn com.stripe.android.pushProvisioning.**');
    expect(out.startsWith(PROGUARD_RULES.trimEnd())).toBe(true);
  });

  it('is idempotent', () => {
    const once = addPushProvisioningDontWarn(PROGUARD_RULES);
    expect(addPushProvisioningDontWarn(once)).toBe(once);
  });
});
