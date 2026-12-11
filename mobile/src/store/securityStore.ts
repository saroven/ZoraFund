import { Platform } from 'react-native';
import { create } from 'zustand';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { pbkdf2 } from '@noble/hashes/pbkdf2.js';
import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import { generateUuid } from '../utils/uuid';

interface SecurityState {
  isBiometricsEnabled: boolean;
  isBiometricsSupported: boolean;
  isAppLocked: boolean;
  isAuthenticating: boolean;
  hasPin: boolean;
  failedPinAttempts: number;
  pinLockedUntil: number | null;
  isMasked: boolean;
  lastBackgroundAt: number | null;
  initializeSecurity: () => Promise<void>;
  refreshBiometricsSupport: () => Promise<boolean>;
  setBiometricsEnabled: (enabled: boolean) => Promise<void>;
  setUserPin: (pin: string | null) => Promise<void>;
  togglePrivacyMask: () => void;
  markBackgrounded: () => void;
  lockIfGraceExpired: (graceMs?: number) => void;
  lockApp: () => void;
  unlockApp: () => void;
  resetSecurity: () => Promise<void>;
  authenticateWithBiometrics: (promptMessage?: string) => Promise<boolean>;
  verifyPin: (enteredPin: string) => Promise<boolean>;
}

const BIOMETRICS_KEY = 'zorafund_biometrics_enabled';
const PIN_KEY = 'zorafund_user_pin';
const PRIVACY_MASK_KEY = 'zorafund_privacy_mask_enabled';
const PIN_ATTEMPTS_KEY = 'zorafund_pin_failed_attempts';
const PIN_LOCK_UNTIL_KEY = 'zorafund_pin_locked_until';
const PIN_HASH_PREFIX = 'v2';
/**
 * A 4-digit PIN only has 10,000 possible values, so no iteration count makes
 * it resistant to offline brute force the way a real password's would — the
 * actual protection is the lockout in verifyPin below. This is defense in
 * depth against a fast single-round hash being trivially rainbow-tabled if
 * SecureStore is ever bypassed (rooted device, backup extraction), while
 * staying fast enough not to add noticeable latency to interactive unlock.
 */
const PIN_PBKDF2_ITERATIONS = 10_000;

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

function hashPin(pin: string, salt: string): string {
  const derived = pbkdf2(sha256, pin, salt, { c: PIN_PBKDF2_ITERATIONS, dkLen: 32 });
  return `${PIN_HASH_PREFIX}$${salt}$${bytesToHex(derived)}`;
}

/**
 * Same PBKDF2-HMAC-SHA256 output as hashPin (single 32-byte block), but
 * yields to the event loop every chunk so the synchronous noble pbkdf2
 * cannot starve rendering — interactive unlock must paint the 4th dot
 * and stay responsive while hashing.
 */
async function hashPinAsync(pin: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const password = enc.encode(pin);
  const block = new Uint8Array(enc.encode(salt).length + 4);
  block.set(enc.encode(salt), 0);
  block.set([0, 0, 0, 1], enc.encode(salt).length);

  let u = hmac(sha256, password, block);
  const derived = new Uint8Array(u);
  const CHUNK = 1000;
  for (let i = 1; i < PIN_PBKDF2_ITERATIONS; i++) {
    u = hmac(sha256, password, u);
    for (let j = 0; j < derived.length; j++) {
      derived[j] ^= u[j];
    }
    if (i % CHUNK === 0) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }
  return `${PIN_HASH_PREFIX}$${salt}$${bytesToHex(derived)}`;
}

function isHashedCredential(credential: PinCredential): boolean {
  return Boolean(
    credential && credential.startsWith(`${PIN_HASH_PREFIX}$`) && credential.split('$').length === 3
  );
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

async function checkBiometricAvailability(): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  let hasHardware = false;
  let isEnrolled = false;
  let enrolledLevel = 0;
  let weakLevel = 2;

  try {
    hasHardware = await LocalAuthentication.hasHardwareAsync();
  } catch {
    hasHardware = false;
  }
  try {
    isEnrolled = await LocalAuthentication.isEnrolledAsync();
  } catch {
    isEnrolled = false;
  }
  try {
    if (typeof LocalAuthentication.getEnrolledLevelAsync === 'function') {
      enrolledLevel = await LocalAuthentication.getEnrolledLevelAsync();
    }
    weakLevel = LocalAuthentication.SecurityLevel?.BIOMETRIC_WEAK ?? 2;
  } catch {
    enrolledLevel = 0;
  }

  return hasHardware && (isEnrolled || enrolledLevel >= weakLevel);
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
  isMasked: false,
  lastBackgroundAt: null,

  refreshBiometricsSupport: async () => {
    const supported = await checkBiometricAvailability();
    if (supported !== get().isBiometricsSupported) {
      set({ isBiometricsSupported: supported });
    }
    return supported;
  },

  initializeSecurity: async () => {
    try {
      const supported = await checkBiometricAvailability();

      const enabledStr = await storage.getItem(BIOMETRICS_KEY);
      const maskedStr = await storage.getItem(PRIVACY_MASK_KEY);
      let savedPin = await storage.getItem(PIN_KEY);
      // A credential in an older hash format can never verify correctly
      // again once hashPin's algorithm changes — left in place, it would
      // silently burn through the user's failed-attempt budget on their
      // *correct* PIN and force a lockout/logout. Clear it instead and fall
      // back to "no PIN set" so the app stays reachable via biometrics (if
      // enabled) or the login screen, and the user can set a fresh PIN.
      if (savedPin && !isHashedCredential(savedPin)) {
        await storage.deleteItem(PIN_KEY);
        savedPin = null;
      }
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
        isMasked: maskedStr === 'true',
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

  togglePrivacyMask: () => {
    const nextMasked = !get().isMasked;
    set({ isMasked: nextMasked });
    void storage.setItem(PRIVACY_MASK_KEY, nextMasked ? 'true' : 'false');
  },

  setBiometricsEnabled: async (enabled: boolean) => {
    if (enabled && !get().isBiometricsSupported) {
      return;
    }
    set({ isBiometricsEnabled: enabled });
    await storage.setItem(BIOMETRICS_KEY, enabled ? 'true' : 'false');
  },

  setUserPin: async (pin: string | null) => {
    if (pin) {
      const credential = hashPin(pin, generateUuid());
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

  markBackgrounded: () => {
    set({ lastBackgroundAt: Date.now() });
  },

  lockIfGraceExpired: (graceMs = 60_000) => {
    const { lastBackgroundAt } = get();
    set({ lastBackgroundAt: null });
    if (lastBackgroundAt != null && Date.now() - lastBackgroundAt >= graceMs) {
      get().lockApp();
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

  authenticateWithBiometrics: async (promptMessage?: string) => {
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
      const supported = await checkBiometricAvailability();
      if (!supported) {
        console.warn('Biometric auth skipped: hardware unavailable or nothing enrolled');
        return false;
      }

      set({ isAuthenticating: true });
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: promptMessage ?? 'Unlock ZoraFund',
        fallbackLabel: 'Enter PIN',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
        biometricsSecurityLevel: 'weak',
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
    // Not just a null check: initializeSecurity clears any credential in an
    // older hash format on load, but verifyPin can run before that has had a
    // chance to (or against a value read fresh from storage above) — fail
    // closed rather than crash on `credential.split('$')` if the shape is
    // ever unexpected.
    if (!credential || !isHashedCredential(credential)) return false;

    const [, salt, expectedDigest] = credential.split('$');
    const [, , enteredDigest] = (await hashPinAsync(enteredPin, salt)).split('$');
    const matched = enteredDigest === expectedDigest;

    if (matched) {
      // Unlock first; throttle cleanup is bookkeeping, not worth blocking on.
      set({ isAppLocked: false, failedPinAttempts: 0, pinLockedUntil: null });
      void clearPinThrottle().catch(() => {});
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
