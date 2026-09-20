/**
 * Pure LWW helpers with zero side effects — kept separate from the
 * Drizzle-touching {@link ./lww} module so vitest can import them under Node
 * without pulling in native SQLite bindings.
 */
export function parseIsoMs(iso: string | null | undefined): number {
  if (!iso) return Date.now();
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : Date.now();
}

export function serverShouldWin(
  local: { dirty: number; client_updated_at: number } | null,
  serverUpdatedAt: string
): boolean {
  if (!local) return true;
  if (local.dirty === 0) return true;
  return parseIsoMs(serverUpdatedAt) > local.client_updated_at;
}
