import NetInfo from '@react-native-community/netinfo';
import type { QueryClient } from '@tanstack/react-query';
import { useToastStore } from '../store/toastStore';
import { useNetworkStore } from '../store/networkStore';
import { useOfflineQueueStore } from '../store/offlineQueueStore';

/** Single offline queue: `useOfflineQueueStore`. The SQLite outbox is deprecated. */
let isSyncingWorkerRunning = false;
let unsubscribeNetInfo: (() => void) | null = null;

import { resolveInvalidationQueryKeys } from './invalidation';

export { resolveInvalidationQueryKeys };

export async function flushOutboxQueue(queryClient?: QueryClient): Promise<{ processed: number; failed: number }> {
  if (isSyncingWorkerRunning) return { processed: 0, failed: 0 };
  isSyncingWorkerRunning = true;

  try {
    const { processedCount, failedCount, deadLetterCount, syncedEntities } =
      await useOfflineQueueStore.getState().flushQueue();

    if (processedCount > 0) {
      useToastStore.getState().showToast({
        type: 'success',
        title: 'OFFLINE SYNC COMPLETE',
        message: `Successfully synced ${processedCount} queued offline item(s).`,
      });

      if (queryClient) {
        const queryKeysToInvalidate = resolveInvalidationQueryKeys(syncedEntities);

        if (queryKeysToInvalidate.length === 0) {
          await queryClient.invalidateQueries({ refetchType: 'active' });
        } else {
          await Promise.all(
            queryKeysToInvalidate.map((key) =>
              queryClient.invalidateQueries({ queryKey: [key], refetchType: 'active' })
            )
          );
        }
      }
    }

    if (deadLetterCount > 0) {
      useToastStore.getState().showToast({
        type: 'warning',
        title: 'SYNC NEEDS ATTENTION',
        message: `${deadLetterCount} offline item(s) could not be synced and need manual review.`,
      });
    }

    return { processed: processedCount, failed: failedCount };
  } catch (error: unknown) {
    const message = (error as { message?: string })?.message;
    console.warn('[SyncWorker] Outbox queue flush error:', message);
    return { processed: 0, failed: 1 };
  } finally {
    isSyncingWorkerRunning = false;
  }
}

export function initSyncWorker(queryClient?: QueryClient): () => void {
  // 1. Initial attempt to flush queue on app start
  void flushOutboxQueue(queryClient);

  // 2. NetInfo reconnection listener. Syncs the network store first so the
  // flush below never reads a stale `isConnected` value.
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
