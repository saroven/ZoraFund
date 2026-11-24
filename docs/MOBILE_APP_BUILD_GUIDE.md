# ZoraFund Mobile App: Build & Setup Guide

This guide provides instructions for setting up the environment, configuring the backend URL, and compiling standalone Android APK packages for the **ZoraFund** mobile application (`mobile/`).

---

## 1. Prerequisites & Toolchain Setup

### System Requirements (Linux / Ubuntu / Debian)
- **Node.js**: v20.x or v22.x (`node -v`)
- **npm**: v10+ (`npm -v`)
- **Java Development Kit**: OpenJDK 17 (`openjdk-17-jdk`)
- **Android SDK**: Build Tools `35.0.0` & Platform `android-35`

### One-Time Environment Installation
```bash
# 1. Install Java 17
sudo apt-get update && sudo apt-get install -y openjdk-17-jdk

# Verify Java version (must be OpenJDK 17)
java -version

# 2. Download and set up Android Command-Line Tools
mkdir -p ~/Android/Sdk/cmdline-tools
wget -q -O /tmp/cmdline-tools.zip https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip
unzip -q /tmp/cmdline-tools.zip -d /tmp/cmdline-tools-extracted
rm -rf ~/Android/Sdk/cmdline-tools/latest
mv /tmp/cmdline-tools-extracted/cmdline-tools ~/Android/Sdk/cmdline-tools/latest
rm -rf /tmp/cmdline-tools.zip /tmp/cmdline-tools-extracted

# 3. Accept Android SDK Licenses
yes | ~/Android/Sdk/cmdline-tools/latest/bin/sdkmanager --sdk_root=$HOME/Android/Sdk --licenses

# 4. Install required platforms, build-tools, and platform-tools
~/Android/Sdk/cmdline-tools/latest/bin/sdkmanager --sdk_root=$HOME/Android/Sdk \
  "platform-tools" \
  "platforms;android-35" \
  "build-tools;35.0.0" \
  "ndk;26.1.10909125"
```

### Configure Shell Environment (`~/.bashrc` or `~/.zshrc`)
Add these lines to your shell profile:
```bash
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH
```
Then run `source ~/.bashrc`.

---

## 2. Project & Environment Configuration

### Backend API URL
The mobile app communicates with the Laravel backend using `EXPO_PUBLIC_API_URL`.

Create or edit `mobile/.env`:
```bash
cd mobile
cp .env.example .env
```

Set the target backend URL:
- **Production (Wasmer Edge)**:
  ```env
  EXPO_PUBLIC_API_URL=https://zorafund.wasmer.app
  ```
- **Local Development (Android Emulator)**:
  ```env
  EXPO_PUBLIC_API_URL=http://10.0.2.2:8000
  ```
- **Local Development (Physical Device on same Wi-Fi)**:
  ```env
  EXPO_PUBLIC_API_URL=http://192.168.1.X:8000
  ```

### EAS Profiles (`mobile/eas.json`)
The build profiles (`preview`, `preview-local`, `production-apk`) are configured to package standalone `.apk` files pointing to `https://zorafund.wasmer.app`.

---

## 3. Install Dependencies & Pre-flight Checks

Before building, verify code health and TypeScript types:

```bash
cd mobile

# 1. Install dependencies
npm install

# 2. Check TypeScript types
npm run typecheck

# 3. Run full test suite (35 suites / 240 tests)
npm test
```

---

## 4. Building the Android Release APK

### Method A: Local Gradle Build (Recommended — 100% Offline / No Account Needed)

This compiles the release APK directly on your machine.

#### Step 1: Prebuild Native Android Project
```bash
cd mobile
npm run prebuild:android
```
*Note: This generates the native `mobile/android/` project containing Gradle scripts and native libraries (Drizzle op-sqlite, Expo modules).*

#### Step 2: Ensure `local.properties` exists
Verify that `mobile/android/local.properties` specifies your SDK directory:
```properties
sdk.dir=/home/saroven/Android/Sdk
```

#### Step 3: Compile the Release APK
```bash
cd mobile
npm run build:apk
# Or directly:
# cd mobile/android && ./gradlew assembleRelease --no-daemon
```

#### Output Location:
Upon build success, the standalone APK will be generated at:
```text
mobile/android/app/build/outputs/apk/release/app-release.apk
```

---

### Method B: Expo Cloud Build (EAS Build)

If you prefer building in Expo's cloud infrastructure:

```bash
cd mobile

# 1. Log in to your Expo account
npx eas-cli login

# 2. Trigger cloud preview build
npx eas-cli build -p android --profile preview
```
Once completed, EAS will provide a direct download link and QR code to install the APK directly on your mobile device.

---

## 5. Installing the APK on Your Device

### Option 1: Via USB using ADB
Connect your phone with USB Debugging enabled:
```bash
adb install -r mobile/android/app/build/outputs/apk/release/app-release.apk
```

### Option 2: Direct Phone Download
Transfer the file to your phone:
- Send via Telegram Saved Messages / WhatsApp / Google Drive
- Or copy via USB file transfer
- Open the `.apk` on your phone and tap **Install** (allow "Install from unknown sources" if prompted).

---

## 6. Common Troubleshooting

| Issue | Cause | Fix |
| :--- | :--- | :--- |
| `SDK location not found` | Missing `local.properties` or `ANDROID_HOME` | Create `mobile/android/local.properties` with `sdk.dir=/home/<user>/Android/Sdk`. |
| `Unsupported class file major version` | Incompatible Java version | Run `java -version`. Ensure OpenJDK 17 is active (`sudo update-alternatives --config java`). |
| `EXPO_PUBLIC_API_URL must use https: in release builds` | `mobile/.env` has `http://` | Change URL to `https://...` for release builds, or run in `__DEV__` mode. |
| Gradle Daemon memory crash | System low on RAM | Pass `--no-daemon` and set `org.gradle.jvmargs=-Xmx2048m` in `gradle.properties`. |
| `typeHygiene` test fails | Explicit `any` in TypeScript files | Avoid `any`; use `unknown` or define an explicit TypeScript interface. |
