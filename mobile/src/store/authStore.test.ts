import { beforeEach, describe, expect, it, vi } from 'vitest';

const secureStorage = new Map<string, string>();

vi.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));

vi.mock('expo-secure-store', () => ({
  getItemAsync: vi.fn(async (key: string) => secureStorage.get(key) ?? null),
  setItemAsync: vi.fn(async (key: string, value: string) => {
    secureStorage.set(key, value);
  }),
  deleteItemAsync: vi.fn(async (key: string) => {
    secureStorage.delete(key);
  }),
}));

vi.mock('../api/client', () => ({
  api: {
    getProfile: vi.fn(async () => ({ data: null })),
    refreshToken: vi.fn(async () => ({ data: null })),
  },
  setAuthTokenProvider: vi.fn(),
  setUnauthorizedHandler: vi.fn(),
}));

vi.mock('../utils/queryPersister', () => ({
  clearQueryCache: vi.fn(async () => {}),
}));

vi.mock('../db/client', () => ({
  wipeDatabase: vi.fn(async () => {}),
}));

vi.mock('../services/receiptStore', () => ({
  clearAllReceipts: vi.fn(async () => {}),
}));

vi.mock('../sync/outbox', () => ({
  flushOutbox: vi.fn(async () => {}),
}));

vi.mock('./securityStore', () => ({
  useSecurityStore: {
    getState: () => ({
      resetSecurity: vi.fn(async () => {}),
    }),
  },
  setForcedLogoutHandler: vi.fn(),
}));

import { useAuthStore, type User } from './authStore';

describe('authStore — lastAccount persistence across logout', () => {
  const sampleUser: User = {
    id: 'user-1',
    name: 'Saroven',
    email: 'saroven@example.com',
    currency: 'BDT',
  } as User;

  beforeEach(() => {
    secureStorage.clear();
    useAuthStore.setState({
      user: null,
      token: null,
      lastAccount: null,
      isLoading: false,
      isAuthenticated: false,
    });
  });

  it('stores lastAccount on setSession and preserves it after logout', async () => {
    await useAuthStore.getState().setSession('token-123', sampleUser);

    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().lastAccount?.email).toBe('saroven@example.com');
    expect(useAuthStore.getState().lastAccount?.name).toBe('Saroven');

    await useAuthStore.getState().logout();

    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().token).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().lastAccount?.email).toBe('saroven@example.com');

    // Re-initializing auth after app restart still restores lastAccount
    useAuthStore.setState({ lastAccount: null });
    await useAuthStore.getState().initializeAuth();
    expect(useAuthStore.getState().lastAccount?.email).toBe('saroven@example.com');
  });

  it('clears lastAccount when clearLastAccount is called', async () => {
    await useAuthStore.getState().setSession('token-123', sampleUser);
    await useAuthStore.getState().logout();
    await useAuthStore.getState().clearLastAccount();

    expect(useAuthStore.getState().lastAccount).toBeNull();
    expect(secureStorage.has('zorafund_last_account')).toBe(false);
  });
});
