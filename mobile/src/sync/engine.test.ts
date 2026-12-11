import { describe, expect, it, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  order: [] as string[],
  isConnected: true,
  bootstrapped: true,
  userId: 'user-1',
  flushImpl: async () => {
    mocks.order.push('flush');
    return { pushed: 1, failed: 0 };
  },
  pullImpl: async () => {
    mocks.order.push('pull');
    return { upserts: 0, deletes: 0 };
  },
  bootstrapImpl: async () => {
    mocks.order.push('bootstrap');
  },
  setError: vi.fn(),
  setPhase: vi.fn(),
  isAppLocked: false,
  isGuest: false,
  unlockListener: null as null | ((state: { isAppLocked: boolean }, prev: { isAppLocked: boolean }) => void),
}));

vi.mock('@react-native-community/netinfo', () => ({
  default: { addEventListener: vi.fn() },
}));
vi.mock('react-native', () => ({
  AppState: { addEventListener: vi.fn(), currentState: 'active' },
}));
vi.mock('../store/networkStore', () => ({
  useNetworkStore: { getState: () => ({ isConnected: mocks.isConnected }) },
}));
vi.mock('../store/syncProgressStore', () => ({
  useSyncProgressStore: {
    getState: () => ({ setError: mocks.setError, setPhase: mocks.setPhase }),
  },
}));
vi.mock('../store/authStore', () => ({
  useAuthStore: { getState: () => ({ user: { id: mocks.userId }, isGuest: mocks.isGuest }) },
}));
vi.mock('../store/securityStore', () => ({
  useSecurityStore: Object.assign(
    () => ({}),
    {
      getState: () => ({ isAppLocked: mocks.isAppLocked }),
      subscribe: (listener: (state: { isAppLocked: boolean }, prev: { isAppLocked: boolean }) => void) => {
        mocks.unlockListener = listener;
        return () => {};
      },
    },
  ),
}));
vi.mock('./outbox', () => ({ flushOutbox: () => mocks.flushImpl() }));
vi.mock('./delta', () => ({ pullDelta: () => mocks.pullImpl() }));
vi.mock('./bootstrap', () => ({ bootstrapSync: () => mocks.bootstrapImpl() }));
vi.mock('./meta', () => ({
  getMeta: async () => mocks.userId,
  isBootstrapComplete: async () => mocks.bootstrapped,
}));
vi.mock('./lww', () => ({ loadClockOffset: vi.fn() }));

import { runSync, startSyncEngine } from './engine';

describe('runSync orchestration', () => {
  beforeEach(() => {
    mocks.order = [];
    mocks.isConnected = true;
    mocks.bootstrapped = true;
    mocks.userId = 'user-1';
    mocks.isAppLocked = false;
    mocks.isGuest = false;
    mocks.unlockListener = null;
    mocks.setError.mockClear();
    mocks.setPhase.mockClear();
  });

  it('flushes outbox before pulling delta when bootstrapped', async () => {
    await runSync();
    expect(mocks.order).toEqual(['flush', 'pull']);
  });

  it('still flushes outbox and runs bootstrap when bootstrap was not completed', async () => {
    mocks.bootstrapped = false;
    await runSync();
    expect(mocks.order).toEqual(['flush', 'bootstrap']);
  });

  it('schedules a trailing sync instead of dropping concurrent runSync calls', async () => {
    let releasePull!: () => void;
    let first = true;
    mocks.pullImpl = async () => {
      mocks.order.push('pull');
      if (first) {
        first = false;
        await new Promise<void>((r) => {
          releasePull = r;
        });
      }
      return { upserts: 0, deletes: 0 };
    };

    const p1 = runSync();
    await new Promise((r) => setTimeout(r, 10));
    const p2 = runSync();
    releasePull();
    await Promise.all([p1, p2]);

    expect(mocks.order).toEqual(['flush', 'pull', 'flush', 'pull']);
  });

  it('never syncs for offline (guest) workspaces', async () => {
    mocks.isGuest = true;
    await runSync();
    expect(mocks.order).toEqual([]);
  });

  it('defers sync while the app is locked', async () => {
    mocks.isAppLocked = true;
    await runSync();
    expect(mocks.order).toEqual([]);
  });

  it('runs the deferred sync once when the app unlocks', async () => {
    mocks.isAppLocked = true;
    const stop = startSyncEngine();
    await runSync();
    expect(mocks.order).toEqual([]);

    mocks.isAppLocked = false;
    mocks.unlockListener?.({ isAppLocked: false }, { isAppLocked: true });
    await new Promise((r) => setTimeout(r, 10));

    expect(mocks.order).toEqual(['flush', 'pull']);
    stop();
  });
});
