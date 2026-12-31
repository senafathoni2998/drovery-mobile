/* global describe, it, expect */
const appJson = require('../../app.json');
const { addReleaseKeepRules } = require('../../plugins/withReleaseKeepRules');

const PROGUARD_RULES = `# react-native-reanimated
-keep class com.swmansion.reanimated.** { *; }

# Add any project specific keep options here:
`;

describe('addReleaseKeepRules', () => {
  // Under AGP 9 a rule without `<init>()` keeps the class but not its constructor,
  // which is exactly the form these libraries ship and the reason the app crashed.
  it.each([
    ['androidx.room.RoomDatabase', 'the WorkManager database, created at launch'],
    ['androidx.work.InputMerger', 'the input of every one-time background job'],
  ])('keeps the no-argument constructor of %s subclasses (%s)', (parent) => {
    const rule = addReleaseKeepRules(PROGUARD_RULES)
      .split('\n')
      .find((line) => line.startsWith(`-keep class * extends ${parent}`));
    expect(rule).toMatch(/\{[^}]*<init>\(\);[^}]*\}$/);
  });

  it('keeps the original file content', () => {
    expect(addReleaseKeepRules(PROGUARD_RULES).startsWith(PROGUARD_RULES.trimEnd())).toBe(true);
  });

  it('is idempotent', () => {
    const once = addReleaseKeepRules(PROGUARD_RULES);
    expect(addReleaseKeepRules(once)).toBe(once);
  });

  it('runs on every prebuild', () => {
    expect(appJson.expo.plugins).toContain('./plugins/withReleaseKeepRules');
  });
});
