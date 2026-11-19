# PACIFY Android

Native Android app for PACIFY (Kotlin + Jetpack Compose). The Next.js web app stays at the repo root; this folder is the Android project only.

## Identity

- App: **PACIFY**, **Learn. Practise. Excel.**
- Package / applicationId: `tech.corelink.pacify`
- Design: deep forest green `#14532d`, slate foreground `#0f172a`, background `#f8fafc` (mirrors `src/app/globals.css`)
- Milestone 1: project scaffold + theme + home screen reflecting the web landing. No product features yet.

## Prerequisites

- JDK 17 (Temurin or similar)
- Android SDK with platform 35 and build-tools 35 (Android Studio "Hedgehog" or newer installs this, or use `sdkmanager`)
- Android Studio, or command line only

## Local build

```bash
cd android
chmod +x gradlew
./gradlew assembleDebug
```

APK lands at `android/app/build/outputs/apk/debug/app-debug.apk`.

Run on a device: enable USB debugging, then `./gradlew installDebug`. Or open the `android/` folder in Android Studio and run the `app` configuration.

## CI (GitHub Actions)

Workflow: `.github/workflows/android.yml`

- Triggers: push to `main` and pull requests, but only when files under `android/**` (or the workflow itself) change, plus manual dispatch.
- Job: `assembleDebug` on `ubuntu-latest` with JDK 17 and the Android SDK preinstalled.
- Artifact: `pacify-debug-<sha>.apk`, kept 30 days.

The Next.js app is unaffected: it still builds and deploys via Vercel as before.

## Layout

```
android/
  app/src/main/java/tech/corelink/pacify/
    MainActivity.kt          # single activity, Compose host
    PacifyApplication.kt
    data/                    # (empty, future data layer)
    ui/
      screen/HomeScreen.kt   # foundation home screen
      theme/                 # Color.kt, Theme.kt (PACIFY palette)
  app/src/main/res/          # launcher icon, theme, strings
  gradle/wrapper/            # Gradle 8.9 wrapper
```

## Toolchain

- Gradle 8.9, Android Gradle Plugin 8.7.3
- Kotlin 2.0.20, Compose BOM 2024.10.01
- compileSdk / targetSdk 35, minSdk 26, JVM target 17
