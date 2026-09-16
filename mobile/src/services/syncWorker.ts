import NetInfo from '@react-native-community/netinfo';
import { useToastStore } from '../store/toastStore';
import { useNetworkStore } from '../store/networkStore';
import { useOfflineQueueStore } from '../store/offlineQueueStore';

/**
 * Sync worker — single-queue delegation.
 *
 * There is exactly one offline queue: `useOfflineQueueStore` (AsyncStorage,
 * `BatchSyncRequest {mutations}` shape matching the backend contract).
 * The legacy SQLite `outboxQueue` (`{transactions}` payload) is deprecated
 * and has no writers; this worker never sends that shape.
 */
let isSyncingWorkerRunning = false;
let unsubscribeNetInfo: (() => void) | null = null;

export async function flushOutboxQueue(queryClient?: any): Promise<{ processed: number; failed: number }> {
  if (isSyncingWorkerRunning) return { processed: 0, failed: 0 };
  isSyncingWorkerRunning = true;

  try {
    const processedCount = await useOfflineQueueStore.getState().flushQueue();

    if (processedCount > 0) {
      useToastStore.getState().showToast({
        type: 'success',
        title: 'OFFLINE SYNC COMPLETE',
        message: `Successfully synced ${processedCount} queued offline item(s).`,
      });

      if (queryClient) {
        await queryClient.invalidateQueries();
      }
    }

    return { processed: processedCount, failed: 0 };
  } catch (error: unknown) {
    const message = (error as { message?: string })?.message;
    console.warn('[SyncWorker] Outbox queue flush error:', message);
    return { processed: 0, failed: 1 };
  } finally {
    isSyncingWorkerRunning = false;
  }
}

export function initSyncWorker(queryClient?: any): () => void {
  // 1. Initial attempt to flush queue on app start
  void flushOutboxQueue(queryClient);

  // 2. NetInfo network reconnection listener. Refreshes the network store
  // from the fresh event first so the flush below never reads a stale
  // `isConnected` value (listener ordering vs `networkStore` is not
  // guaranteed).
  if (!unsubscribeNetInfo) {
    unsubscribeNetInfo = NetInfo.addEventListener((state) => {
      useNetworkStore
        .getState()
        .setNetworkStatus(state.isConnected ?? true, state.isInternetReachable);
      if (state.isConnected && state.isInternetReachable !== false) {
        void flushOutboxQueue(queryClient);
      }
    });
  }

  return () => {
    if (unsubscribeNetInfo) {
      unsubscribeNetInfo();
      unsubscribeNetInfo = null;
    }
  };
}
