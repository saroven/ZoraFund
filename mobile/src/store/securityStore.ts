import { Platform } from 'react-native';
import { create } from 'zustand';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { generateUuid } from '../utils/uuid';

interface SecurityState {
  isBiometricsEnabled: boolean;
  isBiometricsSupported: boolean;
  isAppLocked: boolean;
  isAuthenticating: boolean;
  hasPin: boolean;
  failedPinAttempts: number;
  pinLockedUntil: number | null;
  initializeSecurity: () => Promise<void>;
  setBiometricsEnabled: (enabled: boolean) => Promise<void>;
  setUserPin: (pin: string | null) => Promise<void>;
  lockApp: () => void;
  unlockApp: () => void;
  resetSecurity: () => Promise<void>;
  authenticateWithBiometrics: () => Promise<boolean>;
  verifyPin: (enteredPin: string) => Promise<boolean>;
}

const BIOMETRICS_KEY = 'zorafund_biometrics_enabled';
const PIN_KEY = 'zorafund_user_pin';
const PIN_ATTEMPTS_KEY = 'zorafund_pin_failed_attempts';
const PIN_LOCK_UNTIL_KEY = 'zorafund_pin_locked_until';
const PIN_SALT_PREFIX = 'v1';

const MAX_PIN_ATTEMPTS = 10;
const BASE_PIN_LOCK_MS = 30 * 1000;
const MAX_PIN_LOCK_MS = 5 * 60 * 1000;

type PinCredential = string | null;

type ForcedLogoutHandler = () => Promise<void> | void;

let forcedLogoutHandler: ForcedLogoutHandler | null = null;

/**
 * Registered by `authStore` so exhausting the PIN attempts can terminate the
 * session. `authStore` already imports this module, so this module must not
 * import it back — same pattern as the api client's unauthorized handler.
 */
export function setForcedLogoutHandler(handler: ForcedLogoutHandler | null): void {
  forcedLogoutHandler = handler;
}

async function hashPin(pin: string, salt: string): Promise<string> {
  const digest = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${pin}`
  );
  return `${PIN_SALT_PREFIX}$${salt}$${digest}`;
}

function isHashedCredential(credential: PinCredential): boolean {
  return Boolean(credential && credential.split('$').length === 3);
}

const storage = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      try {
        return typeof window !== 'undefined' && window.sessionStorage
          ? window.sessionStorage.getItem(key)
          : null;
      } catch {
        return null;
      }
    }
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      try {
        if (typeof window !== 'undefined' && window.sessionStorage) {
          window.sessionStorage.setItem(key, value);
        }
      } catch {}
      return;
    }
    try {
      await SecureStore.setItemAsync(key, value);
    } catch {}
  },

  async deleteItem(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      try {
        if (typeof window !== 'undefined' && window.sessionStorage) {
          window.sessionStorage.removeItem(key);
        }
      } catch {}
      return;
    }
    try {
      await SecureStore.deleteItemAsync(key);
    } catch {}
  },
};

/**
 * Failed-attempt state is persisted, not just held in memory: otherwise
 * force-quitting the app between guesses resets the counter and the backoff,
 * leaving a 4-digit PIN effectively unthrottled.
 */
async function readPinThrottle(): Promise<{ attempts: number; lockedUntil: number | null }> {
  const storedAttempts = Number(await storage.getItem(PIN_ATTEMPTS_KEY));
  const storedLockUntil = Number(await storage.getItem(PIN_LOCK_UNTIL_KEY));
  const attempts = Number.isFinite(storedAttempts) && storedAttempts > 0 ? storedAttempts : 0;
  // An elapsed deadline stops throttling, but the attempt count survives so
  // the next failure resumes the backoff where it left off.
  const lockedUntil =
    Number.isFinite(storedLockUntil) && storedLockUntil > Date.now() ? storedLockUntil : null;
  return { attempts, lockedUntil };
}

async function persistPinThrottle(attempts: number, lockedUntil: number | null): Promise<void> {
  await storage.setItem(PIN_ATTEMPTS_KEY, String(attempts));
  if (lockedUntil === null) {
    await storage.deleteItem(PIN_LOCK_UNTIL_KEY);
    return;
  }
  await storage.setItem(PIN_LOCK_UNTIL_KEY, String(lockedUntil));
}

async function clearPinThrottle(): Promise<void> {
  await storage.deleteItem(PIN_ATTEMPTS_KEY);
  await storage.deleteItem(PIN_LOCK_UNTIL_KEY);
}

let cachedPinCredential: PinCredential = null;

export const useSecurityStore = create<SecurityState>((set, get) => ({
  isBiometricsEnabled: false,
  isBiometricsSupported: false,
  isAppLocked: false,
  isAuthenticating: false,
  hasPin: false,
  failedPinAttempts: 0,
  pinLockedUntil: null,

  initializeSecurity: async () => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      const supported = hasHardware && isEnrolled;

      const enabledStr = await storage.getItem(BIOMETRICS_KEY);
      const savedPin = await storage.getItem(PIN_KEY);
      cachedPinCredential = savedPin;
      const throttle = await readPinThrottle();

      // A stale ON flag can exist from before (toggle had no hardware guard):
      // treat as disabled and persist the correction on unsupported devices.
      const isEnabled = enabledStr === 'true' && supported;
      if (enabledStr === 'true' && !supported) {
        await storage.setItem(BIOMETRICS_KEY, 'false');
      }

      set({
        isBiometricsSupported: supported,
        isBiometricsEnabled: isEnabled,
        hasPin: Boolean(savedPin),
        failedPinAttempts: throttle.attempts,
        pinLockedUntil: throttle.lockedUntil,
        // Only lock when an unlock method actually exists — otherwise a
        // stale biometric flag (e.g. fingerprints removed from OS settings)
        // with no PIN would brick the app with no way to unlock.
        isAppLocked: (isEnabled && supported) || Boolean(savedPin),
      });
    } catch (e) {
      console.warn('Failed to initialize security store:', e);
    }
  },

  setBiometricsEnabled: async (enabled: boolean) => {
    set({ isBiometricsEnabled: enabled });
    await storage.setItem(BIOMETRICS_KEY, enabled ? 'true' : 'false');
  },

  setUserPin: async (pin: string | null) => {
    if (pin) {
      const credential = await hashPin(pin, generateUuid());
      cachedPinCredential = credential;
      await storage.setItem(PIN_KEY, credential);
      await clearPinThrottle();
      set({ hasPin: true, failedPinAttempts: 0, pinLockedUntil: null });
    } else {
      cachedPinCredential = null;
      await storage.deleteItem(PIN_KEY);
      await clearPinThrottle();
      set({ hasPin: false, failedPinAttempts: 0, pinLockedUntil: null });
    }
  },

  lockApp: () => {
    const { isBiometricsEnabled, isBiometricsSupported, hasPin } = get();
    if ((isBiometricsEnabled && isBiometricsSupported) || hasPin) {
      set({ isAppLocked: true });
    }
  },

  unlockApp: () => {
    set({ isAppLocked: false });
  },

  resetSecurity: async () => {
    // Called on logout / account switch: the PIN + biometric flag are
    // device-global keys, so without this the previous account's lock
    // (old PIN) would still guard — and unlock — the next account.
    await storage.deleteItem(BIOMETRICS_KEY);
    await storage.deleteItem(PIN_KEY);
    await clearPinThrottle();
    cachedPinCredential = null;
    set({
      isBiometricsEnabled: false,
      isBiometricsSupported: false,
      isAppLocked: false,
      isAuthenticating: false,
      hasPin: false,
      failedPinAttempts: 0,
      pinLockedUntil: null,
    });
  },

  authenticateWithBiometrics: async () => {
    const { isAuthenticating } = get();
    // Guard: expo-local-authentication ignores/drops overlapping
    // authenticateAsync calls — the 2nd call never opens the scanner.
    if (isAuthenticating) return false;

    try {
      if (Platform.OS === 'web') {
        // Web fallback simulation for local testing
        set({ isAppLocked: false });
        return true;
      }

      // Re-check hardware/enrollment right before prompting: right after
      // app resume the sensor can be momentarily busy, and calling
      // authenticateAsync then resolves silently without opening UI.
      const [hasHardware, isEnrolled] = await Promise.all([
        LocalAuthentication.hasHardwareAsync(),
        LocalAuthentication.isEnrolledAsync(),
      ]);
      if (!hasHardware || !isEnrolled) {
        console.warn('Biometric auth skipped: hardware unavailable or nothing enrolled');
        return false;
      }

      set({ isAuthenticating: true });
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock ZoraFund',
        fallbackLabel: 'Enter PIN',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });

      if (result.success) {
        set({ isAppLocked: false });
        return true;
      }
      // Known non-success cases: user_cancel, system_cancel (OS dismissed
      // the dialog, e.g. app went inactive), lockout, not_available.
      // Leave app locked so the user can retry via the button.
      if (__DEV__ && 'error' in result && result.error) {
        console.warn('Biometric auth not completed:', result.error);
      }
      return false;
    } catch (e) {
      console.warn('Biometric auth failed:', e);
      return false;
    } finally {
      set({ isAuthenticating: false });
    }
  },

  verifyPin: async (enteredPin: string) => {
    const { pinLockedUntil, failedPinAttempts } = get();
    if (pinLockedUntil && Date.now() < pinLockedUntil) return false;

    let credential = cachedPinCredential;
    if (credential === null) {
      credential = await storage.getItem(PIN_KEY);
      cachedPinCredential = credential;
    }
    if (!credential) return false;

    let matched = false;
    if (isHashedCredential(credential)) {
      const [, salt, expected] = credential.split('$');
      const digest = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        `${salt}:${enteredPin}`
      );
      matched = digest === expected;
    } else if (enteredPin === credential) {
      matched = true;
      const migrated = await hashPin(enteredPin, generateUuid());
      cachedPinCredential = migrated;
      await storage.setItem(PIN_KEY, migrated);
    }

    if (matched) {
      await clearPinThrottle();
      set({ isAppLocked: false, failedPinAttempts: 0, pinLockedUntil: null });
      return true;
    }

    const attempts = failedPinAttempts + 1;
    if (attempts >= MAX_PIN_ATTEMPTS) {
      // Exhausting the attempts must END THE SESSION, never remove the lock:
      // clearing the PIN here would leave the app unlocked with a still-valid
      // token, handing an attacker exactly what the lock exists to protect.
      if (forcedLogoutHandler) {
        await clearPinThrottle();
        set({ failedPinAttempts: 0, pinLockedUntil: null });
        await forcedLogoutHandler();
        return false;
      }
      // No handler registered: fail closed rather than granting access.
      const maxLockedUntil = Date.now() + MAX_PIN_LOCK_MS;
      await persistPinThrottle(attempts, maxLockedUntil);
      set({ isAppLocked: true, failedPinAttempts: attempts, pinLockedUntil: maxLockedUntil });
      return false;
    }

    const lockedUntil =
      Date.now() + Math.min(BASE_PIN_LOCK_MS * 2 ** (attempts - 1), MAX_PIN_LOCK_MS);
    await persistPinThrottle(attempts, lockedUntil);
    set({ failedPinAttempts: attempts, pinLockedUntil: lockedUntil });
    return false;
  },
}));
