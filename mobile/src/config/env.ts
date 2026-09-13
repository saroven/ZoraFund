import { Platform } from 'react-native';

/**
 * Resolves the API base URL directly from environment configuration (.env EXPO_PUBLIC_API_URL).
 * Translates localhost -> 10.0.2.2 automatically for Android Emulator testing.
 */
export function getApiBaseUrl(): string {
  const url = process.env.EXPO_PUBLIC_API_URL || '';
  const cleanUrl = url.replace(/\/+$/, '');

  if (Platform.OS === 'android' && (cleanUrl.includes('localhost') || cleanUrl.includes('127.0.0.1'))) {
    return cleanUrl.replace(/localhost|127\.0\.0\.1/, '10.0.2.2');
  }

  return cleanUrl;
}
