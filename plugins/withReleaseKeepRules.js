const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

// Keep rules for classes that libraries create by name, a call R8 cannot see.
//
// SDK 58 runs R8 on release builds, and since AGP 9 `-keep class X` no longer keeps
// X's no-argument constructor (android.r8.strictFullModeForKeepRules). Two libraries
// that react-native-maps brings in still ship rules written for the old meaning, so R8
// strips a constructor they need at runtime. Debug builds skip R8 and never show it.
//
// - room-runtime 2.5.0: the app crashes at launch with "Failed to create an instance of
//   class androidx.work.impl.WorkDatabase".
// - work-runtime 2.9.1: one-time background jobs fail with "Could not create Input
//   Merger".
//
// Room 2.7.0 and WorkManager 2.10.0 fixed their own rules. Delete this plugin once
// react-native-maps brings in both.

// Marks our injected block so re-running the mod is a no-op.
const MARKER = '# drovery:release-keep-rules';

const KEEP_RULES = `
${MARKER}
-keep class * extends androidx.room.RoomDatabase { <init>(); }
-keep class * extends androidx.work.InputMerger { <init>(); }
`;

/** Append the keep rules to proguard-rules.pro. Pure, for testing. */
function addReleaseKeepRules(proguardRules) {
  if (proguardRules.includes(MARKER)) return proguardRules;
  return `${proguardRules.trimEnd()}\n${KEEP_RULES}`;
}

const withReleaseKeepRules = (config) =>
  withDangerousMod(config, [
    'android',
    async (cfg) => {
      const file = path.join(cfg.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
      fs.writeFileSync(file, addReleaseKeepRules(current));
      return cfg;
    },
  ]);

module.exports = withReleaseKeepRules;
module.exports.addReleaseKeepRules = addReleaseKeepRules;
module.exports.MARKER = MARKER;
