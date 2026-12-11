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

const bindMocks = vi.hoisted(() => ({
  bindGuestWorkspace: vi.fn(async () => ({ pushed: 3, failed: 0, parked: 1 })),
}));

vi.mock('../sync/bind', () => ({
  bindGuestWorkspace: bindMocks.bindGuestWorkspace,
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
    bindMocks.bindGuestWorkspace.mockClear();
    bindMocks.bindGuestWorkspace.mockResolvedValue({ pushed: 3, failed: 0, parked: 1 });
    useAuthStore.setState({
      user: null,
      token: null,
      lastAccount: null,
      isLoading: false,
      isAuthenticated: false,
      workspaceId: null,
      isGuest: false,
      hasOrphanedData: false,
      hasPendingBind: false,
    });
  });

  it('stores lastAccount on setSession and preserves it after logout', async () => {
    await useAuthStore.getState().setSession('token-123', sampleUser);

    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().lastAccount?.email).toBe('saroven@example.com');
    expect(useAuthStore.getState().lastAccount?.name).toBe('Saroven');

    await useAuthStore.getState().logout();

    // Logout lands in a fresh offline (guest) workspace, not a dead login wall.
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().isGuest).toBe(true);
    expect(useAuthStore.getState().token).toBeNull();
    expect(useAuthStore.getState().user?.is_guest).toBe(true);
    expect(useAuthStore.getState().user?.id).toBe(useAuthStore.getState().workspaceId);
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

describe('authStore — offline (guest) workspace', () => {
  const sampleUser: User = {
    id: 'user-1',
    name: 'Saroven',
    email: 'saroven@example.com',
    currency: 'BDT',
  } as User;

  beforeEach(() => {
    secureStorage.clear();
    bindMocks.bindGuestWorkspace.mockClear();
    bindMocks.bindGuestWorkspace.mockResolvedValue({ pushed: 3, failed: 0, parked: 1 });
    useAuthStore.setState({
      user: null,
      token: null,
      lastAccount: null,
      isLoading: false,
      isAuthenticated: false,
      workspaceId: null,
      isGuest: false,
      hasOrphanedData: false,
      hasPendingBind: false,
    });
  });

  it('starts as guest with a stable persisted workspace id when no token exists', async () => {
    await useAuthStore.getState().initializeAuth();
    const state = useAuthStore.getState();
    expect(state.isGuest).toBe(true);
    expect(state.isAuthenticated).toBe(true);
    expect(state.token).toBeNull();
    expect(state.user?.id).toBe(state.workspaceId);
    expect(secureStorage.get('zorafund_workspace_id')).toBe(state.workspaceId);

    const firstWorkspace = state.workspaceId;
    await useAuthStore.getState().initializeAuth();
    expect(useAuthStore.getState().workspaceId).toBe(firstWorkspace);
  });

  it('preserves the guest workspace id across setSession (bind)', async () => {
    await useAuthStore.getState().initializeAuth();
    const guestWorkspace = useAuthStore.getState().workspaceId;

    await useAuthStore.getState().setSession('token-123', sampleUser);

    expect(useAuthStore.getState().workspaceId).toBe(guestWorkspace);
    expect(useAuthStore.getState().isGuest).toBe(false);
  });

  it('bindGuestData pushes guest data under the server user id and clears pending state', async () => {
    await useAuthStore.getState().initializeAuth();
    const guestWorkspace = useAuthStore.getState().workspaceId;
    await useAuthStore.getState().setSession('token-123', sampleUser);
    await useAuthStore.getState().markPendingBind();
    expect(useAuthStore.getState().hasPendingBind).toBe(true);

    const result = await useAuthStore.getState().bindGuestData();

    expect(bindMocks.bindGuestWorkspace).toHaveBeenCalledWith('user-1', guestWorkspace);
    expect(result).toEqual({ pushed: 3, failed: 0, parked: 1 });
    expect(useAuthStore.getState().hasPendingBind).toBe(false);
    expect(secureStorage.has('zorafund_pending_bind')).toBe(false);
  });

  it('restores the pending-bind flag when binding fails (e.g. offline)', async () => {
    bindMocks.bindGuestWorkspace.mockRejectedValueOnce(new Error('network down'));
    await useAuthStore.getState().initializeAuth();
    await useAuthStore.getState().setSession('token-123', sampleUser);

    const result = await useAuthStore.getState().bindGuestData();

    expect(result).toBeNull();
    expect(useAuthStore.getState().hasPendingBind).toBe(true);
    expect(secureStorage.get('zorafund_pending_bind')).toBe('user-1');
  });

  it('enterOfflineMode keeps the same workspace and drops the token without wiping', async () => {
    await useAuthStore.getState().initializeAuth();
    const workspaceId = useAuthStore.getState().workspaceId;
    await useAuthStore.getState().setSession('token-123', sampleUser);

    await useAuthStore.getState().enterOfflineMode();

    const state = useAuthStore.getState();
    expect(state.isGuest).toBe(true);
    expect(state.workspaceId).toBe(workspaceId);
    expect(state.token).toBeNull();
    expect(secureStorage.has('zorafund_auth_token')).toBe(false);
  });
});
