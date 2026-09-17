import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FlushResult } from '../store/offlineQueueStore';

const mocks = vi.hoisted(() => ({
  flushQueue: vi.fn(),
  showToast: vi.fn(),
  setNetworkStatus: vi.fn(),
  addEventListener: vi.fn(),
}));

vi.mock('@react-native-community/netinfo', () => ({
  default: { addEventListener: mocks.addEventListener },
}));
vi.mock('../store/offlineQueueStore', () => ({
  useOfflineQueueStore: { getState: () => ({ flushQueue: mocks.flushQueue }) },
}));
vi.mock('../store/toastStore', () => ({
  useToastStore: { getState: () => ({ showToast: mocks.showToast }) },
}));
vi.mock('../store/networkStore', () => ({
  useNetworkStore: { getState: () => ({ setNetworkStatus: mocks.setNetworkStatus }) },
}));

import { flushOutboxQueue, initSyncWorker } from './syncWorker';

function flushResult(overrides: Partial<FlushResult> = {}): FlushResult {
  return {
    processedCount: 0,
    failedCount: 0,
    deadLetterCount: 0,
    syncedEntities: [],
    ...overrides,
  };
}

function fakeQueryClient() {
  return { invalidateQueries: vi.fn().mockResolvedValue(undefined) };
}

describe('flushOutboxQueue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    mocks.flushQueue.mockResolvedValue(flushResult());
  });

  it('reports what the queue managed to process', async () => {
    mocks.flushQueue.mockResolvedValue(flushResult({ processedCount: 3, failedCount: 1 }));

    await expect(flushOutboxQueue()).resolves.toEqual({ processed: 3, failed: 1 });
  });

  it('does not start a second flush while one is already in flight', async () => {
    let releaseFlush: (value: FlushResult) => void = () => {};
    mocks.flushQueue.mockReturnValue(
      new Promise<FlushResult>((resolve) => {
        releaseFlush = resolve;
      })
    );

    const first = flushOutboxQueue();
    // A reconnect event landing mid-flush must not double-submit the queue.
    const second = await flushOutboxQueue();
    expect(second).toEqual({ processed: 0, failed: 0 });

    releaseFlush(flushResult({ processedCount: 2 }));
    await expect(first).resolves.toEqual({ processed: 2, failed: 0 });
    expect(mocks.flushQueue).toHaveBeenCalledTimes(1);
  });

  it('releases the guard so a later flush can run', async () => {
    mocks.flushQueue.mockResolvedValue(flushResult({ processedCount: 1 }));

    await flushOutboxQueue();
    await flushOutboxQueue();

    expect(mocks.flushQueue).toHaveBeenCalledTimes(2);
  });

  it('announces a successful sync and refreshes only the affected queries', async () => {
    mocks.flushQueue.mockResolvedValue(
      flushResult({ processedCount: 2, syncedEntities: ['budget'] })
    );
    const queryClient = fakeQueryClient();

    await flushOutboxQueue(queryClient as never);

    expect(mocks.showToast).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'success' })
    );
    const invalidatedKeys = queryClient.invalidateQueries.mock.calls.map(
      (call) => call[0].queryKey?.[0]
    );
    expect(invalidatedKeys).toContain('budgets');
    expect(invalidatedKeys).toContain('dashboard');
    expect(invalidatedKeys).not.toContain('transactions');
  });

  it('falls back to a blanket refresh when the entities are unknown', async () => {
    mocks.flushQueue.mockResolvedValue(flushResult({ processedCount: 1, syncedEntities: [] }));
    const queryClient = fakeQueryClient();

    await flushOutboxQueue(queryClient as never);

    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ refetchType: 'active' });
  });

  it('stays quiet when there was nothing to sync', async () => {
    const queryClient = fakeQueryClient();

    await flushOutboxQueue(queryClient as never);

    expect(mocks.showToast).not.toHaveBeenCalled();
    expect(queryClient.invalidateQueries).not.toHaveBeenCalled();
  });

  it('warns the user about mutations parked in the dead letter', async () => {
    mocks.flushQueue.mockResolvedValue(flushResult({ deadLetterCount: 2 }));

    await flushOutboxQueue();

    expect(mocks.showToast).toHaveBeenCalledWith(expect.objectContaining({ type: 'warning' }));
  });

  it('absorbs a throwing flush instead of propagating it', async () => {
    mocks.flushQueue.mockRejectedValue(new Error('queue exploded'));

    await expect(flushOutboxQueue()).resolves.toEqual({ processed: 0, failed: 1 });
  });
});

describe('initSyncWorker', () => {
  let teardown: (() => void) | null = null;

  /**
   * The start-up flush must settle before the reconnect listener is exercised:
   * while it is still in flight the reentrancy guard swallows any flush the
   * listener triggers, which is correct behaviour but hides the assertion.
   */
  const settleStartupFlush = () => new Promise((resolve) => setTimeout(resolve, 0));

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.flushQueue.mockResolvedValue(flushResult());
    mocks.addEventListener.mockReturnValue(() => {});
  });

  afterEach(() => {
    // The listener handle is module scoped, so a test that fails before
    // tearing down would make every later initSyncWorker() skip registration.
    teardown?.();
    teardown = null;
  });

  it('attempts a flush on start and subscribes to connectivity changes', () => {
    teardown = initSyncWorker();

    expect(mocks.flushQueue).toHaveBeenCalled();
    expect(mocks.addEventListener).toHaveBeenCalledTimes(1);
  });

  it('mirrors connectivity into the network store before flushing on reconnect', async () => {
    teardown = initSyncWorker();
    await settleStartupFlush();
    const onNetworkChange = mocks.addEventListener.mock.calls[0][0];
    mocks.flushQueue.mockClear();

    await onNetworkChange({ isConnected: true, isInternetReachable: true });

    // Order matters: flushQueue reads isConnected, so a stale value here
    // would make the reconnect flush bail out immediately.
    expect(mocks.setNetworkStatus).toHaveBeenCalledWith(true, true);
    expect(mocks.flushQueue).toHaveBeenCalled();
  });

  it('does not flush while still offline', async () => {
    teardown = initSyncWorker();
    await settleStartupFlush();
    const onNetworkChange = mocks.addEventListener.mock.calls[0][0];
    mocks.flushQueue.mockClear();

    await onNetworkChange({ isConnected: false, isInternetReachable: false });

    expect(mocks.setNetworkStatus).toHaveBeenCalledWith(false, false);
    expect(mocks.flushQueue).not.toHaveBeenCalled();
  });

  it('unsubscribes from connectivity updates on teardown', () => {
    const unsubscribe = vi.fn();
    mocks.addEventListener.mockReturnValue(unsubscribe);

    initSyncWorker()();

    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });
});
