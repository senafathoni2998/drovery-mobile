#!/usr/bin/env bash
# Drive an emulator and capture Play Store screenshots.
#
#   ./scripts/capture-screenshots.sh boot [avd]   boot an emulator at 1080x1920
#   ./scripts/capture-screenshots.sh install      build + install the release APK
#   ./scripts/capture-screenshots.sh shot 03      capture the CURRENT screen as raw/03.png
#   ./scripts/capture-screenshots.sh shot id/03   the same for the Indonesian listing
#   ./scripts/capture-screenshots.sh list         show which shots are captured
#
# Navigate the app by hand between `shot` calls — scripted UI walkthroughs are
# far more brittle than a person tapping through eight screens once.
set -euo pipefail

command -v identify >/dev/null 2>&1 || { echo "identify (ImageMagick) is required but was not found on PATH. Install ImageMagick." >&2; exit 1; }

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
    : >/tmp/emulator.log
    nohup emulator -avd "$AVD" -no-snapshot-save -no-boot-anim >/tmp/emulator.log 2>&1 &
    EMULATOR_PID=$!
    adb wait-for-device
    BOOT_TIMEOUT=180
    ELAPSED=0
    until [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ]; do
      if ! kill -0 "$EMULATOR_PID" 2>/dev/null; then
        echo "Emulator process (PID $EMULATOR_PID) is no longer running — it likely crashed on boot. See /tmp/emulator.log for details." >&2
        exit 1
      fi
      if [ "$ELAPSED" -ge "$BOOT_TIMEOUT" ]; then
        echo "Timed out after ${BOOT_TIMEOUT}s waiting for $AVD to finish booting. It may be hung; check /tmp/emulator.log." >&2
        exit 1
      fi
      sleep 2
      ELAPSED=$((ELAPSED + 2))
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
    # app.config.ts reads GOOGLE_MAPS_API_KEY from the environment. CI passes it
    # from a secret; a local build only gets it if you export it first. Without
    # it the map screens stay blank. None of the six pictures shows a map today.
    if [ -z "${GOOGLE_MAPS_API_KEY:-}" ]; then
      echo "WARNING: GOOGLE_MAPS_API_KEY is not set." >&2
      echo "         Map screens will be blank in this build." >&2
      echo "         Abort, then:  export GOOGLE_MAPS_API_KEY=<your key>" >&2
      # Actually open the terminal rather than testing /dev/tty with -r: the
      # node is readable even with no controlling terminal, and only the open
      # fails. Refuse rather than silently building a blank-map APK.
      if { exec 3</dev/tty; } 2>/dev/null; then
        printf '         Build anyway? [y/N] ' >&2
        read -r reply <&3
        exec 3<&-
        [ "$reply" = "y" ] || { echo "Aborted." >&2; exit 1; }
      else
        echo "         No terminal available to confirm — aborting." >&2
        exit 1
      fi
    fi
    export EXPO_PUBLIC_AUTH_MODE=api
    export EXPO_PUBLIC_API_URL=https://droverybackend.senafathoni.dev/api/v1
    export ANDROID_VERSION_NAME=1.0.0 ANDROID_VERSION_CODE=1
    # Deleting the APK alone is NOT enough. The JS bundle is produced by
    # createBundleReleaseJsAndAssets, and Gradle does not track environment
    # variables as task inputs — so changing EXPO_PUBLIC_API_URL leaves that
    # task UP-TO-DATE and the new APK silently repackages a stale bundle built
    # with the old values. Removing the bundle output forces it to rerun.
    rm -f "$APK"
    find android/app/build -name 'index.android.bundle' -delete 2>/dev/null || true
    npx expo prebuild --platform android --no-install
    (cd android && ./gradlew assembleRelease --no-daemon)
    [ -f "$APK" ] || { echo "Build finished but no APK was produced at $APK — check the gradlew output above." >&2; exit 1; }
    echo "Built app-release.apk: $(du -h "$APK" | cut -f1), modified $(date -r "$APK" '+%Y-%m-%d %H:%M:%S'), version code $ANDROID_VERSION_CODE"
    adb install -r "$APK"
    adb shell monkey -p com.drovery.mobile -c android.intent.category.LAUNCHER 1 >/dev/null
    echo "Installed and launched. Sign in as demo@drovery.com / demo123."
    ;;

  shot)
    N="${2:?usage: shot NN, or shot id/NN}"
    TMP="$RAW/$N.png.tmp"
    mkdir -p "$(dirname "$TMP")"
    rm -f "$TMP"
    if ! adb exec-out screencap -p > "$TMP"; then
      rm -f "$TMP"
      echo "adb screencap failed for $N; no file written." >&2
      exit 1
    fi
    if ! identify -format "captured $N %wx%h\n" "$TMP"; then
      rm -f "$TMP"
      echo "Capture for $N is not a valid image; no file written." >&2
      exit 1
    fi
    mv "$TMP" "$RAW/$N.png"
    ;;

  list)
    (cd "$RAW" 2>/dev/null && find . -name "*.png" | sort) || echo "nothing captured yet"
    ;;

  *)
    sed -n '2,11p' "${BASH_SOURCE[0]}"
    exit 1
    ;;
esac
