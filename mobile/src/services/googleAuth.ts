import { Platform } from 'react-native';
import {
  GoogleSignin,
  statusCodes,
  isErrorWithCode,
  isSuccessResponse,
} from '@react-native-google-signin/google-signin';

let configured = false;

function getWebClientId(): string {
  return (process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '').trim();
}

function getIosClientId(): string | undefined {
  const id = (process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '').trim();
  return id || undefined;
}

export function isGoogleAuthConfigured(): boolean {
  return Platform.OS !== 'web' && getWebClientId().length > 0;
}

function ensureConfigured(): void {
  if (configured) return;
  const webClientId = getWebClientId();
  if (!webClientId) {
    throw new Error('Google Sign-In is not configured (missing EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID).');
  }
  GoogleSignin.configure({
    webClientId,
    iosClientId: getIosClientId(),
    offlineAccess: false,
  });
  configured = true;
}

/**
 * Prompt the native Google account picker and return the Google ID token.
 * Returns `null` if the user cancelled the prompt.
 */
export async function promptGoogleSignIn(): Promise<{ idToken: string } | null> {
  ensureConfigured();

  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();

    if (!isSuccessResponse(response)) {
      return null;
    }

    const idToken = response.data.idToken;
    if (!idToken) {
      throw new Error('Google did not return an ID token. Check EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID.');
    }

    return { idToken };
  } catch (error) {
    if (isErrorWithCode(error)) {
      switch (error.code) {
        case statusCodes.SIGN_IN_CANCELLED:
          return null;
        case statusCodes.IN_PROGRESS:
          return null;
        case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
          throw new Error('Google Play Services is not available or needs an update on this device.');
        default:
          throw new Error(error.message || 'Google Sign-In failed. Please try again.');
      }
    }
    throw error;
  }
}
