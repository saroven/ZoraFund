# Quick-Start Mobile Build & Setup

For full details, see [docs/MOBILE_APP_BUILD_GUIDE.md](../docs/MOBILE_APP_BUILD_GUIDE.md).

## Quick Build Commands

```bash
# 1. Install dependencies
npm install

# 2. Check types & tests
npm run typecheck
npm test

# 3. Prebuild native Android project
npm run prebuild:android

# 4. Build release APK
npm run build:apk
```

Output APK will be located at:
`android/app/build/outputs/apk/release/app-release.apk`
