import { Platform } from 'react-native';
import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { api, setAuthTokenProvider, setUnauthorizedHandler } from '../api/client';
import type { components } from '../api/schema';
import { useSecurityStore, setForcedLogoutHandler } from './securityStore';
import { clearQueryCache } from '../utils/queryPersister';
import { wipeDatabase } from '../db/client';
import { clearAllReceipts } from '../services/receiptStore';
import { runSessionResetters } from './sessionReset';
import { extractUser } from '../utils/extractUser';
import { useCurrencyStore } from './currencyStore';

export type User = components['schemas']['UserResource'] & {
  email_verified_at?: string | null;
  is_email_verified?: boolean;
  permissions?: string[];
  features?: Record<string, boolean>;
  is_pro?: boolean;
  tier?: string | null;
  subscription?: {
    plan?: string;
    slug?: string;
    tier?: string;
    max_accounts?: number;
    health_diagnostics_enabled?: boolean;
    receipt_uploads_enabled?: boolean;
    ai_insights_enabled?: boolean;
    report_exports_enabled?: boolean;
    recurring_rules_enabled?: boolean;
  };
};

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setSession: (token: string, user: User) => Promise<void>;
  updateUser: (user: Partial<User>) => void;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
  initializeAuth: () => Promise<void>;
}

const TOKEN_KEY = 'zorafund_auth_token';
const USER_KEY = 'zorafund_auth_user';

// Suppresses the global unauthorized handler during the silent background
// refreshProfile() inside initializeAuth. A 401 there means the server
// session expired while the app was closed — we keep the local session alive
// and let the user continue with cached data rather than kicking them out.
let suppressUnauthorizedDuringHydration = false;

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
    } catch (e) {
      console.warn('SecureStore write failed:', e);
    }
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
    } catch (e) {
      console.warn('SecureStore delete failed:', e);
    }
  },
};

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,

  setSession: async (token: string, user: User) => {
    // 1. Update in-memory Zustand state immediately to prevent navigation race conditions
    set({
      token,
      user,
      isAuthenticated: true,
      isLoading: false,
    });
    useCurrencyStore.getState().setCurrency(user?.currency);

    // 2. Persist to storage
    await storage.setItem(TOKEN_KEY, token);
    await storage.setItem(USER_KEY, JSON.stringify(user));
  },

  updateUser: (updatedFields: Partial<User>) => {
    const currentUser = get().user;
    if (!currentUser) return;
    const newUser = { ...currentUser, ...updatedFields };
    set({ user: newUser });
    if (updatedFields.currency !== undefined) {
      useCurrencyStore.getState().setCurrency(updatedFields.currency);
    }
    storage.setItem(USER_KEY, JSON.stringify(newUser)).catch(() => {});
  },

  refreshProfile: async () => {
    try {
      const response = await api.getProfile();
      const user = extractUser(response?.data);
      if (user && (user.name || user.email)) {
        get().updateUser(user);
      }
    } catch (e) {
      console.warn('Failed to refresh user profile from API:', e);
    }
  },

  logout: async () => {
    // Order matters: stop queued work first, then wipe persisted + in-memory
    // user state so a subsequent login can never observe it.
    try {
      await wipeDatabase();
    } catch (e) {
      console.warn('Failed to wipe local DB on logout:', e);
    }
    try {
      await clearAllReceipts();
    } catch (e) {
      console.warn('Failed to clear receipts on logout:', e);
    }
    try {
      await clearQueryCache();
    } catch (e) {
      console.warn('Failed to clear query cache on logout:', e);
    }

    await storage.deleteItem(TOKEN_KEY);
    await storage.deleteItem(USER_KEY);
    useCurrencyStore.getState().setCurrency(null);

    // Wipe app-lock state: PIN + biometric flag are stored under
    // device-global keys, otherwise the old account's lock password
    // would still work after signing into a new account on this device.
    try {
      await useSecurityStore.getState().resetSecurity();
    } catch (e) {
      console.warn('Failed to reset security state on logout:', e);
    }

    set({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
    });

    // Clear in-memory server state (React Query caches registered via
    // registerSessionResetter in app/_layout.tsx).
    try {
      await runSessionResetters();
    } catch (e) {
      console.warn('Failed to run session resetters on logout:', e);
    }
  },

  initializeAuth: async () => {
    try {
      const token = await storage.getItem(TOKEN_KEY);
      const userJson = await storage.getItem(USER_KEY);

      if (token && userJson) {
        const user = JSON.parse(userJson) as User;
        useCurrencyStore.getState().setCurrency(user?.currency);
        set({
          token,
          user,
          isAuthenticated: true,
          isLoading: false,
        });

        // Silently refresh permissions & feature flags from API in background.
        // Suppress the global 401→logout handler for this call only: if the
        // server session has expired, we keep the local cached session alive
        // rather than immediately booting the user to the login screen.
        suppressUnauthorizedDuringHydration = true;
        get()
          .refreshProfile()
          // refreshProfile is fully guarded internally (try/catch + console.warn);
          // this catch is a safety net in case it ever throws unexpectedly so the
          // finally always runs and the flag is never left stuck as true.
          .catch(() => {})
          .finally(() => {
            suppressUnauthorizedDuringHydration = false;
          });
        return;
      }
    } catch (e) {
      console.warn('Failed to restore auth session:', e);
    }

    set({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
    });
  },
}));

// Break the client <-> store import cycle: the api client calls back into
// the store through these registered accessors instead of importing it.
setAuthTokenProvider(() => useAuthStore.getState().token);
setUnauthorizedHandler(() => {
  // Don't log out during the silent background hydration refresh — a 401
  // there just means the server session expired while the app was closed.
  if (suppressUnauthorizedDuringHydration) return;
  useAuthStore.getState().logout();
});
// Too many failed PIN attempts ends the session outright — the user must sign
// in again with their password rather than the lock simply being removed.
setForcedLogoutHandler(async () => {
  await useAuthStore.getState().logout();
});
