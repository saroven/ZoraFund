/**
 * Unwraps a list endpoint's response body. The backend returns some list
 * endpoints as a bare array and others as `{ [key]: [...] }` — every list
 * hook had grown its own copy of this same array-or-wrapped-object check;
 * this is the one implementation they all share now.
 */
export function unwrapList<T>(raw: unknown, key: string): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object' && Array.isArray((raw as Record<string, unknown>)[key])) {
    return (raw as Record<string, unknown>)[key] as T[];
  }
  return [];
}
