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
import { countPendingOutbox, flushOutbox } from '../sync/outbox';
import { useToastStore } from './toastStore';

export type User = components['schemas']['UserResource'] & {
  email_verified_at?: string | null;
  is_email_verified?: boolean;
  has_password?: boolean;
  auth_provider?: string;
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

export interface LastAccount {
  email: string;
  name?: string | null;
  avatar_url?: string | null;
}

interface AuthState {
  user: User | null;
  token: string | null;
  lastAccount: LastAccount | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setSession: (token: string, user: User) => Promise<void>;
  updateUser: (user: Partial<User>) => void;
  refreshProfile: () => Promise<void>;
  clearLastAccount: () => Promise<void>;
  logout: () => Promise<void>;
  initializeAuth: () => Promise<void>;
}

const TOKEN_KEY = 'zorafund_auth_token';
const USER_KEY = 'zorafund_auth_user';
const LAST_ACCOUNT_KEY = 'zorafund_last_account';
const TOKEN_ISSUED_AT_KEY = 'zorafund_token_issued_at';
const TOKEN_REFRESH_THRESHOLD_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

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
      await new Promise((r) => setTimeout(r, 150));
      try {
        return await SecureStore.getItemAsync(key);
      } catch {
        return null;
      }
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
  lastAccount: null,
  isLoading: true,
  isAuthenticated: false,

  setSession: async (token: string, user: User) => {
    const lastAccount: LastAccount = {
      email: user.email ?? '',
      name: user.name ?? null,
      avatar_url: user.avatar_url ?? null,
    };

    // 1. Update in-memory Zustand state immediately to prevent navigation race conditions
    set({
      token,
      user,
      lastAccount: lastAccount.email ? lastAccount : get().lastAccount,
      isAuthenticated: true,
      isLoading: false,
    });

    // 2. Persist to storage
    await storage.setItem(TOKEN_KEY, token);
    await storage.setItem(USER_KEY, JSON.stringify(user));
    await storage.setItem(TOKEN_ISSUED_AT_KEY, String(Date.now()));
    if (lastAccount.email) {
      await storage.setItem(LAST_ACCOUNT_KEY, JSON.stringify(lastAccount));
    }
  },

  clearLastAccount: async () => {
    set({ lastAccount: null });
    await storage.deleteItem(LAST_ACCOUNT_KEY);
  },

  updateUser: (updatedFields: Partial<User>) => {
    const currentUser = get().user;
    if (!currentUser) return;
    const newUser = { ...currentUser, ...updatedFields };
    set({ user: newUser });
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
    // Best-effort flush of any pending offline/outbox mutations before wiping local DB.
    let hasUnsyncedMutations = false;
    if (get().token) {
      try {
        await flushOutbox();
      } catch (e) {
        console.warn('Pre-logout outbox flush skipped:', e);
      }
    }
    try {
      hasUnsyncedMutations = (await countPendingOutbox()) > 0;
    } catch {
      hasUnsyncedMutations = false;
    }
    // Only wipe local DB when no unsynced outbox mutations remain so offline/401
    // sessions do not permanently destroy unpushed user edits.
    if (!hasUnsyncedMutations) {
      try {
        await wipeDatabase();
      } catch (e) {
        console.warn('Failed to wipe local DB on logout:', e);
      }
    } else {
      console.warn('Preserving local database on logout because unsynced outbox mutations remain.');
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
    await storage.deleteItem(TOKEN_ISSUED_AT_KEY);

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
    let restoredLastAccount: LastAccount | null = null;
    try {
      const lastJson = await storage.getItem(LAST_ACCOUNT_KEY);
      if (lastJson) {
        restoredLastAccount = JSON.parse(lastJson) as LastAccount;
      }
    } catch {}

    try {
      const token = await storage.getItem(TOKEN_KEY);
      const userJson = await storage.getItem(USER_KEY);

      if (token && userJson) {
        const user = JSON.parse(userJson) as User;
        const lastAccount: LastAccount | null =
          restoredLastAccount ??
          (user.email ? { email: user.email, name: user.name ?? null, avatar_url: user.avatar_url ?? null } : null);
        set({
          token,
          user,
          lastAccount,
          isAuthenticated: true,
          isLoading: false,
        });

        // Silently refresh profile and rotate token if older than 7 days
        get().refreshProfile().catch(() => {});
        storage.getItem(TOKEN_ISSUED_AT_KEY).then((issuedStr) => {
          const issuedAt = Number(issuedStr || 0);
          if (!issuedAt) {
            void storage.setItem(TOKEN_ISSUED_AT_KEY, String(Date.now()));
            return;
          }
          if (Date.now() - issuedAt > TOKEN_REFRESH_THRESHOLD_MS) {
            api.refreshToken()
              .then((res) => {
                const nextToken = res?.data?.token;
                const nextUser = (res?.data?.user as User | undefined) ?? get().user;
                if (nextToken && nextUser) {
                  void get().setSession(nextToken, nextUser);
                }
              })
              .catch(() => {});
          }
        }).catch(() => {});
        return;
      }
    } catch (e) {
      console.warn('Failed to restore auth session:', e);
    }

    set({
      user: null,
      token: null,
      lastAccount: restoredLastAccount,
      isAuthenticated: false,
      isLoading: false,
    });
  },
}));

// Break the client <-> store import cycle: the api client calls back into
// the store through these registered accessors instead of importing it.
setAuthTokenProvider(() => useAuthStore.getState().token);
setUnauthorizedHandler(() => {
  useToastStore.getState().showToast({
    type: 'warning',
    title: 'Session Expired',
    message: 'Your session expired. Please sign in again.',
  });
  useAuthStore.getState().logout();
});
// Too many failed PIN attempts ends the session outright — the user must sign
// in again with their password rather than the lock simply being removed.
setForcedLogoutHandler(async () => {
  await useAuthStore.getState().logout();
});
