import NetInfo from '@react-native-community/netinfo';
import { api } from '../api/client';
import { useToastStore } from '../store/toastStore';
import {
  getPendingMutations,
  markMutationSynced,
  markMutationFailed,
  purgeSyncedMutations,
} from './outboxQueue';

let isSyncingWorkerRunning = false;
let unsubscribeNetInfo: (() => void) | null = null;

export async function flushOutboxQueue(queryClient?: any): Promise<{ processed: number; failed: number }> {
  if (isSyncingWorkerRunning) return { processed: 0, failed: 0 };
  isSyncingWorkerRunning = true;

  let processedCount = 0;
  let failedCount = 0;

  try {
    const pending = getPendingMutations();
    if (pending.length === 0) {
      isSyncingWorkerRunning = false;
      return { processed: 0, failed: 0 };
    }

    const payloadMutations = pending.map((item) => {
      let parsed = {};
      try {
        parsed = JSON.parse(item.payload);
      } catch {
        parsed = {};
      }
      return {
        ...parsed,
        client_tx_id: item.client_tx_id,
        idempotency_key: item.idempotency_key,
      };
    });

    // Send batch payload to backend
    const res = await api.syncBatch({ transactions: payloadMutations } as any);

    if (res?.success) {
      pending.forEach((item) => markMutationSynced(item.id));
      purgeSyncedMutations();
      processedCount = pending.length;

      useToastStore.getState().showToast({
        type: 'success',
        title: 'OFFLINE SYNC COMPLETE',
        message: `Successfully synced ${processedCount} queued offline item(s).`,
      });

      if (queryClient) {
        await queryClient.invalidateQueries();
      }
    }
  } catch (error: any) {
    console.warn('[SyncWorker] Outbox queue flush error:', error?.message);
    failedCount += 1;
  } finally {
    isSyncingWorkerRunning = false;
  }

  return { processed: processedCount, failed: failedCount };
}

export function initSyncWorker(queryClient?: any): () => void {
  // 1. Initial attempt to flush queue on app start
  flushOutboxQueue(queryClient);

  // 2. NetInfo network reconnection listener
  if (!unsubscribeNetInfo) {
    unsubscribeNetInfo = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable !== false) {
        flushOutboxQueue(queryClient);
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
