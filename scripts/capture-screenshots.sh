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
