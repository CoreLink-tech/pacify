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

- Triggers: push to `main` / tags `v*`, pull requests, and manual dispatch — only when files under `android/**` or the workflow itself change.
- **Pull requests:** unit tests + `assembleDebug` only. No signing, no artifact upload, no GitHub Release.
- **Push to main / tags / workflow_dispatch:** unit tests, then a signed release APK. Requires repository secrets `KEYSTORE_BASE64` and `KEYSTORE_PASSWORD` (see below). Fails early with a clear message if either is missing. Publishes a GitHub Release with the APK.

The Next.js app is unaffected: it still builds and deploys via Vercel as before.

## Release signing

Release builds are signed with a keystore stored only in GitHub Actions secrets. Never commit `.jks`, `.keystore`, or password files (they are gitignored).

### 1. Generate a keystore

On a machine with JDK 17 (desktop or Termux on Android):

```bash
# Termux only:
pkg install openjdk-17

keytool -genkeypair -v \
  -keystore pacify-release.jks \
  -alias pacify \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -storepass 'YOUR_STRONG_PASSWORD' \
  -keypass 'YOUR_STRONG_PASSWORD' \
  -dname "CN=PACIFY, O=ZenLink Technologies, C=NG"
```

Use the **same** password for store and key (the workflow expects one password).

### 2. Encode the keystore

```bash
# Linux / Termux (no line wraps):
base64 -w0 pacify-release.jks > pacify-release.jks.b64

# macOS:
base64 -i pacify-release.jks -o pacify-release.jks.b64
```

### 3. Set GitHub repository secrets

In the repo → **Settings → Secrets and variables → Actions**:

| Secret name           | Value                                              |
|-----------------------|----------------------------------------------------|
| `KEYSTORE_BASE64`     | full contents of `pacify-release.jks.b64`          |
| `KEYSTORE_PASSWORD`   | the password you passed to `-storepass` / `-keypass` |

Keep a secure offline backup of the `.jks` and password. If the key is lost, existing installs cannot be updated in place.

## Layout

```
android/
  app/src/main/java/tech/corelink/pacify/
    MainActivity.kt          # single activity, Compose host
    PacifyApplication.kt
    data/                    # API client, session, stores
    ui/
      screen/                # Compose screens
      theme/                 # Color.kt, Theme.kt (PACIFY palette)
  app/src/main/res/          # launcher icon, theme, strings
  gradle/wrapper/            # Gradle 8.9 wrapper
```

## Toolchain

- Gradle 8.9, Android Gradle Plugin 8.7.3
- Kotlin 2.0.20, Compose BOM 2024.10.01
- compileSdk / targetSdk 35, minSdk 26, JVM target 17
