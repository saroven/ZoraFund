/**
 * Session-reset registry.
 *
 * Breaks the import cycle between `authStore` (which owns logout) and the
 * modules that hold per-user runtime state (React Query client, caches).
 * Any module holding user-scoped in-memory state registers a resetter;
 * `authStore.logout()` runs all of them so no previous user's data can leak
 * into the next session. Logout must never rely on each screen cleaning up
 * after itself.
 */

type SessionResetter = () => Promise<void> | void;

const resetters = new Set<SessionResetter>();

export function registerSessionResetter(fn: SessionResetter): () => void {
  resetters.add(fn);
  return () => {
    resetters.delete(fn);
  };
}

export async function runSessionResetters(): Promise<void> {
  const results = await Promise.allSettled(
    Array.from(resetters).map((fn) => {
      try {
        return fn();
      } catch (error) {
        return Promise.reject(error);
      }
    })
  );
  const rejected = results.filter((r) => r.status === 'rejected');
  if (rejected.length > 0) {
    console.warn('[Session] Some session resetters failed:', rejected);
  }
}
