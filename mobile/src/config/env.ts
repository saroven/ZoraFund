import { Platform } from 'react-native';

/**
 * Resolves the API base URL directly from environment configuration (.env EXPO_PUBLIC_API_URL).
 * Translates localhost -> 10.0.2.2 automatically for Android Emulator testing.
 */
export function getApiBaseUrl(): string {
  const url = process.env.EXPO_PUBLIC_API_URL || '';
  const cleanUrl = url.replace(/\/+$/, '');

  if (!cleanUrl) {
    const message =
      '[env] EXPO_PUBLIC_API_URL is missing. Set it in mobile/.env (see .env.example) or EAS Secrets.';
    if (__DEV__) {
      throw new Error(message);
    }
    // eslint-disable-next-line no-console
    console.error(message);
    return cleanUrl;
  }

  if (!__DEV__ && cleanUrl.startsWith('http://')) {
    // eslint-disable-next-line no-console
    console.error('[env] EXPO_PUBLIC_API_URL must use https: in release builds.');
  }

  if (Platform.OS === 'android' && (cleanUrl.includes('localhost') || cleanUrl.includes('127.0.0.1'))) {
    return cleanUrl.replace(/localhost|127\.0\.0\.1/, '10.0.2.2');
  }

  return cleanUrl;
}
