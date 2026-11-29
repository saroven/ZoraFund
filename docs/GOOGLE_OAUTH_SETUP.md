# Google OAuth Credentials Setup Guide

This guide explains how to obtain Google OAuth 2.0 credentials from Google Cloud Console and configure ZoraFund (Web now, and Mobile in Phase 2).

---

## 1. Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/).
2. Click the project selector in the top bar → **New Project**.
3. Name it `ZoraFund` (or `ZoraFund Production` / `ZoraFund Dev`) and click **Create**.
4. Make sure the new project is selected in the top bar.

---

## 2. Configure the OAuth Consent Screen

1. In the left sidebar, navigate to **APIs & Services → OAuth consent screen** (or **Google Auth platform → Branding / Audience**).
2. Choose **External** (unless you only want internal Google Workspace users) and click **Create**.
3. Fill in **App information**:
   - **App name**: `ZoraFund`
   - **User support email**: Your support email address
   - **App logo**: (Optional) ZoraFund logo
   - **App domain**:
     - Application home page: `https://yourdomain.com`
     - Privacy policy link: `https://yourdomain.com/privacy`
     - Terms of service link: `https://yourdomain.com/terms`
   - **Authorized domains**: `yourdomain.com` (not required for `localhost` testing)
   - **Developer contact information**: Your email address
4. Click **Save and Continue**.
5. **Scopes**:
   - Click **Add or Remove Scopes**.
   - Select:
     - `openid`
     - `.../auth/userinfo.email`
     - `.../auth/userinfo.profile`
   - Click **Update → Save and Continue**.
6. **Test users** (while Publishing status is **Testing**):
   - Add the Gmail addresses of developers/testers who will sign in before you publish the app.
   - When ready for public users, go to **Audience** and click **Publish App** (note: `openid`, `email`, and `profile` are non-sensitive scopes and do not require Google's restricted-scope security audit).

---

## 3. Create Web OAuth 2.0 Credentials (Phase 1 — Required Now)

1. Go to **APIs & Services → Credentials** (or **Google Auth platform → Clients**).
2. Click **Create Credentials → OAuth client ID**.
3. Select **Application type**: **Web application**.
4. Name it `ZoraFund Web`.
5. Under **Authorized JavaScript origins**, add:
   - Local development (Docker Nginx): `http://localhost:8080`
   - Production (Wasmer): `https://zorafund.wasmer.app`
6. Under **Authorized redirect URIs**, add the exact callback URLs:
   - Local development (Docker Nginx): `http://localhost:8080/auth/google/callback`
   - Production (Wasmer): `https://zorafund.wasmer.app/auth/google/callback`
7. Click **Create**.
8. Copy the **Client ID** and **Client Secret**.

### Configure `.env`

Add the credentials to your local `.env` file (or Wasmer Environment Variables — **never commit `GOOGLE_CLIENT_SECRET` to git**):

**Local (`.env`)**:
```dotenv
APP_URL=http://localhost:8080
GOOGLE_CLIENT_ID="358993714228-quu8n69kcjqss6por3qu5bmotcf5eu1q.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="<your-google-client-secret>"
GOOGLE_REDIRECT_URI="${APP_URL}/auth/google/callback"
```

**Production (Wasmer Environment Variables)**:
```dotenv
APP_URL=https://zorafund.wasmer.app
GOOGLE_CLIENT_ID="358993714228-quu8n69kcjqss6por3qu5bmotcf5eu1q.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="<your-google-client-secret>"
GOOGLE_REDIRECT_URI="https://zorafund.wasmer.app/auth/google/callback"
```

> **Note**: In hosted dashboards like Wasmer, set `GOOGLE_REDIRECT_URI` to the **literal** `https://zorafund.wasmer.app/auth/google/callback` URL rather than `${APP_URL}/...`, as `${...}` interpolation is not always expanded outside `.env` files. After updating local `.env`, run:
> ```bash
> php artisan config:clear
> ```

---

## 4. Create Mobile OAuth Credentials (Phase 2 — Mobile App)

To enable Google Sign-In in the Expo/React Native mobile app (`@react-native-google-signin/google-signin` + `POST /api/v1/auth/google`), create platform-specific OAuth Client IDs in the **same Google Cloud project**:

### A. Android OAuth Client ID
1. Go to **Credentials → Create Credentials → OAuth client ID**.
2. Select **Application type**: **Android**.
3. **Package name**: `com.zorafund.app` (must match `expo.android.package` in `mobile/app.json`).
4. **SHA-1 certificate fingerprint**:
   - **Debug keystore** (`mobile/android/app/debug.keystore`):
     - Current SHA-1: `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`
     - Command:
       ```bash
       keytool -list -v -keystore mobile/android/app/debug.keystore -alias androiddebugkey -storepass android -keypass android | grep SHA1
       ```
   - **Release / EAS keystore**: Obtain from `eas credentials` or your upload keystore, plus the **App signing key certificate** SHA-1 from **Google Play Console → Setup → App signing**.
   - Create separate Android OAuth Client IDs if you have both debug and release SHA-1s.

### B. iOS OAuth Client ID (if targeting iOS)
1. Select **Application type**: **iOS**.
2. **Bundle ID**: `com.zorafund.app` (must match `expo.ios.bundleIdentifier` in `mobile/app.json`).

### C. Mobile & Backend Environment Variables
- **Backend `.env`**:
  ```dotenv
  GOOGLE_ANDROID_CLIENT_ID="your-android-client-id.apps.googleusercontent.com"
  GOOGLE_IOS_CLIENT_ID="your-ios-client-id.apps.googleusercontent.com"
  ```
- **Mobile `mobile/.env`**:
  - Pass the **Web Client ID** (`GOOGLE_CLIENT_ID`) as `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` so Google issues an `idToken` that the Laravel backend can verify.
  ```dotenv
  EXPO_PUBLIC_API_URL=https://zorafund.wasmer.app
  EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID="358993714228-quu8n69kcjqss6por3qu5bmotcf5eu1q.apps.googleusercontent.com"
  ```
- **Native Build Note**: `@react-native-google-signin/google-signin` requires a native build (`npm run mobile:android` / `npx expo prebuild` / EAS dev build) and does **not** run in Expo Go.

---

## 5. Troubleshooting

| Error | Cause | Fix |
| :--- | :--- | :--- |
| `Error 400: redirect_uri_mismatch` | `GOOGLE_REDIRECT_URI` does not exactly match Google Cloud Console | Check `APP_URL`, `http` vs `https`, port number, and trailing slashes. |
| `Error 403: access_denied` (App not verified) | App is in **Testing** mode and user is not in **Test users** | Add the user's Gmail to **Test users** or click **Publish App**. |
| `Your Google sign-in session expired` | `InvalidStateException` from session cookie mismatch | Ensure `SESSION_DOMAIN` matches your host and cookies are not blocked. |
| `DEVELOPER_ERROR (10)` on Android (Phase 2) | Missing or wrong SHA-1 fingerprint or package name | Verify `com.zorafund.app` and add both debug and Play Console SHA-1s. |
