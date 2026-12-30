# MN TV v4.7

Custom Android TV Launcher (`com.mntv.launcher`) built with React + TypeScript + Tailwind CSS (Chromium 83 WebView compatible) and a native Kotlin Android TV bridge.

## Project Structure

- `mn-tv-web/` — React + TypeScript + Vite web interface (dark cinema Hero Banner, `48px / 18px / 16px` header, section-aware row-locked D-pad spatial navigation, Power Options modal, Nuvio Cloud Sync UI).
- `mn-tv-android/` — Native Android TV WebView launcher wrapper (`MainActivity.kt`, `MnTvBridge.kt`, `BootReceiver.kt`).
- `MN-TV-v4.7.apk` — Latest signed release APK ready for ADB installation.
- `restore_tv.sh` — Standalone ADB rollback script for TV debloat/animation settings.

## Quick Install via ADB

```bash
adb connect <TV_IP>:5555
adb install -r MN-TV-v4.7.apk
```
