import { Platform } from 'react-native';
import { create } from 'zustand';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

interface SecurityState {
  isBiometricsEnabled: boolean;
  isBiometricsSupported: boolean;
  isAppLocked: boolean;
  userPin: string | null;
  initializeSecurity: () => Promise<void>;
  setBiometricsEnabled: (enabled: boolean) => Promise<void>;
  setUserPin: (pin: string | null) => Promise<void>;
  lockApp: () => void;
  unlockApp: () => void;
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
  userPin: null,

  initializeSecurity: async () => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      const supported = hasHardware && isEnrolled;

      const enabledStr = await storage.getItem(BIOMETRICS_KEY);
      const savedPin = await storage.getItem(PIN_KEY);

      const isEnabled = enabledStr === 'true';

      set({
        isBiometricsSupported: supported,
        isBiometricsEnabled: isEnabled,
        userPin: savedPin,
        isAppLocked: isEnabled || Boolean(savedPin),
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
    const { isBiometricsEnabled, userPin } = get();
    if (isBiometricsEnabled || userPin) {
      set({ isAppLocked: true });
    }
  },

  unlockApp: () => {
    set({ isAppLocked: false });
  },

  authenticateWithBiometrics: async () => {
    try {
      if (Platform.OS === 'web') {
        // Web fallback simulation for local testing
        set({ isAppLocked: false });
        return true;
      }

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
      return false;
    } catch (e) {
      console.warn('Biometric auth failed:', e);
      return false;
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
