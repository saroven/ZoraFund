import { useNetworkStore } from '../store/networkStore';
import type { ApiError } from './client';

/**
 * Determine whether a failed API call should fall back to the local SQLite +
 * outbox queue. Offline state, transport errors, and 5xx / 408 / 0 statuses
 * fall back; client 4xx validation/auth errors rethrow so forms can display them.
 */
export function isOnline(): boolean {
  return useNetworkStore.getState().isConnected;
}

export function shouldFallbackToOutbox(err: unknown): boolean {
  if (!isOnline()) return true;
  if (!err || typeof err !== 'object') return true;
  const status = (err as ApiError).status;
  if (typeof status !== 'number') return true;
  return status === 0 || status === 408 || status >= 500;
}
