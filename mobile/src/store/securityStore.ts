import { Platform } from 'react-native';
import { create } from 'zustand';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

interface SecurityState {
  isBiometricsEnabled: boolean;
  isBiometricsSupported: boolean;
  isAppLocked: boolean;
  isAuthenticating: boolean;
  userPin: string | null;
  initializeSecurity: () => Promise<void>;
  setBiometricsEnabled: (enabled: boolean) => Promise<void>;
  setUserPin: (pin: string | null) => Promise<void>;
  lockApp: () => void;
  unlockApp: () => void;
  resetSecurity: () => Promise<void>;
  authenticateWithBiometrics: () => Promise<boolean>;
  verifyPin: (enteredPin: string) => boolean;
}

const BIOMETRICS_KEY = 'zorafund_biometrics_enabled';
const PIN_KEY = 'zorafund_user_pin';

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

export const useSecurityStore = create<SecurityState>((set, get) => ({
  isBiometricsEnabled: false,
  isBiometricsSupported: false,
  isAppLocked: false,
  isAuthenticating: false,
  userPin: null,

  initializeSecurity: async () => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      const supported = hasHardware && isEnrolled;

      const enabledStr = await storage.getItem(BIOMETRICS_KEY);
      const savedPin = await storage.getItem(PIN_KEY);

      // A stale ON flag can exist from before (toggle had no hardware guard):
      // treat as disabled and persist the correction on unsupported devices.
      const isEnabled = enabledStr === 'true' && supported;
      if (enabledStr === 'true' && !supported) {
        await storage.setItem(BIOMETRICS_KEY, 'false');
      }

      set({
        isBiometricsSupported: supported,
        isBiometricsEnabled: isEnabled,
        userPin: savedPin,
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
    set({ userPin: pin });
    if (pin) {
      await storage.setItem(PIN_KEY, pin);
    } else {
      await storage.deleteItem(PIN_KEY);
    }
  },

  lockApp: () => {
    const { isBiometricsEnabled, isBiometricsSupported, userPin } = get();
    if ((isBiometricsEnabled && isBiometricsSupported) || userPin) {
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
    set({
      isBiometricsEnabled: false,
      isBiometricsSupported: false,
      isAppLocked: false,
      isAuthenticating: false,
      userPin: null,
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

  verifyPin: (enteredPin: string) => {
    const { userPin } = get();
    if (userPin && enteredPin === userPin) {
      set({ isAppLocked: false });
      return true;
    }
    return false;
  },
}));
