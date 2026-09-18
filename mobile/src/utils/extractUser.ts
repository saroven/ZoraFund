import type { User } from '../store/authStore';

interface UserContainer {
  user?: unknown;
  profile?: unknown;
}

/**
 * The profile endpoint's response has been observed wrapped in `{ user }` or
 * `{ profile }` as well as returned flat — unwrap either shape into a plain
 * user object. Shared by authStore.refreshProfile and useProfile/
 * useUpdateProfile so there is exactly one place that knows this, instead of
 * one path unwrapping correctly and another assuming a flat shape.
 */
export function extractUser(raw: unknown): Partial<User> | null {
  const candidate =
    raw && typeof raw === 'object' && ('user' in raw || 'profile' in raw)
      ? ((raw as UserContainer).user ?? (raw as UserContainer).profile)
      : raw;
  return candidate && typeof candidate === 'object' ? (candidate as Partial<User>) : null;
}
