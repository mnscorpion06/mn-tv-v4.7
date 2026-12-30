#!/usr/bin/env bash
# Standalone CleanYourTV-style Restore Script for MASTERPRO (Rockchip RK3566 / Android 11)
# Re-enables all candidate debloated packages and restores stock UI animation & background settings.
# Does NOT modify power settings, /vendor, or reboot the TV.
#
# Usage:
#   ./restore_tv.sh                  # defaults to 192.168.70.113:5555
#   ./restore_tv.sh 192.168.70.113   # custom IP (appends :5555 if omitted)

set -u

TARGET="${1:-192.168.70.113:5555}"
case "$TARGET" in
  *:*) ;;
  *) TARGET="${TARGET}:5555" ;;
esac

echo "==> Connecting to TV at ${TARGET}..."
adb connect "${TARGET}" || {
  echo "ERROR: Could not connect to ${TARGET} via ADB."
  exit 1
}

# Full list of all packages that may be disabled during debloat (safe + optional + OTA + media)
PACKAGES=(
  # Google telemetry, feedback, wellbeing & phone/car bloat
  "com.google.mainline.telemetry"
  "com.google.android.feedback"
  "com.google.android.apps.wellbeing"
  "com.google.android.projection.gearhead"
  "com.google.android.syncadapters.contacts"
  "com.google.android.cellbroadcastreceiver"
  "com.google.android.cellbroadcastservice"
  "com.google.android.googlequicksearchbox"

  # Factory / stress test utilities & unused AOSP bloat
  "com.example.a"
  "com.cghs.stresstest"
  "com.rockchip.devicetest"
  "com.android.traceur"
  "com.android.dreams.basic"
  "com.android.printspooler"
  "com.android.bookmarkprovider"
  "com.android.providers.partnerbookmarks"
  "com.android.inputmethod.pinyin"
  "com.android.gallery3d"
  "com.android.settings.intelligence"
  "com.android.wallpaperbackup"
  "com.android.sharedstoragebackup"
  "com.android.backupconfirm"

  # OEM OTA updaters
  "android.rockchip.update.service"
  "com.abupdate.fota_demo_iot"
  "com.softwinner.update"

  # Optional casting / stores / media / user apps (only if user opted to disable)
  "com.rockchips.dlna"
  "com.rockchip.wfd"
  "com.rockchips.mediacenter"
  "com.yxt.appstore"
  "com.android.chrome"
  "com.google.android.youtube.tv"
  "com.mgoogle.android.gms"
  "com.nuvio.tv"
  "org.videolan.vlc"
)

echo "==> Re-enabling packages for user 0..."
for pkg in "${PACKAGES[@]}"; do
  if adb -s "${TARGET}" shell pm path "${pkg}" >/dev/null 2>&1; then
    echo "  Enabling ${pkg}..."
    adb -s "${TARGET}" shell pm enable --user 0 "${pkg}" >/dev/null 2>&1 || true
  fi
done

echo "==> Restoring stock animation scales and runtime defaults..."
adb -s "${TARGET}" shell settings put global window_animation_scale 1.0
adb -s "${TARGET}" shell settings put global transition_animation_scale 1.0
adb -s "${TARGET}" shell settings delete global animator_duration_scale
adb -s "${TARGET}" shell settings delete global cached_apps_freezer

echo "==> Restoring RUN_IN_BACKGROUND appops to allow..."
BG_APPS=(
  "com.netflix.ninja"
  "com.netflix.mediaclient"
  "com.amazon.amazonvideo.livingroom"
  "com.google.android.youtube.tv"
  "com.nuvio.tv"
  "org.videolan.vlc"
  "com.android.chrome"
  "com.yxt.appstore"
  "com.mgoogle.android.gms"
  "com.google.android.googlequicksearchbox"
  "com.rockchips.mediacenter"
  "com.rockchips.dlna"
  "com.rockchip.wfd"
  "com.android.vending"
  "com.droidlogic.yxtlauncher3"
)
for pkg in "${BG_APPS[@]}"; do
  if adb -s "${TARGET}" shell pm path "${pkg}" >/dev/null 2>&1; then
    adb -s "${TARGET}" shell cmd appops set "${pkg}" RUN_IN_BACKGROUND allow >/dev/null 2>&1 || true
    adb -s "${TARGET}" shell cmd appops set "${pkg}" RUN_ANY_IN_BACKGROUND allow >/dev/null 2>&1 || true
  fi
done

echo "==> Verification:"
echo "Disabled packages remaining:"
adb -s "${TARGET}" shell pm list packages -d
echo "Animation scales:"
echo "  window_animation_scale=$(adb -s "${TARGET}" shell settings get global window_animation_scale)"
echo "  transition_animation_scale=$(adb -s "${TARGET}" shell settings get global transition_animation_scale)"
echo "  animator_duration_scale=$(adb -s "${TARGET}" shell settings get global animator_duration_scale)"
echo "==> Done! Stock package states and UI settings restored."
