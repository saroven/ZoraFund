import NetInfo from '@react-native-community/netinfo';
import { AppState, type AppStateStatus } from 'react-native';
import { useNetworkStore } from '../store/networkStore';
import { useSyncProgressStore } from '../store/syncProgressStore';
import { useAuthStore } from '../store/authStore';
import { useSecurityStore } from '../store/securityStore';
import { bootstrapSync } from './bootstrap';
import { pullDelta } from './delta';
import { flushOutbox } from './outbox';
import { getMeta, isBootstrapComplete } from './meta';
import { loadClockOffset } from './lww';

let inFlightSync: Promise<void> | null = null;
let resyncRequested = false;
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

async function executeSyncCycle(): Promise<void> {
  const bootstrapped = await isBootstrapComplete();
  const userId = (await getMeta('user_id')) || useAuthStore.getState().user?.id || '';

  // Always push pending outbox mutations first so server sees client writes
  // before we pull deltas (even if bootstrap previously got interrupted).
  await flushOutbox();

  if (!bootstrapped) {
    if (userId) {
      await bootstrapSync(userId);
    }
  } else {
    await pullDelta();
  }

  useSyncProgressStore.getState().setError(null);
  notifySyncComplete();
}

/**
 * Orchestrate one full sync cycle: push outbox → pull delta (or bootstrap).
 * Concurrent callers share the in-flight run and schedule one trailing cycle
 * so newly queued mutations are never dropped.
 */
export async function runSync(): Promise<void> {
  if (!useNetworkStore.getState().isConnected) return;

  // Offline (guest) workspaces never talk to the server; their outbox
  // drains on bind instead (see sync/bind.ts).
  if (useAuthStore.getState().isGuest) {
    resyncRequested = true;
    return;
  }

  // While the app lock is up, defer: sync + query invalidation on the JS
  // thread competes with the unlock animation and freezes the reveal.
  // The unlock subscription in startSyncEngine re-runs once unlocked.
  if (useSecurityStore.getState().isAppLocked) {
    resyncRequested = true;
    return;
  }

  if (inFlightSync) {
    resyncRequested = true;
    return inFlightSync;
  }

  inFlightSync = (async () => {
    do {
      resyncRequested = false;
      try {
        await executeSyncCycle();
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e);
        useSyncProgressStore.getState().setError(msg);
      } finally {
        useSyncProgressStore.getState().setPhase('idle');
      }
    } while (resyncRequested && useNetworkStore.getState().isConnected && !useSecurityStore.getState().isAppLocked);
  })();

  try {
    await inFlightSync;
  } finally {
    inFlightSync = null;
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

  // Run deferred syncs once the app is unlocked.
  const unsubUnlock = useSecurityStore.subscribe((state, prevState) => {
    if (prevState.isAppLocked && !state.isAppLocked) {
      void runSync();
    }
  });

  // Kick once on start.
  void runSync();

  return () => {
    unsubUnlock();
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
