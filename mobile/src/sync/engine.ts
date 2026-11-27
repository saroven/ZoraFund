import NetInfo from '@react-native-community/netinfo';
import { AppState, type AppStateStatus } from 'react-native';
import { useNetworkStore } from '../store/networkStore';
import { useSyncProgressStore } from '../store/syncProgressStore';
import { pullDelta } from './delta';
import { flushOutbox } from './outbox';
import { isBootstrapComplete } from './meta';
import { loadClockOffset } from './lww';

let running = false;
let intervalHandle: ReturnType<typeof setInterval> | null = null;
let netInfoUnsub: (() => void) | null = null;
let appStateSub: { remove: () => void } | null = null;

type SyncListener = () => void;
const syncListeners = new Set<SyncListener>();

export function onSyncComplete(listener: SyncListener): () => void {
  syncListeners.add(listener);
  return () => {
    syncListeners.delete(listener);
  };
}

export function notifySyncComplete(): void {
  syncListeners.forEach((listener) => {
    try {
      listener();
    } catch (e) {
      console.warn('Sync listener error:', e);
    }
  });
}

const INTERVAL_MS = 5 * 60 * 1000;

/**
 * Orchestrate one full sync cycle: pull delta → push outbox. Idempotent under
 * concurrency thanks to the `running` mutex.
 */
export async function runSync(): Promise<void> {
  if (running) return;
  if (!useNetworkStore.getState().isConnected) return;
  if (!(await isBootstrapComplete())) return;

  running = true;
  try {
    await pullDelta();
    const flush = await flushOutbox();
    if (flush.pushed > 0) {
      // A successful push may have triggered server-side cascading updates
      // (balance recalculations, etc.) — chain one more delta pull.
      await pullDelta();
    }
    notifySyncComplete();
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    useSyncProgressStore.getState().setError(msg);
  } finally {
    running = false;
    useSyncProgressStore.getState().setPhase('idle');
  }
}

/**
 * Wire lifecycle triggers: app foreground, network reconnect, and interval.
 * Returns an unsubscribe.
 */
export function startSyncEngine(): () => void {
  void loadClockOffset();

  const onAppState = (state: AppStateStatus) => {
    if (state === 'active') void runSync();
  };
  appStateSub = AppState.addEventListener('change', onAppState);

  netInfoUnsub = NetInfo.addEventListener((state) => {
    if (state.isConnected && state.isInternetReachable !== false) {
      void runSync();
    }
  });

  intervalHandle = setInterval(() => {
    if (AppState.currentState === 'active') void runSync();
  }, INTERVAL_MS);

  // Kick once on start.
  void runSync();

  return () => {
    appStateSub?.remove();
    appStateSub = null;
    netInfoUnsub?.();
    netInfoUnsub = null;
    if (intervalHandle) {
      clearInterval(intervalHandle);
      intervalHandle = null;
    }
  };
}
