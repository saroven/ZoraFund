import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

/** Minimal surface used from an optional MMKV instance (dependency not installed). */
interface MmkvLike {
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
  delete(key: string): void;
}

/** Deprecated MMKV wiring — no `react-native-mmkv` dependency installed (M14).
 *  `fastAsyncStorage` falls back to AsyncStorage. Do not rely on sync MMKV path. */
let mmkvInstance: MmkvLike | null = null;

/**
 * Wiring point if `react-native-mmkv` is ever added (see M14 audit).
 * Exposed so the fast path stays testable without the native module.
 */
export function setMmkvInstance(instance: MmkvLike | null): void {
  mmkvInstance = instance;
}

// Synchronous / high-performance storage wrapper
export const mmkvStorage = {
  getItem: (key: string): string | null => {
    if (mmkvInstance && Platform.OS !== 'web') {
      try {
        return mmkvInstance.getString(key) ?? null;
      } catch {
        return null;
      }
    }
    return null;
  },
  setItem: (key: string, value: string): void => {
    if (mmkvInstance && Platform.OS !== 'web') {
      try {
        mmkvInstance.set(key, value);
        return;
      } catch {
        // fallback
      }
    }
    AsyncStorage.setItem(key, value).catch(() => {});
  },
  removeItem: (key: string): void => {
    if (mmkvInstance && Platform.OS !== 'web') {
      try {
        mmkvInstance.delete(key);
        return;
      } catch {
        // fallback
      }
    }
    AsyncStorage.removeItem(key).catch(() => {});
  },
};

// Async wrapper for Zustand persisters & TanStack Query persister
export const fastAsyncStorage = {
  getItem: async (key: string): Promise<string | null> => {
    const syncVal = mmkvStorage.getItem(key);
    if (syncVal !== null) return syncVal;
    return AsyncStorage.getItem(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    mmkvStorage.setItem(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    mmkvStorage.removeItem(key);
  },
};
