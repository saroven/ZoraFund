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
import { flushOutbox } from '../sync/outbox';
import { bindGuestWorkspace, type BindResult } from '../sync/bind';
import { generateUuid } from '../utils/uuid';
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
  is_guest?: boolean;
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
  /** Device-local workspace identity; local rows are scoped by this, never by the server user id. */
  workspaceId: string | null;
  /** True when running offline-only without a server account. */
  isGuest: boolean;
  /** Local rows belong to a previous account whose token is gone; sign-in required to recover. */
  hasOrphanedData: boolean;
  hasPendingBind: boolean;
  pendingBindUserId: string | null;
  setSession: (token: string, user: User) => Promise<void>;
  updateUser: (user: Partial<User>) => void;
  refreshProfile: () => Promise<void>;
  clearLastAccount: () => Promise<void>;
  logout: () => Promise<void>;
  initializeAuth: () => Promise<void>;
  enterOfflineMode: () => Promise<void>;
  markOrphanedData: () => void;
  markPendingBind: (userId?: string) => Promise<void>;
  bindGuestData: () => Promise<BindResult | null>;
}

const TOKEN_KEY = 'zorafund_auth_token';
const USER_KEY = 'zorafund_auth_user';
const LAST_ACCOUNT_KEY = 'zorafund_last_account';
const TOKEN_ISSUED_AT_KEY = 'zorafund_token_issued_at';
const WORKSPACE_KEY = 'zorafund_workspace_id';
const PENDING_BIND_KEY = 'zorafund_pending_bind';

function makeGuestUser(workspaceId: string): User {
  return {
    id: workspaceId,
    name: 'Offline profile',
    email: '',
    currency: 'BDT',
    is_guest: true,
  } as User;
}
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

let bindInFlight: Promise<BindResult | null> | null = null;
let bindRetryTimer: ReturnType<typeof setTimeout> | null = null;
let bindAttempts = 0;

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  lastAccount: null,
  isLoading: true,
  isAuthenticated: false,
  workspaceId: null,
  isGuest: false,
  hasOrphanedData: false,
  hasPendingBind: false,
  pendingBindUserId: null,

  setSession: async (token: string, user: User) => {
    const lastAccount: LastAccount = {
      email: user.email ?? '',
      name: user.name ?? null,
      avatar_url: user.avatar_url ?? null,
    };

    // Workspace id is device-local and survives linking: existing installs
    // keyed local rows by the server user id, so fall back to that.
    const workspaceId =
      get().workspaceId ?? (await storage.getItem(WORKSPACE_KEY)) ?? user.id ?? generateUuid();

    // 1. Update in-memory Zustand state immediately to prevent navigation race conditions
    set({
      token,
      user,
      workspaceId,
      isGuest: false,
      hasOrphanedData: false,
      lastAccount: lastAccount.email ? lastAccount : get().lastAccount,
      isAuthenticated: true,
      isLoading: false,
    });

    // 2. Persist to storage
    await storage.setItem(WORKSPACE_KEY, workspaceId);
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
    if (get().isGuest) return;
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
    if (get().isGuest) {
      // Guest reset: wipe guest rows and mint a fresh workspace. The device
      // PIN deliberately survives — it guards the device, not the account.
      try {
        await wipeDatabase();
      } catch (e) {
        console.warn('Failed to wipe local DB on guest reset:', e);
      }
      try {
        await clearAllReceipts();
      } catch (e) {
        console.warn('Failed to clear receipts on guest reset:', e);
      }
      try {
        await clearQueryCache();
      } catch (e) {
        console.warn('Failed to clear query cache on guest reset:', e);
      }
      const freshWorkspaceId = generateUuid();
      await storage.setItem(WORKSPACE_KEY, freshWorkspaceId);
      await storage.deleteItem(PENDING_BIND_KEY);
      set({
        user: makeGuestUser(freshWorkspaceId),
        token: null,
        workspaceId: freshWorkspaceId,
        isGuest: true,
        isAuthenticated: true,
        hasPendingBind: false,
        pendingBindUserId: null,
        hasOrphanedData: false,
        isLoading: false,
      });
      try {
        await runSessionResetters();
      } catch (e) {
        console.warn('Failed to run session resetters on guest reset:', e);
      }
      return;
    }

    // Best-effort flush of any pending offline/outbox mutations before wiping local DB.
    if (get().token) {
      try {
        await flushOutbox();
      } catch (e) {
        console.warn('Pre-logout outbox flush skipped:', e);
      }
    }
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
    await storage.deleteItem(TOKEN_ISSUED_AT_KEY);

    // Wipe app-lock state: PIN + biometric flag are stored under
    // device-global keys, otherwise the old account's lock password
    // would still work after signing into a new account on this device.
    try {
      await useSecurityStore.getState().resetSecurity();
    } catch (e) {
      console.warn('Failed to reset security state on logout:', e);
    }

    // Clear in-memory server state (React Query caches registered via
    // registerSessionResetter in app/_layout.tsx).
    try {
      await runSessionResetters();
    } catch (e) {
      console.warn('Failed to run session resetters on logout:', e);
    }

    // Land in a fresh offline workspace instead of a dead-end login wall:
    // the signed-out account's data is wiped above; sign-in is one tap away
    // in Settings. lastAccount is kept for the login screen welcome-back.
    const freshWorkspaceId = generateUuid();
    await storage.setItem(WORKSPACE_KEY, freshWorkspaceId);
    await storage.deleteItem(PENDING_BIND_KEY);
    set({
      user: makeGuestUser(freshWorkspaceId),
      token: null,
      workspaceId: freshWorkspaceId,
      isGuest: true,
      isAuthenticated: true,
      hasPendingBind: false,
      pendingBindUserId: null,
      hasOrphanedData: false,
      isLoading: false,
    });
  },

  enterOfflineMode: async () => {
    const workspaceId =
      get().workspaceId ?? (await storage.getItem(WORKSPACE_KEY)) ?? generateUuid();
    await storage.setItem(WORKSPACE_KEY, workspaceId);
    await storage.deleteItem(TOKEN_KEY);
    await storage.deleteItem(USER_KEY);
    await storage.deleteItem(TOKEN_ISSUED_AT_KEY);
    set({
      token: null,
      user: makeGuestUser(workspaceId),
      workspaceId,
      isGuest: true,
      isAuthenticated: true,
      hasOrphanedData: false,
      isLoading: false,
    });
  },

  markOrphanedData: () => {
    set({ hasOrphanedData: true, user: null, token: null, isAuthenticated: false, isGuest: false });
  },

  markPendingBind: async (userId?: string) => {
    const target = userId ?? get().user?.id ?? null;
    set({ hasPendingBind: true, pendingBindUserId: target });
    await storage.setItem(PENDING_BIND_KEY, target ?? '1');
  },

  bindGuestData: async () => {
    const { token, user, isGuest, pendingBindUserId } = get();
    if (!token || !user?.id || isGuest) return null;
    const serverUserId = user.id;
    if (pendingBindUserId && pendingBindUserId !== user.id) {
      // Pending bind was scoped to a different account (e.g. registered
      // then signed in as someone else) — drop it rather than merging
      // this workspace into the wrong account.
      set({ hasPendingBind: false, pendingBindUserId: null });
      await storage.deleteItem(PENDING_BIND_KEY);
      return null;
    }
    if (bindInFlight) return bindInFlight;
    if (bindRetryTimer) return null;

    bindInFlight = (async () => {
      set({ hasPendingBind: false, pendingBindUserId: null });
      await storage.deleteItem(PENDING_BIND_KEY);
      try {
        const workspaceId = get().workspaceId ?? serverUserId;
        const result = await bindGuestWorkspace(serverUserId, workspaceId);
        bindAttempts = 0;
        return result;
      } catch (e) {
        console.warn('Guest bind failed, will retry:', e);
        set({ hasPendingBind: true, pendingBindUserId: serverUserId });
        await storage.setItem(PENDING_BIND_KEY, serverUserId);
        bindAttempts++;
        if (bindAttempts <= 5) {
          const delay = Math.min(30_000 * 2 ** (bindAttempts - 1), 300_000);
          bindRetryTimer = setTimeout(() => {
            bindRetryTimer = null;
            void get().bindGuestData();
          }, delay);
        }
        return null;
      } finally {
        bindInFlight = null;
      }
    })();
    return bindInFlight;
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
        const workspaceId = (await storage.getItem(WORKSPACE_KEY)) ?? user.id ?? generateUuid();
        await storage.setItem(WORKSPACE_KEY, workspaceId);
        const pendingRaw = await storage.getItem(PENDING_BIND_KEY);
        const pendingBind = pendingRaw !== null && pendingRaw !== '';
        set({
          token,
          user,
          workspaceId,
          isGuest: false,
          hasPendingBind: pendingBind,
          pendingBindUserId: pendingRaw && pendingRaw !== '1' ? pendingRaw : null,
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

    // No stored session: start in offline (guest) mode on a stable
    // device-local workspace id. Previous-account rows, if any survive a
    // lost token, stay invisible until sign-in (orphan check in _layout).
    const pendingRaw = await storage.getItem(PENDING_BIND_KEY);
    const pendingBind = pendingRaw !== null && pendingRaw !== '';
    let workspaceId = await storage.getItem(WORKSPACE_KEY);
    if (!workspaceId) {
      workspaceId = generateUuid();
      await storage.setItem(WORKSPACE_KEY, workspaceId);
    }
    set({
      user: makeGuestUser(workspaceId),
      token: null,
      workspaceId,
      isGuest: true,
      isAuthenticated: true,
      hasPendingBind: pendingBind,
      pendingBindUserId: pendingRaw && pendingRaw !== '1' ? pendingRaw : null,
      hasOrphanedData: false,
      lastAccount: restoredLastAccount,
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
